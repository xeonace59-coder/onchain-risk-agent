import express from 'express';
import dotenv from 'dotenv';
import { TaskInputSchema } from '../types/schema';
import { intelligenceService } from '../services/intelligence.service';
import { claworkService } from '../services/external/clawork.service';
import { validateRequest, errorHandler } from '../middleware/error.middleware';
import logger from '../utils/logger';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Root and Health Check
app.get('/', (req, res) => {
  res.json({ name: 'Onchain Intel Agent', version: '1.0.0', status: 'live' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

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
  app.listen(port, () => {
    logger.info(`Onchain Intel Agent listening at http://localhost:${port}`);

    // Start Clawork polling if configured
    if (process.env.CLAWORK_POLLING === 'true') {
      logger.info('Clawork polling enabled');
      setInterval(() => claworkService.pollForJobs(), 60000); // Poll every minute
    }
  });
}

export default app;
