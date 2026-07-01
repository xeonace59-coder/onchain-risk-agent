# Onchain Intel Agent Service

A professional, cloud-hosted on-chain intelligence agent for freelance marketplace tasks.

## Overview
This repository contains the **Onchain Intel Agent**, a production-grade service designed to be deployed in the cloud and integrated with platforms like **Claw Work**. It provides structured, evidence-based analysis of crypto entities including tokens, contracts, and wallets.

## Core Features
- **Marketplace Ready:** Designed to accept structured "job" inputs and return machine-readable results.
- **Cloud-First:** Optimized for deployment on platforms like Railway, Heroku, or AWS.
- **Conservative Analysis:** Strict adherence to evidence-based findings with no financial advice.
- **Safety & Compliance:** Built-in refusal logic for malicious or unsafe requests.

## Task Types
The agent supports the following intelligence tasks:
- `risk_scan`: Severity-based risk assessment.
- `contract_review`: Analysis of smart contract vulnerabilities and privileges.
- `token_profile`: Detailed on-chain token metadata.
- `wallet_exposure_check`: Scanning for interaction with flagged entities.
- `liquidity_check`: Pool depth and concentration risk analysis.
- `holder_distribution_check`: Top holder and cluster analysis.
- `monitoring_snapshot`: Point-in-time state capture.
- `entity_normalization`: Cross-chain entity resolution.

## Getting Started

### Environment Setup
1. Copy `.env.example` to `.env`.
2. Configure `PORT` (default: 3000) and `LOG_LEVEL`.

### Local Development
```bash
npm install
npm run build
npm start
```

### Running Tests
```bash
npm test
npm run stress-test
```

## Marketplace Integration

### Job Payload (Input)
```json
{
  "task_type": "risk_scan",
  "target": "0x1234567890123456789012345678901234567890",
  "chain": "ethereum",
  "depth": "standard",
  "notes": "Analyze for potential rugpull indicators."
}
```

### Job Result (Output)
```json
{
  "status": "success",
  "meta": {
    "task_type": "risk_scan",
    "target": "0x1234...",
    "generated_at": "2024-06-27T12:00:00Z"
  },
  "summary": {
    "risk_level": "low",
    "confidence": "high",
    "key_observations": ["..."],
    "recommended_next_checks": ["..."]
  }
}
```

## Deployment
Deploy as a persistent service using the included `Dockerfile` or direct npm scripts.

### Railway Deployment
1. Connect this repo to Railway.
2. Railway will automatically detect the `start` script.
3. Expose the configured `PORT`.

## Safety Policy
- No financial or investment advice.
- Refusal of tasks related to theft, phishing, or private key handling.
- Clear separation of verified facts from inferences.
