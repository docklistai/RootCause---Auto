import type { Vehicle, DiagnosticCase, FaultType } from '../types';

export const sampleVehicles: Vehicle[] = [
  {
    id: 'v1',
    userId: 'user1',
    make: 'Volkswagen',
    model: 'Passat',
    year: 2018,
    engine: '4-cylinder',
    fuelType: 'diesel',
    transmission: 'automatic',
    mileage: 87400,
    nickname: 'Daily Driver',
    caseCount: 2,
    notes: 'Recently had DPF warning light come on. Service due in 3,000 miles.'
  },
];

export const sampleCases: DiagnosticCase[] = [
  {
    id: 'case1',
    userId: 'user1',
    vehicleId: 'v1',
    vehicle: sampleVehicles[0],
    title: 'Limp mode after long motorway drive',
    symptomDescription: 'Car goes into limp mode after about 30-40 miles of motorway driving. Engine warning light comes on. Pulling over and restarting temporarily clears it for another 10-15 miles before it happens again.',
    warningLights: ['Engine Management', 'DPF'],
    conditions: ['motorway driving', 'warm engine'],
    recentWork: ['service 3 months ago'],
    urgency: 'caution',
    status: 'unresolved',
    missingInformation: [
      'OBD fault codes would narrow this significantly',
      'Exhaust back pressure reading',
      'DPF soot load percentage',
      'Whether regeneration attempts are being triggered'
    ],
    doNotDoYet: [
      'Do not replace the DPF without confirming soot load and regen behaviour first',
      'Do not assume the turbo is faulty before checking boost pressure and actuator',
      'Avoid replacing sensors without confirming they are outside spec'
    ],
    repairPathSummary: [
      {
        label: 'Read fault codes',
        description: 'Use an OBD scanner to identify stored codes. Free at many garages or £20-40 for a basic reader.',
        costBand: 'low',
        stage: 'check'
      },
      {
        label: 'DPF assessment',
        description: 'Check soot load, ash level, and whether forced regen resolves limp mode',
        costBand: 'low',
        stage: 'check'
      },
      {
        label: 'DPF cleaning or forced regen',
        description: 'If soot-blocked: professional forced regen (£80-150) or DPF cleaning service (£150-300)',
        costBand: 'medium',
        stage: 'repair'
      },
      {
        label: 'DPF replacement',
        description: 'Only if DPF is irreparably blocked or damaged. High cost, last resort.',
        costBand: 'high',
        stage: 'replace'
      }
    ],
    hypotheses: [
      {
        id: 'h1',
        caseId: 'case1',
        causeName: 'Blocked DPF / failed regeneration cycle',
        system: 'Emissions',
        confidenceScore: 62,
        shortExplanation: 'The DPF accumulates soot during short or urban drives. Motorway driving triggers passive regeneration but a heavily blocked DPF may fail to clear, triggering limp mode as a protection measure.',
        supportFactors: [
          'DPF warning light present',
          'Limp mode triggered specifically during/after extended motorway driving',
          'Temporary clearance on restart is consistent with ECU reset behaviour',
          'Re-enters limp mode suggests fault persists, not a one-off glitch'
        ],
        weakeningFactors: [
          'If soot load is below 80% on a scan, DPF is less likely the primary cause',
          'No mention of white smoke or failed regen smell'
        ],
        recommendedChecks: [
          {
            what: 'Read DPF-specific codes with an OBD scanner (not just generic codes)',
            expectedResult: 'P2002, P244A, or P2452 codes would confirm DPF involvement',
            difficulty: 'easy',
            costLevel: 'low',
            requiresGarage: false
          },
          {
            what: 'Check DPF soot load percentage via live data',
            expectedResult: 'Over 75% soot load strongly suggests blocked DPF',
            difficulty: 'moderate',
            costLevel: 'low',
            requiresGarage: true
          }
        ],
        warnings: [
          'Continuing to drive in and out of limp mode with a blocked DPF can damage the turbo',
          'A failed forced regen may indicate additive fluid is low (on some VAG diesels)'
        ]
      },
      {
        id: 'h2',
        caseId: 'case1',
        causeName: 'Exhaust pressure sensor fault',
        system: 'Emissions',
        confidenceScore: 23,
        shortExplanation: 'The exhaust backpressure sensor monitors DPF restriction. A faulty or fouled sensor can report falsely high pressure readings, triggering limp mode even if the DPF itself is acceptable.',
        supportFactors: [
          'Consistent with limp mode trigger pattern',
          'Pressure sensors on VAG diesels are known to fail or block with carbon'
        ],
        weakeningFactors: [
          'Both DPF and engine light on together is more consistent with actual DPF issue',
          'Sensor faults alone rarely cause repeated limp mode cycles'
        ],
        recommendedChecks: [
          {
            what: 'Compare live exhaust pressure reading against DPF soot load',
            expectedResult: 'Discrepancy between pressure and soot load suggests sensor issue',
            difficulty: 'moderate',
            costLevel: 'low',
            requiresGarage: true
          }
        ],
        warnings: []
      },
      {
        id: 'h3',
        caseId: 'case1',
        causeName: 'EGR-related restriction or sticking valve',
        system: 'Emissions',
        confidenceScore: 10,
        shortExplanation: 'A restricted or stuck EGR valve can cause poor combustion efficiency and elevated soot production, contributing to rapid DPF loading and premature limp mode.',
        supportFactors: [
          'High mileage diesel makes EGR contamination likely',
          'Engine management light supports broader emissions system involvement'
        ],
        weakeningFactors: [
          'EGR issues alone rarely trigger dramatic limp mode',
          'No mention of rough idle or poor cold start'
        ],
        recommendedChecks: [
          {
            what: 'Inspect EGR valve for carbon build-up and check valve response',
            expectedResult: 'Heavy carbon deposits would explain elevated soot generation',
            difficulty: 'moderate',
            costLevel: 'medium',
            requiresGarage: true
          }
        ],
        warnings: []
      },
      {
        id: 'h4',
        caseId: 'case1',
        causeName: 'Intermittent turbo boost or actuator issue',
        system: 'Drivetrain',
        confidenceScore: 5,
        shortExplanation: 'Less likely given the DPF light presence, but turbo actuator faults can also trigger limp mode. Usually accompanied by noticeable loss of power rather than a deferred limp mode onset.',
        supportFactors: [
          'High mileage diesel VGT turbos are prone to sticking actuators'
        ],
        weakeningFactors: [
          'DPF light presence makes this secondary',
          'No mention of noticeable power loss before limp mode',
          'Onset after distance driving is not typical of turbo actuator faults'
        ],
        recommendedChecks: [
          {
            what: 'Check boost pressure under load and test VGT actuator movement',
            expectedResult: 'Normal boost pressure reduces turbo fault likelihood significantly',
            difficulty: 'advanced',
            costLevel: 'medium',
            requiresGarage: true
          }
        ],
        warnings: []
      }
    ],
    questions: [
      {
        id: 'q1',
        caseId: 'case1',
        question: 'Does the engine management light flash or stay solid during limp mode?',
        reason: 'A flashing EML typically indicates an active misfire or serious fault, while a solid light suggests a stored fault code.',
        answer: 'Stays solid',
        answerType: 'choice',
        options: ['Flashes rapidly', 'Stays solid', 'Comes on then off', 'Not sure']
      },
      {
        id: 'q2',
        caseId: 'case1',
        question: 'Have you had the DPF light on before this episode?',
        reason: 'Prior DPF warnings suggest an ongoing issue rather than a new acute fault.',
        answer: 'Yes, once about 6 months ago',
        answerType: 'text'
      }
    ],
    createdAt: '2024-12-15T10:23:00Z',
    updatedAt: '2024-12-15T11:45:00Z'
  },
  {
    id: 'case2',
    userId: 'user1',
    vehicleId: 'v1',
    vehicle: sampleVehicles[0],
    title: 'Rough idle when cold, smooths out when warm',
    symptomDescription: 'Engine idles roughly when first started in the morning, noticeable vibration through steering wheel. Usually clears within 5-10 minutes of driving. No warning lights. Problem has been getting slightly worse over the past 2 months.',
    warningLights: [],
    conditions: ['cold start', 'idle only'],
    recentWork: ['service 4 months ago'],
    urgency: 'monitor',
    status: 'in_progress',
    missingInformation: [
      'Whether spark plugs were replaced at last service',
      'Idle RPM reading (normal vs actual)',
      'Whether rough idle is accompanied by any misfires on live data'
    ],
    doNotDoYet: [
      'Do not replace injectors before testing fuel pressure and compression',
      'Do not assume it is a thermostat issue without checking temperature sensor'
    ],
    repairPathSummary: [
      {
        label: 'Inspect spark plugs',
        description: 'Check condition and gap. Replace if worn. £15-50 for a set depending on spec.',
        costBand: 'low',
        stage: 'check'
      },
      {
        label: 'Check idle air control valve',
        description: 'Carbon-fouled IAC valve is a very common cause of rough cold idle. Cleaning may resolve it.',
        costBand: 'low',
        stage: 'repair'
      },
      {
        label: 'Test coolant temperature sensor',
        description: 'A faulty CTS causes the ECU to run incorrect fuelling on cold start.',
        costBand: 'low',
        stage: 'check'
      }
    ],
    hypotheses: [
      {
        id: 'h5',
        caseId: 'case2',
        causeName: 'Worn or fouled spark plugs',
        system: 'Air/Fuel',
        confidenceScore: 45,
        shortExplanation: 'Cold starting demands more from the ignition system. Marginal spark plugs that work adequately when warm may struggle under the higher fuel enrichment and lower cylinder temperatures of a cold start.',
        supportFactors: [
          'High mileage (112,000 miles)',
          'Problem worsens over time — consistent with progressive wear',
          'Clears when warm: plugs fire more efficiently at operating temperature',
          'No warning lights suggests mild, not catastrophic fault'
        ],
        weakeningFactors: [
          'Service 4 months ago may have included plug replacement (unconfirmed)'
        ],
        recommendedChecks: [
          {
            what: 'Remove and inspect spark plugs for wear, deposits, and correct gap',
            expectedResult: 'Worn electrodes, carbon fouling, or incorrect gap would confirm',
            difficulty: 'moderate',
            costLevel: 'low',
            requiresGarage: false
          }
        ],
        warnings: []
      },
      {
        id: 'h6',
        caseId: 'case2',
        causeName: 'Idle air control valve (IAC) carbon build-up',
        system: 'Air/Fuel',
        confidenceScore: 35,
        shortExplanation: 'The IAC valve controls idle speed when cold. Carbon deposits can cause erratic idle behaviour that resolves as the engine warms and tolerances change.',
        supportFactors: [
          'Rough idle specifically during cold running is classic IAC symptom',
          'High mileage makes carbon build-up likely',
          'Clears when warm supports IAC as primary suspect'
        ],
        weakeningFactors: [
          'If vibration is through steering wheel and not just RPM fluctuation, idle air is less likely to be the sole cause'
        ],
        recommendedChecks: [
          {
            what: 'Inspect and clean the IAC valve or throttle body',
            expectedResult: 'Heavy carbon deposit removal often instantly resolves rough cold idle',
            difficulty: 'moderate',
            costLevel: 'low',
            requiresGarage: false
          }
        ],
        warnings: []
      },
      {
        id: 'h7',
        caseId: 'case2',
        causeName: 'Faulty coolant temperature sensor (CTS)',
        system: 'Electrical',
        confidenceScore: 15,
        shortExplanation: 'The CTS tells the ECU the engine temperature so it can apply correct cold-start enrichment. A sensor reading incorrectly hot when cold will cause lean misfires and rough idle at startup.',
        supportFactors: [
          'Perfectly fits the cold-only symptom profile',
          'Inexpensive sensor with known failure rates'
        ],
        weakeningFactors: [
          'Would typically trigger a check engine light on most modern ECUs',
          'No warning lights reported'
        ],
        recommendedChecks: [
          {
            what: 'Check CTS resistance value against manufacturer spec for ambient temperature',
            expectedResult: 'Out-of-spec reading at cold temperature would confirm sensor fault',
            difficulty: 'moderate',
            costLevel: 'low',
            requiresGarage: false
          }
        ],
        warnings: []
      }
    ],
    questions: [
      {
        id: 'q3',
        caseId: 'case2',
        question: 'Does the RPM fluctuate or just feel rough and low?',
        reason: 'RPM hunting (rising and falling) suggests idle control issue, while low steady rough idle suggests fuelling or ignition.',
        answer: 'Just feels rough, RPM stays around 700-800',
        answerType: 'text'
      }
    ],
    createdAt: '2024-11-20T08:15:00Z',
    updatedAt: '2024-11-22T14:30:00Z'
  },
  {
    id: 'case3',
    userId: 'user1',
    vehicleId: 'v1',
    vehicle: sampleVehicles[0],
    title: 'Battery drain overnight after stereo install',
    symptomDescription: 'Car fails to start after sitting overnight following a new aftermarket stereo installation. Jumped start works fine and car runs normally all day. Battery was new 6 months ago.',
    warningLights: [],
    conditions: ['overnight', 'after sitting'],
    recentWork: ['aftermarket stereo installed'],
    urgency: 'caution',
    status: 'solved',
    outcome: {
      id: 'o1',
      caseId: 'case3',
      solved: true,
      fixDescription: 'Stereo installer had left the permanent live and ignition live wired incorrectly. Stereo was drawing constant power even with ignition off. Rewired correctly.',
      repairCostBand: '50-200',
      notes: 'Should have checked the wiring diagram before assuming the battery was at fault.'
    },
    missingInformation: [],
    doNotDoYet: [
      'Do not replace the battery — it was replaced 6 months ago',
      'Do not assume alternator fault before checking parasitic drain'
    ],
    repairPathSummary: [],
    hypotheses: [],
    questions: [],
    createdAt: '2024-10-05T07:00:00Z',
    updatedAt: '2024-10-08T18:00:00Z'
  }
];

export const faultTypes: FaultType[] = [
  {
    id: 'no-start',
    title: 'No Start',
    icon: 'key',
    description: 'Engine turns over but will not fire, or does not turn over at all.',
    commonCauses: ['Dead or weak battery', 'Faulty starter motor', 'No fuel pressure', 'Failed crankshaft position sensor', 'Immobiliser fault', 'Flooded engine'],
    misdiagnoses: ['Replacing the battery when the alternator is the actual fault', 'Replacing the starter when the issue is a poor earth connection', 'Assuming fuel pump failure before checking fuse'],
    urgencyNote: 'Not immediately dangerous, but can leave you stranded. Diagnose systematically.',
    isUrgent: false
  },
  {
    id: 'limp-mode',
    title: 'Limp Mode',
    icon: 'alert-triangle',
    description: 'Vehicle enters a reduced power state to protect the engine or drivetrain.',
    commonCauses: ['DPF blockage', 'Turbo boost fault', 'Gearbox sensor issue', 'EGR valve stuck', 'Fuel pressure fault', 'Mass airflow sensor fault'],
    misdiagnoses: ['Replacing the turbo before checking boost pipes for splits', 'DPF replacement before forced regen is attempted', 'Assuming the worst without reading fault codes first'],
    urgencyNote: 'Drive cautiously and seek diagnosis soon. Continued driving can cause further damage.',
    isUrgent: false
  },
  {
    id: 'loss-of-power',
    title: 'Loss of Power',
    icon: 'trending-down',
    description: 'Engine feels sluggish, lacks acceleration, or pulls noticeably less than normal.',
    commonCauses: ['Partially blocked fuel filter', 'Clogged air filter', 'MAF sensor fault', 'Turbo underboost', 'Injector fouling', 'Timing chain wear'],
    misdiagnoses: ['Ignoring split boost pipes as a cause of turbo underboost', 'Replacing injectors before fuel pressure is confirmed', 'Blaming the turbo when it is an actuator or vacuum leak'],
    urgencyNote: 'Usually safe to drive but performance will degrade. Do not ignore if it worsens rapidly.',
    isUrgent: false
  },
  {
    id: 'rough-idle',
    title: 'Rough Idle',
    icon: 'activity',
    description: 'Engine vibrates, hunts, or runs unevenly at idle speed.',
    commonCauses: ['Worn spark plugs', 'Idle air control valve', 'Vacuum leak', 'Dirty fuel injectors', 'Coil pack failure', 'Coolant temp sensor fault'],
    misdiagnoses: ['Replacing injectors before checking for vacuum leaks', 'Ignoring coil packs in favour of more expensive diagnostics', 'Assuming EGR issue without testing simpler causes first'],
    urgencyNote: 'Can usually be monitored if no warning lights. Worsen if ignored — address within a few weeks.',
    isUrgent: false
  },
  {
    id: 'overheating',
    title: 'Overheating',
    icon: 'thermometer',
    description: 'Temperature gauge rises above normal range or warning light activates.',
    commonCauses: ['Coolant leak', 'Failed thermostat', 'Water pump failure', 'Blocked radiator', 'Head gasket failure', 'Air lock in cooling system'],
    misdiagnoses: ['Replacing the thermostat when the water pump impeller is eroded', 'Missing a head gasket issue by only checking for white smoke', 'Ignoring intermittent overheating until it becomes severe'],
    urgencyNote: 'Stop driving immediately if temperature enters the red. Continued driving risks catastrophic engine damage.',
    isUrgent: true
  },
  {
    id: 'warning-lights',
    title: 'Warning Lights',
    icon: 'alert-circle',
    description: 'One or more dashboard warning lights are illuminated.',
    commonCauses: ['Oxygen sensor fault', 'EGR valve issue', 'DPF fault', 'Brake system warning', 'ABS sensor fault', 'Battery/charging fault'],
    misdiagnoses: ['Clearing codes without finding and fixing the root cause', 'Assuming a code means the named component is faulty (e.g. O2 sensor code caused by an exhaust leak)', 'Treating multiple lights as multiple separate faults when they share a root cause'],
    urgencyNote: 'Depends entirely on which light. Red lights require immediate attention. Amber lights should be investigated soon.',
    isUrgent: false
  },
  {
    id: 'battery-drain',
    title: 'Battery Drain',
    icon: 'battery',
    description: 'Battery goes flat after the vehicle has been sitting unused.',
    commonCauses: ['Parasitic draw from aftermarket accessories', 'Faulty alternator not charging', 'Old or failing battery', 'Stuck relay keeping circuit live', 'ECU or module not entering sleep mode'],
    misdiagnoses: ['Replacing the battery repeatedly without identifying the drain source', 'Assuming alternator failure without checking charging voltage', 'Missing a stuck relay as the cause of abnormal draw'],
    urgencyNote: 'Not immediately dangerous but can leave you stranded. Test systematically before replacing parts.',
    isUrgent: false
  },
  {
    id: 'smoke',
    title: 'Smoke',
    icon: 'wind',
    description: 'Visible smoke from exhaust or under bonnet.',
    commonCauses: ['White smoke: coolant burning (head gasket)', 'Blue smoke: oil burning (piston rings/valve seals)', 'Black smoke: rich fuelling (injectors/MAF)', 'Burning smell: oil on hot components'],
    misdiagnoses: ['Confusing steam (normal when cold in winter) with white smoke', 'Assuming head gasket failure from white smoke without other symptoms', 'Replacing injectors for black smoke before checking MAF sensor'],
    urgencyNote: 'White smoke with sweet smell: stop driving now. Blue or black smoke: investigate urgently.',
    isUrgent: true
  },
  {
    id: 'vibration',
    title: 'Vibration',
    icon: 'waves',
    description: 'Vibration felt through steering wheel, seat, or body at certain speeds or conditions.',
    commonCauses: ['Wheel imbalance', 'Worn CV joint', 'Damaged wheel or tyre', 'Worn engine mounts', 'Propshaft imbalance', 'Brake disc warping'],
    misdiagnoses: ['Balancing wheels when a CV joint is the actual cause', 'Replacing wheel bearings when an out-of-round tyre is responsible', 'Missing brake disc warping by only checking pads'],
    urgencyNote: 'Depends on when and where vibration occurs. Steering vibration at speed or under braking warrants prompt attention.',
    isUrgent: false
  },
  {
    id: 'intermittent',
    title: 'Intermittent Faults',
    icon: 'shuffle',
    description: 'Problem occurs randomly and is difficult to reproduce.',
    commonCauses: ['Failing crankshaft sensor', 'Intermittent wiring fault or poor earth', 'Temperature-sensitive component failure', 'Loose connector', 'Failing fuel pump under load', 'Intermittent MAF fault'],
    misdiagnoses: ['Replacing parts speculatively due to difficulty reproducing the fault', 'Ignoring stored codes because the light is not currently on', 'Missing wiring faults in favour of expensive component replacement'],
    urgencyNote: 'Difficult to assess without reproduction. If fault causes engine cut-out or loss of steering/brakes, treat as urgent.',
    isUrgent: false
  }
];

export const warningLightOptions = [
  'Engine Management (EML)',
  'DPF / Emissions',
  'Oil Pressure',
  'Temperature / Coolant',
  'Battery / Charging',
  'ABS',
  'Traction Control / ESP',
  'Airbag / SRS',
  'Brake System',
  'Glow Plug (Diesel)',
  'TPMS (Tyre Pressure)',
  'Transmission',
  'Service Due',
  'Other'
];

export const conditionOptions = [
  'Cold start only',
  'Warm engine only',
  'Motorway / high speed',
  'Stop-start / town driving',
  'Under load / acceleration',
  'At idle only',
  'Going uphill',
  'Random / intermittent',
  'After long journeys',
  'First thing in the morning'
];

export const recentWorkOptions = [
  'Full service',
  'Oil and filter change',
  'Battery replaced',
  'Brakes worked on',
  'Turbo work',
  'Sensor replaced',
  'Aftermarket accessory fitted',
  'Exhaust work',
  'Cooling system work',
  'Suspension / steering work',
  'No recent work'
];

export const diagnosticQuestions = [
  {
    question: 'Does the issue happen immediately on startup or only after driving?',
    reason: 'Helps separate cold start faults from temperature or load-related issues.',
    options: ['Immediately on startup', 'After warming up', 'Only after driving a while', 'Varies each time']
  },
  {
    question: 'Does restarting the engine temporarily clear the fault?',
    reason: 'Temporary clearance suggests an ECU-triggered protection state rather than a hard component failure.',
    options: ['Yes, clears completely', 'Yes but returns quickly', 'No change', 'Have not tried']
  },
  {
    question: 'Is there any noticeable loss of power along with the symptom?',
    reason: 'Loss of power alongside other symptoms narrows the fault toward drivetrain, fuelling, or boost-related issues.',
    options: ['Significant power loss', 'Mild sluggishness', 'No power loss', 'Not sure']
  },
  {
    question: 'Any unusual smells? Oil burning, sweetness, fuel, or burning plastic?',
    reason: 'Specific smells are highly diagnostic. Sweet smell indicates coolant; oil smell suggests burning oil; fuel smell indicates over-fuelling or a leak.',
    options: ['Sweet / antifreeze smell', 'Burning oil smell', 'Fuel smell', 'Burning plastic', 'No unusual smell']
  },
  {
    question: 'Does the fault change with temperature? Better in summer, worse in winter?',
    reason: 'Temperature sensitivity helps identify components that fail under thermal stress or cold conditions.',
    options: ['Worse when cold', 'Worse when hot', 'No temperature relationship', 'Only in extremes']
  }
];
