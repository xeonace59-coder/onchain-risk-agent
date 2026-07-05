import logger from '../../utils/logger';
import { TaskInput, TaskOutput } from '../../types/schema';
import { intelligenceService } from '../intelligence.service';

export class ClaworkService {
  /**
   * Handle an incoming job from Clawork (Webhook)
   */
  async handleIncomingJob(payload: TaskInput): Promise<TaskOutput> {
    logger.info('Received job from Clawork', { metadata: { target: payload.target } });
    return await intelligenceService.processTask(payload);
  }
}

export const claworkService = new ClaworkService();
