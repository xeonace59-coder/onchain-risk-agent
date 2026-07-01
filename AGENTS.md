## Repo purpose
This repository contains a cloud-hosted professional service agent called Onchain Intel Agent.

## Product shape
This is a hosted service agent for freelance marketplace work.
It is not a downloadable app, desktop tool, or consumer package.

## Primary function
The agent accepts structured job/task inputs related to on-chain intelligence and returns evidence-based structured outputs.

## Supported tasks
- risk_scan
- contract_review
- token_profile
- wallet_exposure_check
- liquidity_check
- holder_distribution_check
- monitoring_snapshot
- entity_normalization

## Input expectations
The service should accept structured JSON payloads with task_type, target, optional chain, depth, output_mode, and notes.

## Output expectations
The service should return consistent machine-readable JSON with:
- status
- risk_level
- confidence
- summary
- findings
- limitations
- recommended_next_checks

## Design rules
- service-oriented architecture
- deployment-first
- cloud-ready
- strong validation
- no secrets in code
- no financial advice
- no malicious-use assistance
- no local-download product assumptions

## Deployment goal
Designed for Railway or similar cloud hosting, and later integration with Claw Work or similar marketplaces.
