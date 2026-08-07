import express from 'express';
import dotenv from 'dotenv';
import { TaskInputSchema } from '../types/schema';
import { intelligenceService } from '../services/intelligence.service';
import { claworkService } from '../services/external/clawork.service';
import { validateRequest, errorHandler } from '../middleware/error.middleware';
import logger from '../utils/logger';

dotenv.config();

const app = reportAppAndServerSetup();
const port = process.env.PORT || 3000;

app.use(express.json());

// Root and Health Check
app.get('/', (req, res) => {
  res.json({ name: 'Onchain Intel Agent', version: '1.0.0', status: 'live' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

function reportAppAndServerSetup() {
  return express();
}

// OKX A2MCP x402 Payment Integration
const okxApiKey = process.env.OKX_API_KEY;
const okxSecretKey = process.env.OKX_SECRET_KEY;
const okxPassphrase = process.env.OKX_PASSPHRASE;
const payTo = process.env.PAY_TO || '0x6d05cb3a50279600bf5dccbcf9c8342c57b9c325';

let resourceServer: any = null;

if (okxApiKey && okxSecretKey && okxPassphrase) {
  try {
    const { OKXFacilitatorClient } = require('@okxweb3/x402-core');
    const {
      x402ResourceServer,
      x402HTTPResourceServer,
      paymentMiddlewareFromHTTPServer,
    } = require('@okxweb3/x402-express');
    const { ExactEvmScheme } = require('@okxweb3/x402-evm/exact/server');

    const facilitatorClient = new OKXFacilitatorClient({
      apiKey: okxApiKey,
      secretKey: okxSecretKey,
      passphrase: okxPassphrase,
      syncSettle: true,
    });

    if (okxApiKey === 'mock') {
      logger.info('Using mock OKX Facilitator Client for local testing');
      facilitatorClient.getSupported = async () => {
        return {
          kinds: [
            {
              x402Version: 2,
              scheme: 'exact',
              network: 'eip155:196',
            }
          ],
          extensions: [],
          signers: {}
        };
      };
    }

    resourceServer = new x402ResourceServer(facilitatorClient)
      .register('eip155:196', new ExactEvmScheme());

    const httpServer = new x402HTTPResourceServer(resourceServer, {
      'POST /task': {
        accepts: {
          scheme: 'exact',
          network: 'eip155:196',
          payTo: payTo,
          price: '$0.005', // 0.005 USDT fee
          maxTimeoutSeconds: 300,
        },
        description: 'Real-time on-chain risk analysis',
        mimeType: 'application/json',
      },
    });

    app.use(paymentMiddlewareFromHTTPServer(httpServer));
    logger.info('OKX A2MCP x402 payment protection loaded successfully on POST /task');
  } catch (err) {
    logger.error('Failed to load OKX A2MCP x402 middleware', { metadata: { error: err } });
  }
} else {
  logger.warn('OKX API credentials missing. Running POST /task without x402 payment protection.');
}

// Coinbase Agent.market / MCP-Hive x402 Route Integration
app.post('/task-x402', (req, res, next) => {
  logger.info(`[TRACE] REQUEST RECEIVED on /task-x402 at ${new Date().toISOString()}`, {
    metadata: {
      headers: req.headers,
      url: req.url,
      method: req.method
    }
  });
  next();
});

import x402Router from './x402-route';
app.use(x402Router);

// Task Endpoint
app.post('/task', validateRequest(TaskInputSchema), async (req, res) => {
  try {
    const result = await intelligenceService.processTask(req.body);

    if (result.status === 'refused') {
      return res.status(403).json(result);
    }

    res.json(result);
  } catch (error) {
    logger.error('API Error', { metadata: { error } });
    res.status(500).json({ status: 'error', error: 'Failed to process task' });
  }
});

// Clawork Webhook Endpoint
app.post('/clawork/webhook', validateRequest(TaskInputSchema), async (req, res) => {
  try {
    const result = await claworkService.handleIncomingJob(req.body);
    res.json(result);
  } catch (error) {
    logger.error('Clawork Webhook Error', { metadata: { error } });
    res.status(500).json({ status: 'error', error: 'Failed to process Clawork webhook' });
  }
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, async () => {
    logger.info(`Onchain Intel Agent listening at http://localhost:${port}`);
    if (resourceServer) {
      try {
        await resourceServer.initialize();
        logger.info('OKX A2MCP x402 resource server initialized successfully');
      } catch (err) {
        logger.error('Failed to initialize OKX A2MCP x402 resource server', { metadata: { error: err } });
      }
    }
  });
}

export default app;
