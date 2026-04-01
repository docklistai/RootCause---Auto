// ELM327 Bluetooth OBD adapter interface
// Supports common UART-over-BLE adapters (OBDLink, Vgate, generic ELM327 clones)

export type OBDConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reading' | 'error';

export interface OBDReadResult {
  codes: string[];
  raw: string;
  protocol?: string;
}

// Common ELM327 BLE service/characteristic UUIDs
const OBD_SERVICES = [
  '0000fff0-0000-1000-8000-00805f9b34fb', // most common
  '0000ffe0-0000-1000-8000-00805f9b34fb', // alternative
  '0000ffd0-0000-1000-8000-00805f9b34fb', // some adapters
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // OBDLink
  'be781a71-73ae-499d-8c15-faa9aef0c3f2', // Vgate
];

const OBD_CHARACTERISTICS = [
  '0000fff1-0000-1000-8000-00805f9b34fb',
  '0000ffe1-0000-1000-8000-00805f9b34fb',
  '0000ffd1-0000-1000-8000-00805f9b34fb',
];

export class OBDAdapter {
  private device: BluetoothDevice | null = null;
  private characteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private buffer = '';
  private responseResolver: ((value: string) => void) | null = null;
  private onStateChange: (state: OBDConnectionState) => void;

  constructor(onStateChange: (state: OBDConnectionState) => void) {
    this.onStateChange = onStateChange;
  }

  async connect(): Promise<boolean> {
    if (!navigator.bluetooth) {
      throw new Error('Web Bluetooth not supported in this browser');
    }
    this.onStateChange('connecting');
    try {
      this.device = await navigator.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'OBD' },
          { namePrefix: 'ELM' },
          { namePrefix: 'OBDII' },
          { namePrefix: 'Vgate' },
          { namePrefix: 'iCar' },
          { namePrefix: 'ELM327' },
        ],
        optionalServices: OBD_SERVICES,
      });

      const server = await this.device.gatt!.connect();

      // Try each service until we find one
      let service: BluetoothRemoteGATTService | null = null;
      for (const uuid of OBD_SERVICES) {
        try {
          service = await server.getPrimaryService(uuid);
          break;
        } catch { continue; }
      }
      if (!service) throw new Error('No compatible OBD service found');

      // Try each characteristic
      let char: BluetoothRemoteGATTCharacteristic | null = null;
      for (const uuid of OBD_CHARACTERISTICS) {
        try {
          char = await service.getCharacteristic(uuid);
          break;
        } catch { continue; }
      }
      if (!char) throw new Error('No compatible OBD characteristic found');

      this.characteristic = char;
      await this.characteristic.startNotifications();
      this.characteristic.addEventListener('characteristicvaluechanged', this.handleNotification.bind(this));

      this.device.addEventListener('gattserverdisconnected', () => {
        this.onStateChange('disconnected');
      });

      this.onStateChange('connected');
      return true;
    } catch (err) {
      this.onStateChange('error');
      throw err;
    }
  }

  private handleNotification(event: Event) {
    const value = (event.target as BluetoothRemoteGATTCharacteristic).value!;
    const decoder = new TextDecoder();
    const text = decoder.decode(value);
    this.buffer += text;

    // ELM327 responses end with '>'
    if (this.buffer.includes('>') && this.responseResolver) {
      const response = this.buffer;
      this.buffer = '';
      this.responseResolver(response);
      this.responseResolver = null;
    }
  }

  private async sendCommand(command: string, timeoutMs = 5000): Promise<string> {
    if (!this.characteristic) throw new Error('Not connected');
    const encoder = new TextEncoder();
    this.buffer = '';

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.responseResolver = null;
        reject(new Error(`Timeout waiting for response to: ${command}`));
      }, timeoutMs);

      this.responseResolver = (response) => {
        clearTimeout(timeout);
        resolve(response);
      };

      this.characteristic!.writeValue(encoder.encode(command + '\r'));
    });
  }

  async readDTCs(): Promise<OBDReadResult> {
    this.onStateChange('reading');
    try {
      // Initialize ELM327
      await this.sendCommand('ATZ');   // Reset
      await new Promise(r => setTimeout(r, 1000));
      await this.sendCommand('ATE0');  // Echo off
      await this.sendCommand('ATL0');  // Linefeeds off
      await this.sendCommand('ATS0');  // Spaces off
      await this.sendCommand('ATH0');  // Headers off
      await this.sendCommand('ATSP0'); // Auto protocol

      // Request stored DTCs (mode 03)
      const response = await this.sendCommand('03', 10000);
      const codes = this.parseDTCs(response);

      this.onStateChange('connected');
      return { codes, raw: response };
    } catch (err) {
      this.onStateChange('error');
      throw err;
    }
  }

  private parseDTCs(response: string): string[] {
    const codes: string[] = [];
    // Remove whitespace and control chars, split into byte pairs
    const cleaned = response.replace(/[^0-9A-Fa-f]/g, '');

    // Each DTC is 2 bytes (4 hex chars)
    // First nibble: 0=P0, 1=P1, 2=P2, 3=P3, 4=C0, 5=C1, 6=C2, 7=C3,
    //               8=B0, 9=B1, A=B2, B=B3, C=U0, D=U1, E=U2, F=U3
    const typeMap: Record<string, string> = {
      '0': 'P0', '1': 'P1', '2': 'P2', '3': 'P3',
      '4': 'C0', '5': 'C1', '6': 'C2', '7': 'C3',
      '8': 'B0', '9': 'B1', 'A': 'B2', 'B': 'B3',
      'C': 'U0', 'D': 'U1', 'E': 'U2', 'F': 'U3',
    };

    // Skip mode response byte (43 = response to 03)
    let i = 0;
    if (cleaned.startsWith('43')) i = 2;

    while (i < cleaned.length - 3) {
      const b1 = cleaned[i].toUpperCase();
      const rest = cleaned.slice(i + 1, i + 4);
      const prefix = typeMap[b1] || 'P0';
      const code = prefix + rest;
      if (code !== 'P0000') codes.push(code); // skip empty slots
      i += 4;
    }

    return [...new Set(codes)]; // deduplicate
  }

  async clearDTCs(): Promise<void> {
    await this.sendCommand('04'); // Mode 04: clear DTCs
  }

  disconnect() {
    this.device?.gatt?.disconnect();
    this.device = null;
    this.characteristic = null;
    this.onStateChange('disconnected');
  }

  get isConnected() {
    return this.device?.gatt?.connected ?? false;
  }
}

export function isBluetoothSupported(): boolean {
  return 'bluetooth' in navigator;
}
