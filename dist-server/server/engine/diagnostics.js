import { randomUUID } from 'node:crypto';
import { getAiStatus } from './ai.js';
const MODULES = [
    'system-classifier',
    'misfire-rough-idle',
    'overheating-cooling',
    'loss-of-power',
    'battery-charging',
    'brakes',
    'steering-suspension',
    'transmission',
    'obd-context',
    'quote-review',
];
export function getBootstrap() {
    return {
        appName: 'RootCause API',
        apiVersion: '0.1.0',
        capabilities: ['diagnostics', 'obd-analysis', 'second-opinion', 'rules-engine'],
        diagnosticModules: MODULES,
        deploymentMode: process.env.NODE_ENV === 'production' ? 'production' : 'local',
        ai: getAiStatus(),
    };
}
function textIncludes(text, patterns) {
    const lower = text.toLowerCase();
    return patterns.some((pattern) => lower.includes(pattern));
}
function detectSystems(intake) {
    const text = [
        intake.symptomDescription,
        intake.noises ?? '',
        intake.smells ?? '',
        ...(intake.obdCodes ?? []),
        ...intake.warningLights,
    ].join(' ').toLowerCase();
    const systems = new Set();
    if (textIncludes(text, ['misfire', 'rough idle', 'stutter', 'hesitation']))
        systems.add('Ignition / Combustion');
    if (textIncludes(text, ['overheat', 'coolant', 'temperature', 'boiling']))
        systems.add('Cooling');
    if (textIncludes(text, ['battery', 'alternator', 'won’t start', "won't start", 'flat battery']))
        systems.add('Charging / Starting');
    if (textIncludes(text, ['gearbox', 'transmission', 'shift', 'clutch', 'slip']))
        systems.add('Transmission / Drivetrain');
    if (textIncludes(text, ['brake', 'stopping', 'pedal']))
        systems.add('Braking');
    if (textIncludes(text, ['steering', 'suspension', 'knock', 'clunk', 'vibration']))
        systems.add('Steering / Suspension');
    if (textIncludes(text, ['p0', 'emissions', 'dpf', 'egr', 'cat', 'oxygen sensor']))
        systems.add('Emissions / Fueling');
    if (systems.size === 0)
        systems.add('General Powertrain');
    return [...systems];
}
function detectUrgency(intake) {
    const text = [
        intake.symptomDescription,
        intake.noises ?? '',
        intake.smells ?? '',
        ...intake.warningLights,
        ...(intake.obdCodes ?? []),
    ].join(' ').toLowerCase();
    const reasons = [];
    let urgency = 'caution';
    if (textIncludes(text, ['oil pressure', 'no oil pressure', 'brake failure', 'fuel leak'])) {
        urgency = 'stop';
        reasons.push('The described symptoms match a high-risk fault that should not be deferred.');
    }
    else if (textIncludes(text, ['overheat', 'overheating', 'flashing engine light', 'severe misfire'])) {
        urgency = 'urgent';
        reasons.push('The fault can worsen quickly and risks secondary damage if ignored.');
    }
    else if (textIncludes(text, ['intermittent', 'warning light', 'vibration', 'hesitation'])) {
        urgency = 'caution';
        reasons.push('The vehicle may still be drivable, but the issue needs structured checks soon.');
    }
    else {
        urgency = 'monitor';
        reasons.push('The current symptom set does not strongly indicate immediate danger.');
    }
    if (intake.isDrivable === false && urgency !== 'stop') {
        urgency = 'urgent';
        reasons.push('The vehicle is reported as not safely drivable.');
    }
    return { urgency, reasons };
}
function buildHypotheses(intake, systems) {
    const text = intake.symptomDescription.toLowerCase();
    const hypotheses = [];
    if (textIncludes(text, ['rough idle', 'misfire', 'hesitation'])) {
        hypotheses.push({
            causeName: 'Ignition or mixture imbalance',
            system: 'Ignition / Combustion',
            confidenceScore: 72,
            supportFactors: ['Symptoms point to unstable combustion under idle or load.', 'These complaints often trace to spark, coil, air-metering, or fueling issues.'],
            weakeningFactors: intake.obdCodes?.length ? [] : ['No fault-code confirmation has been captured yet.'],
            shortExplanation: 'The symptom pattern fits a combustion issue more than a single hard-part failure, so basic spark/air/fuel checks should come before parts replacement.',
        });
    }
    if (textIncludes(text, ['overheat', 'coolant', 'temperature'])) {
        hypotheses.push({
            causeName: 'Cooling system pressure or flow fault',
            system: 'Cooling',
            confidenceScore: 78,
            supportFactors: ['Temperature-related wording strongly suggests cooling-system involvement.', 'Cooling faults often come from leaks, thermostat issues, fans, or circulation problems rather than a major engine fault first.'],
            weakeningFactors: ['No live coolant temperature or pressure-test result is available.'],
            shortExplanation: 'The evidence points to the cooling circuit first; confirm coolant loss, fan operation, and circulation before escalating to internal engine damage.',
        });
    }
    if (textIncludes(text, ['battery', 'alternator', 'flat battery', 'won’t start', "won't start"])) {
        hypotheses.push({
            causeName: 'Charging or parasitic drain issue',
            system: 'Charging / Starting',
            confidenceScore: 68,
            supportFactors: ['Starting and battery complaints usually cluster around charging output, battery health, or excessive draw.', 'These faults are measurable before parts are replaced.'],
            weakeningFactors: ['No battery voltage readings were provided.'],
            shortExplanation: 'The most efficient path is to verify voltage and draw data before replacing the battery or alternator.',
        });
    }
    if (hypotheses.length === 0) {
        hypotheses.push({
            causeName: 'System-level fault still needs evidence',
            system: systems[0] ?? 'General Powertrain',
            confidenceScore: 54,
            supportFactors: ['There is enough information to identify likely systems, but not enough to confirm a specific component.'],
            weakeningFactors: ['The case still lacks high-signal evidence such as fault codes, temperature context, or a clear trigger pattern.'],
            shortExplanation: 'The next step should be targeted evidence-gathering rather than guessing at parts.',
        });
    }
    return hypotheses.slice(0, 3);
}
function buildChecks(systems, intake) {
    const checks = [];
    const text = intake.symptomDescription.toLowerCase();
    if (systems.includes('Ignition / Combustion')) {
        checks.push({
            what: 'Scan for stored and pending fault codes, then inspect spark plugs and coils',
            expectedResult: 'Misfire or mixture codes help separate spark, air-metering, and fueling faults before replacing components.',
            difficulty: 'easy',
            costLevel: 'free',
            requiresGarage: false,
            reason: 'This is the fastest way to avoid replacing ignition parts blindly.',
        });
    }
    if (systems.includes('Cooling')) {
        checks.push({
            what: 'Check coolant level, visible leaks, fan operation, and heater performance from cold start',
            expectedResult: 'Loss of coolant, no fan operation, or poor cabin heat points toward a cooling-system fault rather than a head-gasket conclusion by default.',
            difficulty: 'easy',
            costLevel: 'free',
            requiresGarage: false,
            reason: 'Cooling issues often have obvious first-line evidence.',
        });
    }
    if (systems.includes('Charging / Starting')) {
        checks.push({
            what: 'Measure battery voltage engine-off and engine-running',
            expectedResult: 'Low resting voltage suggests battery health issues; low charging voltage points toward alternator, wiring, or belt problems.',
            difficulty: 'easy',
            costLevel: 'low',
            requiresGarage: false,
            reason: 'Voltage testing gives objective evidence before any charging-system replacement.',
        });
    }
    if (textIncludes(text, ['vibration', 'knock', 'clunk'])) {
        checks.push({
            what: 'Road-test to isolate when the noise or vibration appears',
            expectedResult: 'Knowing whether it changes with speed, braking, steering angle, or engine load narrows the fault path significantly.',
            difficulty: 'moderate',
            costLevel: 'free',
            requiresGarage: false,
            reason: 'Pattern isolation matters more than generic part swapping.',
        });
    }
    if (checks.length === 0) {
        checks.push({
            what: 'Capture one clean symptom pattern with trigger conditions and any warning lights',
            expectedResult: 'A consistent trigger pattern will let the next diagnostic step target one system rather than several.',
            difficulty: 'easy',
            costLevel: 'free',
            requiresGarage: false,
            reason: 'The case still needs better signal before expensive checks.',
        });
    }
    return checks.slice(0, 4);
}
function buildNextQuestion(intake) {
    const answered = intake.previousAnswers?.length ?? 0;
    if (answered === 0) {
        return {
            question: 'What most reliably triggers the fault?',
            reason: 'Trigger conditions are high-value evidence that narrow the system faster than generic descriptions.',
            options: ['Cold start', 'Warm engine', 'Under acceleration', 'At steady speed', 'Not sure'],
        };
    }
    if (answered === 1) {
        return {
            question: 'Has any warning light, message, smoke, or smell appeared with the fault?',
            reason: 'Correlated warning signs separate combustion, cooling, and electrical paths quickly.',
            options: ['Yes, warning light', 'Yes, smell or smoke', 'Yes, both', 'No', 'Not sure'],
        };
    }
    return {
        question: 'What basic check or code read has already been done?',
        reason: 'The server needs to know which cheap checks are already ruled out before escalating recommendations.',
        options: ['No checks yet', 'Visual checks only', 'OBD scan done', 'Garage inspected it', 'Not sure'],
    };
}
export function analyzeDiagnosticCase(request) {
    const { intake } = request;
    const systems = detectSystems(intake);
    const { urgency } = detectUrgency(intake);
    const hypotheses = buildHypotheses(intake, systems);
    const recommendedChecks = buildChecks(systems, intake);
    return {
        caseId: randomUUID(),
        summary: `RootCause has classified this as a ${systems.join(', ')} problem first. The current evidence supports a guided diagnostic path, but not a confident part-replacement decision yet.`,
        urgency,
        confidenceBand: intake.obdCodes?.length || intake.warningLights.length ? 'moderate' : 'weak',
        affectedSystems: systems,
        hypotheses,
        recommendedChecks,
        doNotDoYet: [
            'Do not authorize expensive replacement parts until the first-line checks above are completed.',
        ],
        missingInformation: [
            'Whether the issue changes with engine temperature, speed, and load.',
            'Any stored or pending OBD codes.',
        ],
        nextQuestion: buildNextQuestion(intake),
    };
}
const OBD_REFERENCE = {
    P0420: {
        code: 'P0420',
        title: 'Catalyst System Efficiency Below Threshold',
        whatItMeans: 'The ECU believes the catalytic converter is not cleaning exhaust gases as effectively as expected.',
        urgency: 'caution',
        urgencyNote: 'Usually safe short-term, but diagnose it before replacing the catalytic converter.',
        likelyCauses: [
            { cause: 'Worn catalytic converter', likelihood: 'high', explanation: 'Aged catalysts are common, especially at higher mileage.' },
            { cause: 'Downstream oxygen sensor fault', likelihood: 'medium', explanation: 'A lazy sensor can make a healthy catalyst look inefficient.' },
            { cause: 'Exhaust leak before the rear sensor', likelihood: 'medium', explanation: 'Fresh air entering the exhaust can skew the sensor reading.' },
        ],
        commonMisdiagnoses: [
            'Replacing the catalytic converter before testing the rear O2 sensor.',
            'Ignoring exhaust leaks and installing a new converter into the same unresolved fault chain.',
        ],
        firstChecks: [
            'Inspect for exhaust leaks around the manifold, flex section, and catalytic converter.',
            'Review upstream and downstream O2 sensor activity before pricing a catalytic converter.',
        ],
    },
    P0300: {
        code: 'P0300',
        title: 'Random / Multiple Cylinder Misfire',
        whatItMeans: 'The engine is misfiring across multiple cylinders or the ECU cannot isolate a single cylinder.',
        urgency: 'urgent',
        urgencyNote: 'Repeated misfires can damage the catalytic converter and should be addressed soon.',
        likelyCauses: [
            { cause: 'Ignition components or spark plugs', likelihood: 'high', explanation: 'Common first-line causes of unstable combustion.' },
            { cause: 'Air or fueling imbalance', likelihood: 'high', explanation: 'Vacuum leaks, MAF faults, or fueling problems can trigger broad misfires.' },
            { cause: 'Compression or mechanical fault', likelihood: 'low', explanation: 'Less common, but relevant if basic checks do not explain the misfire.' },
        ],
        commonMisdiagnoses: [
            'Replacing all coils before checking plugs, codes, and live data.',
            'Ignoring lean-condition codes that are actually causing the misfire.',
        ],
        firstChecks: [
            'Check stored companion codes and freeze-frame data.',
            'Inspect spark plugs and confirm coil output before replacing parts.',
        ],
    },
};
export function analyzeObd(request) {
    const codes = request.codes.map((code) => {
        const normalized = code.toUpperCase();
        return OBD_REFERENCE[normalized] ?? {
            code: normalized,
            title: 'Contextual OBD code interpretation',
            whatItMeans: `RootCause does not have a handcrafted reference for ${normalized} yet, so this needs symptom-led interpretation rather than a generic definition alone.`,
            urgency: detectUrgency(request.intake).urgency,
            urgencyNote: 'Prioritize the code that best matches the symptom trigger and any drivability issue.',
            likelyCauses: [
                { cause: 'Primary fault in the system indicated by the code family', likelihood: 'medium', explanation: 'The code still needs supporting symptom and live-data context.' },
            ],
            commonMisdiagnoses: [
                'Replacing the named part from the code definition without checking wiring, leaks, or upstream causes.',
            ],
            firstChecks: [
                'Confirm the code is current, not historical, and gather freeze-frame or live-data context.',
            ],
        };
    });
    const hasLeanMisfireCombo = request.codes.includes('P0171') && request.codes.includes('P0300');
    return {
        codes,
        combinedPattern: hasLeanMisfireCombo
            ? 'The lean code and random misfire likely belong to the same fault path; air-metering or vacuum leaks should be checked before replacing ignition parts.'
            : undefined,
        priorityCode: codes[0]?.code,
    };
}
export function analyzeSecondOpinion(request) {
    const text = `${request.mechanicDiagnosis} ${request.proposedFix}`.toLowerCase();
    const symptomText = request.intake.symptomDescription.toLowerCase();
    let verdict = 'uncertain';
    let confidence = 62;
    let costAssessment = 'cannot_assess';
    const concerns = [];
    const whatToVerify = [];
    if (textIncludes(text, ['replace']) && !textIncludes(text, ['test', 'inspect', 'confirm'])) {
        verdict = 'questionable';
        confidence = 74;
        concerns.push('The proposed fix jumps directly to replacement without stating the confirming checks.');
        whatToVerify.push('Ask what evidence confirmed the failed part, not just the symptom match.');
    }
    if (textIncludes(symptomText, ['rough idle', 'misfire']) && textIncludes(text, ['coil'])) {
        whatToVerify.push('Confirm spark plugs, fuel trims, and any lean-condition codes before replacing multiple coils.');
    }
    if (textIncludes(request.quoteAmount.toLowerCase(), ['1000', '1200', '1500', '1800'])) {
        costAssessment = 'high';
        concerns.push('The quote is substantial enough that the confirming evidence should be explicit.');
    }
    return {
        verdict,
        confidence,
        fitsSymptoms: !textIncludes(text, ['head gasket']) || textIncludes(symptomText, ['overheat', 'coolant', 'white smoke']),
        fitExplanation: 'The proposed diagnosis may fit the broad complaint, but RootCause still wants the supporting evidence before a high-cost authorization.',
        reasoning: 'Second-opinion mode is designed to stop expensive part-swaps. The main question is whether the mechanic has evidence that rules out cheaper upstream causes.',
        concerns,
        whatToVerify: whatToVerify.length
            ? whatToVerify
            : ['Ask for the exact test result, live-data reading, or inspection finding that confirmed the diagnosis.'],
        alternativeCauses: ['A cheaper upstream fault causing the same symptom pattern.', 'A sensor, leak, wiring, or maintenance issue that has not been ruled out yet.'],
        costAssessment,
        costNote: costAssessment === 'high'
            ? 'Treat this as a verification threshold: get the evidence before you approve the repair.'
            : 'Cost may be reasonable, but the diagnostic proof still matters more than the wording of the quote.',
        recommendation: 'Do not approve expensive work until the shop can show the confirming checks and explain what cheaper alternatives have been ruled out.',
    };
}
