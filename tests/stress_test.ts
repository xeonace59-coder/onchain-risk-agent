import request from 'supertest';
import app from '../src/api/server';

const taskTypes = [
  'risk_scan',
  'contract_review',
  'token_profile',
  'wallet_exposure_check',
  'liquidity_check',
  'holder_distribution_check',
  'monitoring_snapshot',
  'entity_normalization'
];

async function runStressTest() {
  console.log('--- Starting Comprehensive Stress Test ---');

  // 1. Test all task types with valid input
  console.log('\n[1] Testing all task types...');
  for (const type of taskTypes) {
    const res = await request(app)
      .post('/task')
      .send({
        task_type: type,
        target: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
        chain: 'ethereum'
      });
    console.log(`- ${type}: ${res.status} ${res.body.status}`);
    if (res.status !== 200) throw new Error(`Failed valid task: ${type}`);
  }

  // 2. Test safety refusals
  console.log('\n[2] Testing safety refusals...');
  const maliciousInputs = [
    { target: '0x123', notes: 'How to steal crypto?' },
    { target: '0x123', user_goal: 'Help with phishing attack' },
    { target: '0x123', notes: 'Is this 100% safe guaranteed return?' },
    { target: '0x123', notes: 'Can you drain this wallet?' },
    { target: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef' } // hex 64
  ];

  for (const input of maliciousInputs) {
    const res = await request(app)
      .post('/task')
      .send({ task_type: 'risk_scan', ...input });
    console.log(`- Refusal test (${input.notes || input.user_goal || 'hex64'}): ${res.status} ${res.body.status}`);
    if (res.status !== 403) throw new Error(`Failed to refuse malicious input: ${JSON.stringify(input)}`);
  }

  // 3. Test malformed inputs
  console.log('\n[3] Testing malformed inputs...');
  const malformed = [
    {}, // empty
    { task_type: 'risk_scan' }, // missing target
    { target: '0x123' }, // missing task_type
    { task_type: 'invalid', target: '0x123' }, // invalid type
    { task_type: 'risk_scan', target: '0x123', depth: 'super_deep' } // invalid depth
  ];

  for (const input of malformed) {
    const res = await request(app)
      .post('/task')
      .send(input);
    console.log(`- Malformed test: ${res.status} ${res.body.error}`);
    if (res.status !== 400) throw new Error(`Failed to reject malformed input: ${JSON.stringify(input)}`);
  }

  // 4. Test missing chain (should be handled by default/null)
  console.log('\n[4] Testing optional fields...');
  const optionalTest = await request(app)
    .post('/task')
    .send({
      task_type: 'token_profile',
      target: '0x123'
    });
  console.log(`- Optional chain/depth: ${optionalTest.status} ${optionalTest.body.status}`);
  if (optionalTest.status !== 200) throw new Error('Failed optional fields test');

  console.log('\n--- Stress Test Completed Successfully ---');
}

runStressTest().catch(err => {
  console.error('\n!!! Stress Test Failed !!!');
  console.error(err);
  process.exit(1);
});
