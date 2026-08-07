import express from 'express';
import { TaskInputSchema } from '../types/schema';
import { intelligenceService } from '../services/intelligence.service';
import { validateRequest } from '../middleware/error.middleware';
import logger from '../utils/logger';

const router = express.Router();

// Network Configurations
const X402_NETWORK = (process.env.X402_NETWORK || 'base-sepolia').toLowerCase();
const X402_PAY_TO = process.env.X402_PAY_TO || '0x0000000000000000000000000000000000000000';
const X402_FACILITATOR_URL = process.env.X402_FACILITATOR_URL || 'https://x402.org/facilitator';

let networkId = 'eip155:84532'; // Default Base Sepolia CAIP-2
let assetAddress = '0x036cbd53842c5426634e7929541ec2318f3dcf7e'; // Base Sepolia USDC

if (X402_NETWORK === 'base') {
  networkId = 'eip155:8453'; // Base Mainnet CAIP-2
  assetAddress = '0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913'; // Base Mainnet USDC

  // Fail-loud if running on mainnet with default/placeholder payTo address
  if (X402_PAY_TO === '0x0000000000000000000000000000000000000000') {
    throw new Error('CRITICAL CONFIGURATION ERROR: Running on Mainnet Base but X402_PAY_TO is unset or set to the placeholder address.');
  }
} else if (X402_NETWORK !== 'base-sepolia') {
  logger.warn(`Unknown X402_NETWORK: "${X402_NETWORK}". Defaulting to "base-sepolia" configurations.`);
}

let paymentMiddlewareInstance: any = null;
let resourceServer: any = null;

try {
  const { HTTPFacilitatorClient, x402ResourceServer } = require('@x402/core/server');
  const { ExactEvmScheme } = require('@x402/evm/exact/server');
  const { paymentMiddlewareFromHTTPServer, x402HTTPResourceServer } = require('@x402/express');

  logger.info(`Initializing x402 Coinbase Agent.market / MCP-Hive route with network: ${X402_NETWORK}, payTo: ${X402_PAY_TO}, facilitator: ${X402_FACILITATOR_URL}`);

  const facilitatorClient = new HTTPFacilitatorClient({
    url: X402_FACILITATOR_URL,
  });

  resourceServer = new x402ResourceServer(facilitatorClient)
    .register(networkId, new ExactEvmScheme());

  // Register explicit lifecycle logging hooks
  resourceServer.onBeforeVerify((context: any) => {
    console.log(`[TRACE][x402] onBeforeVerify starting at ${new Date().toISOString()}`);
    logger.info('[x402] Received verification request. Parsing payment payload...', {
      metadata: {
        payer: context.paymentPayload?.payment?.payer,
        amount: context.paymentPayload?.payment?.amount,
        nonce: context.paymentPayload?.payment?.nonce
      }
    });
  });

  resourceServer.onAfterVerify((context: any) => {
    console.log(`[TRACE][x402] onAfterVerify completed at ${new Date().toISOString()}. isValid: ${context.result?.isValid}`);
    logger.info('[x402] Payment payload successfully verified by facilitator.', {
      metadata: { isValid: context.result?.isValid }
    });
  });

  resourceServer.onVerifyFailure((context: any) => {
    console.log(`[TRACE][x402] onVerifyFailure triggered at ${new Date().toISOString()}. Error: ${context.error?.message || context.error}`);
    logger.error('[x402] Payment payload verification FAILED.', {
      metadata: {
        error: context.error?.message || context.error,
        invalidReason: context.error?.invalidReason,
        invalidMessage: context.error?.invalidMessage
      }
    });
  });

  resourceServer.onBeforeSettle((context: any) => {
    console.log(`[TRACE][x402] onBeforeSettle starting at ${new Date().toISOString()}`);
    logger.info('[x402] Initiating on-chain payment settlement with facilitator...', {
      metadata: { payer: context.paymentPayload?.payment?.payer }
    });
  });

  resourceServer.onAfterSettle((context: any) => {
    console.log(`[TRACE][x402] onAfterSettle completed successfully at ${new Date().toISOString()}. Tx: ${context.result?.transaction}`);
    logger.info('[x402] On-chain payment settlement completed successfully.', {
      metadata: { txHash: context.result?.transaction }
    });
  });

  resourceServer.onSettleFailure((context: any) => {
    console.log(`[TRACE][x402] onSettleFailure triggered at ${new Date().toISOString()}. Error: ${context.error?.message || context.error}`);
    logger.error('[x402] On-chain payment settlement FAILED.', {
      metadata: {
        error: context.error?.message || context.error,
        errorMessage: context.error?.errorMessage,
        errorReason: context.error?.errorReason
      }
    });
  });

  const routesConfig = {
    'POST /task-x402': {
      accepts: {
        scheme: 'exact',
        network: networkId,
        asset: assetAddress,
        payTo: X402_PAY_TO,
        price: '$0.005', // $0.005 fee
        maxTimeoutSeconds: 300,
      },
      description: 'Real-time on-chain risk analysis via Coinbase Agent.market / MCP-Hive',
      mimeType: 'application/json',
    },
  };

  const httpServer = new x402HTTPResourceServer(resourceServer, routesConfig);
  paymentMiddlewareInstance = paymentMiddlewareFromHTTPServer(httpServer);

  // Initialize the resource server in-process
  resourceServer.initialize()
    .then(() => {
      logger.info('Coinbase x402 Resource Server initialized successfully');
    })
    .catch((err: any) => {
      logger.error('Failed to initialize Coinbase x402 Resource Server asynchronously', { metadata: { error: err } });
    });

} catch (err) {
  logger.error('Failed to load Coinbase x402 middleware', { metadata: { error: err } });
}

// Router-level Middleware for x402 payment validation
router.use((req, res, next) => {
  if (paymentMiddlewareInstance) {
    paymentMiddlewareInstance(req, res, next);
  } else {
    logger.warn('Coinbase x402 payment middleware not initialized, bypassing payment check.');
    next();
  }
});

// Task Endpoint gated by x402
router.post('/task-x402', validateRequest(TaskInputSchema), async (req, res) => {
  try {
    const result = await intelligenceService.processTask(req.body);

    if (result.status === 'refused') {
      return res.status(403).json(result);
    }

    res.json(result);
  } catch (error) {
    logger.error('Coinbase Task API Error', { metadata: { error } });
    res.status(500).json({ status: 'error', error: 'Failed to process task' });
  }
});

export default router;
export { resourceServer };
