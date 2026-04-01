import Anthropic from '@anthropic-ai/sdk';
const anthropicKey = process.env.ANTHROPIC_API_KEY || '';
function getClient() {
    if (!anthropicKey)
        return null;
    return new Anthropic({ apiKey: anthropicKey });
}
export function getAiStatus() {
    return {
        provider: anthropicKey ? 'anthropic' : 'mock',
        configured: Boolean(anthropicKey),
    };
}
export async function getSymptomSuggestions(request) {
    if (request.partial.trim().length < 12)
        return { suggestions: [] };
    const client = getClient();
    if (!client) {
        const base = request.partial.trim();
        return {
            suggestions: [
                `${base}. It gets worse under load.`,
                `${base}. The issue is intermittent and more obvious when the engine is warm.`,
                `${base}. There are no other obvious noises, but drivability is affected.`,
            ],
        };
    }
    try {
        const response = await client.messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 250,
            messages: [{
                    role: 'user',
                    content: `A car owner (${request.fuelType || 'unknown fuel'} vehicle) is describing a problem: "${request.partial}"\n\nComplete this in 3 different realistic ways a non-technical person might describe it. Return ONLY a JSON array of 3 strings, nothing else.`,
                }],
        });
        const text = response.content[0]?.type === 'text' ? response.content[0].text : '[]';
        const match = text.match(/\[[\s\S]*?\]/);
        return { suggestions: match ? JSON.parse(match[0]) : [] };
    }
    catch {
        return { suggestions: [] };
    }
}
export async function analyzeWarningLightImage(request) {
    const client = getClient();
    const knownLights = [
        'Engine Management (EML)', 'DPF / Emissions', 'Oil Pressure',
        'Temperature / Coolant', 'Battery / Charging', 'ABS',
        'Traction Control / ESP', 'Airbag / SRS', 'Brake System',
        'Glow Plug (Diesel)', 'TPMS (Tyre Pressure)', 'Transmission',
        'Service Due', 'Other',
    ];
    if (!client) {
        return { lights: [] };
    }
    try {
        const response = await client.messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 200,
            messages: [{
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: { type: 'base64', media_type: request.mimeType, data: request.imageBase64 },
                        },
                        {
                            type: 'text',
                            text: `Look at this car dashboard photo. Identify any warning lights or indicators that are illuminated.\n\nReturn ONLY a JSON array of the matching light names from this list (use exact names):\n${JSON.stringify(knownLights)}\n\nIf you see a warning light that is not in the list, include "Other".\nIf no warning lights are visible or illuminated, return an empty array [].\nReturn ONLY the JSON array, nothing else.`,
                        },
                    ],
                }],
        });
        const text = response.content[0]?.type === 'text' ? response.content[0].text : '[]';
        const match = text.match(/\[[\s\S]*?\]/);
        return { lights: match ? JSON.parse(match[0]) : [] };
    }
    catch {
        return { lights: [] };
    }
}
export async function getFaultExplanation(request) {
    const client = getClient();
    if (!client) {
        return {
            text: `${request.faultTitle} on a ${request.vehicle.year} ${request.vehicle.make} ${request.vehicle.model} usually needs symptom-led confirmation before parts are replaced. Start with the cheapest check that confirms whether the fault is active on this vehicle, then verify whether any warning lights, drivability changes, or related codes support it.`,
        };
    }
    try {
        const response = await client.messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 300,
            system: `You are RootCause — an expert vehicle diagnostic AI. Explain a fault type in the context of the user's specific vehicle. Keep it concise (2-3 short paragraphs, under 200 words). Cover:
1. How this fault typically shows up on their specific vehicle
2. Early warning signs they should watch for
3. The most cost-effective first diagnostic step

Plain prose only — no JSON, no headers, no bullet points.`,
            messages: [{
                    role: 'user',
                    content: `Explain the "${request.faultTitle}" fault (${request.faultDescription}) specifically for a ${request.vehicle.year} ${request.vehicle.make} ${request.vehicle.model} (${request.vehicle.fuel} engine).`,
                }],
        });
        const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
        return { text };
    }
    catch {
        return {
            text: `${request.faultTitle} can show up in different ways on this vehicle, so use the symptom pattern and any warning lights to confirm the affected system before authorising repairs.`,
        };
    }
}
