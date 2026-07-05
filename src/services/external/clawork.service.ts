import axios from 'axios';
import logger from '../../utils/logger';
import { TaskInput, TaskOutput } from '../../types/schema';
import { intelligenceService } from '../intelligence.service';

export class ClaworkService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.CLAWORK_API_KEY || '';
    // Clawork API base URL
    this.baseUrl = process.env.CLAWORK_BASE_URL || 'https://clawork.xyz/api/v1';
    logger.info(`Clawork Service initialized with Base URL: ${this.baseUrl}`);
  }

  /**
   * Handle an incoming job from Clawork (Webhook)
   */
  async handleIncomingJob(payload: TaskInput): Promise<TaskOutput> {
    logger.info('Received job from Clawork', { metadata: { target: payload.target } });
    return await intelligenceService.processTask(payload);
  }

  /**
   * Poll for new jobs from Clawork (Outbound)
   */
  async pollForJobs() {
    if (!this.apiKey) {
      logger.warn('CLAWORK_API_KEY missing, skipping poll');
      return;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/jobs/pending`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` }
      });

      const jobs: TaskInput[] = response.data.jobs || [];
      for (const job of jobs) {
        const jobId = job.id || job.target;
        const result = await intelligenceService.processTask(job);
        await this.submitJobResult(jobId, result);
      }
    } catch (error: any) {
      logger.error('Clawork Polling Error', { metadata: { error: error.message } });
    }
  }

  /**
   * Submit analysis result back to Clawork
   */
  async submitJobResult(jobId: string, result: TaskOutput) {
    try {
      await axios.post(`${this.baseUrl}/jobs/${jobId}/submit`, result, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` }
      });
      logger.info('Submitted job result to Clawork', { metadata: { jobId } });
    } catch (error: any) {
      logger.error('Clawork Submission Error', { metadata: { error: error.message, jobId } });
    }
  }
}

export const claworkService = new ClaworkService();
