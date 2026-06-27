# Onchain Intel Agent

Production-grade on-chain intelligence agent for crypto entity analysis.

## Features
- **Strict Validation:** Input and output enforced via Zod.
- **Conservative Risk Handling:** Refusal logic for malicious or unsafe requests.
- **Production-Ready:** Structured logging, error handling, and health checks.
- **Task Types:** `risk_scan`, `contract_review`, `token_profile`, `wallet_exposure_check`, `liquidity_check`, `holder_distribution_check`, `monitoring_snapshot`, `entity_normalization`.

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
```bash
npm install
```

### Environment Variables
Copy `.env.example` to `.env` and configure:
```bash
PORT=3000
LOG_LEVEL=info
```

### Development
```bash
npm run dev
```

### Testing
```bash
npm test
```

### Build & Start
```bash
npm run build
npm start
```

## API Usage

### Health Check
`GET /health`

### Process Task
`POST /task`

**Payload:**
```json
{
  "task_type": "risk_scan",
  "target": "0x1234...",
  "chain": "ethereum",
  "depth": "standard"
}
```

**Example Curl:**
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{"task_type": "risk_scan", "target": "0x1234567890123456789012345678901234567890"}'
```

## Deployment
This repository is ready for deployment on platforms like Railway, Heroku, or AWS. It uses standard npm scripts and respects the `PORT` environment variable.

## Safety & Ethics
- Never provides financial advice.
- Refuses requests involving theft, phishing, or private key handling.
- Clearly separates facts from inferences.
