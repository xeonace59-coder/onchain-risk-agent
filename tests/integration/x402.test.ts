import request from 'supertest';
import app from '../../src/api/server';
import { resourceServer } from '../../src/api/x402-route';

describe('Coinbase x402 Route Integration', () => {
  beforeAll(async () => {
    // Wait for the resource server to finish initializing if applicable
    if (resourceServer) {
      try {
        await resourceServer.initialize();
      } catch (err) {
        // Safe to ignore if already initialized
      }
    }
  });

  it('should return 402 with proper payment-required headers on unpaid request', async () => {
    const res = await request(app)
      .post('/task-x402')
      .send({
        task_type: 'risk_scan',
        target: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
      });

    expect(res.status).toBe(402);
    expect(res.headers['payment-required']).toBeDefined();

    const paymentRequiredHeader = res.headers['payment-required'];
    const decoded = JSON.parse(Buffer.from(paymentRequiredHeader, 'base64').toString('utf-8'));

    expect(decoded.x402Version).toBe(2);
    expect(decoded.accepts).toBeDefined();
    expect(decoded.accepts.length).toBeGreaterThan(0);
    expect(decoded.accepts[0].scheme).toBe('exact');
    expect(decoded.accepts[0].network).toBe('eip155:84532');
    expect(decoded.accepts[0].amount).toBe('5000');
    expect(decoded.accepts[0].asset).toBe('0x036CbD53842c5426634e7929541eC2318f3dCF7e');
  });

  it('should still return 402 (paywalled) for invalid task input if unpaid', async () => {
    const res = await request(app)
      .post('/task-x402')
      .send({
        task_type: 'invalid'
      });

    // Unpaid requests with invalid input are intercepted by the paywall middleware first
    expect(res.status).toBe(402);
    expect(res.headers['payment-required']).toBeDefined();
  });

  it('should accept paid request with valid simulated signed payment proof', async () => {
    if (resourceServer) {
      const originalVerify = resourceServer.verifyPayment.bind(resourceServer);
      const originalSettle = resourceServer.settlePayment.bind(resourceServer);

      // Temporarily mock verify & settle for this test to simulate end-to-end payment success
      resourceServer.verifyPayment = async (paymentPayload: any, requirements: any) => {
        return {
          isValid: true,
          matchedRequirements: requirements,
        };
      };

      resourceServer.settlePayment = async (paymentPayload: any, requirements: any) => {
        return {
          success: true,
          transaction: '0xmocked_transaction_hash',
        };
      };

      try {
        const payload = {
          x402Version: 2,
          accepted: {
            scheme: 'exact',
            network: 'eip155:84532',
            amount: '5000',
            asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
            payTo: '0x0000000000000000000000000000000000000000',
            maxTimeoutSeconds: 300,
            extra: {
              name: 'USDC',
              version: '2'
            }
          },
          payment: {
            // Standard simulated EVM Exact payment fields
            payer: '0x1111111111111111111111111111111111111111',
            to: '0x0000000000000000000000000000000000000000',
            amount: '5000', // 0.005 USDC in atomic units (6 decimals)
            nonce: '0x1234567890abcdef',
            signature: '0x' + 'a'.repeat(130),
          }
        };

        const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');

        const res = await request(app)
          .post('/task-x402')
          .set('PAYMENT-SIGNATURE', base64Payload)
          .send({
            task_type: 'risk_scan',
            target: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
          });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('success');
        expect(res.body.meta.target).toBe('0x71C7656EC7ab88b098defB751B7401B5f6d8976F');
      } finally {
        // Restore original functions
        resourceServer.verifyPayment = originalVerify;
        resourceServer.settlePayment = originalSettle;
      }
    }
  });
});
