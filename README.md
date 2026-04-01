# RootCause

AI-powered vehicle diagnostic intelligence. RootCause uses Claude to run adaptive diagnostic sessions — asking targeted follow-up questions, building ranked fault hypotheses in real time, and generating a detailed Diagnostic Intelligence Report for any vehicle and symptom.

## Features

- **Adaptive diagnostic sessions** — Claude asks tailored follow-up questions based on your vehicle, symptoms, and previous answers
- **Live hypothesis engine** — Confidence scores update in real time as you answer questions
- **Diagnostic Intelligence Report** — Ranked fault hypotheses with supporting/weakening factors, recommended checks, cost estimates, and a repair path
- **AI symptom suggestions** — As you type, Claude suggests richer descriptions to improve diagnostic accuracy
- **Garage** — Save and revisit previous diagnostic cases per vehicle
- **Voice input** — Describe symptoms by voice (Pro)
- **Reasoning chain** — See exactly how RootCause narrows the fault path (Pro)
- **OBD code analysis** — Paste fault codes for instant AI interpretation
- **Second opinion** — Get an independent AI review of any existing diagnosis

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- Framer Motion
- Zustand
- Claude claude-sonnet-4-6 (Anthropic)

## Getting Started

```bash
npm install
npm run build:api
npm run start:api
npm run dev
```

## Environment Variables

Create a `.env` file in the project root:

```
ANTHROPIC_API_KEY=your_api_key_here
VITE_API_BASE_URL=http://localhost:8787
```

`ANTHROPIC_API_KEY` is read by the backend API, not the browser app. Without a server-side key, the app still runs using mock/deterministic fallback responses.

## API Scaffold

This repo now includes an initial backend scaffold under `server/` with typed contracts in `shared/`.

Available endpoints:

- `GET /api/health`
- `GET /api/bootstrap`
- `POST /api/diagnostics/analyze`
- `POST /api/obd/analyze`
- `POST /api/second-opinion`
- `POST /api/ai/symptom-suggestions`
- `POST /api/ai/warning-lights`
- `POST /api/ai/fault-explanation`
