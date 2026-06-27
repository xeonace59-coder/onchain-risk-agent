import express from 'express';
import dotenv from 'dotenv';
import { TaskInputSchema } from '../types/schema';
import { intelligenceService } from '../services/intelligence.service';
import { validateRequest, errorHandler } from '../middleware/error.middleware';
import logger from '../utils/logger';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Health Check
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

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    logger.info(`Onchain Intel Agent listening at http://localhost:${port}`);
  });
}

export default app;
