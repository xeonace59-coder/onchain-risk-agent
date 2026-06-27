import { TaskInput, TaskOutput } from '../types/schema';
import { checkRefusal } from '../utils/refusal';
import logger from '../utils/logger';

export class IntelligenceService {
  public async processTask(input: TaskInput): Promise<TaskOutput> {
    logger.info('Processing task', { metadata: { task_type: input.task_type, target: input.target } });

    // 1. Refusal Check
    const refusal = checkRefusal(input.target, input.notes, input.user_goal);
    if (refusal.refused) {
      logger.warn('Task refused', { metadata: { reason: refusal.reason, target: input.target } });
      return this.createRefusedResponse(input, refusal.reason || 'Malicious request detected');
    }

    try {
      // 2. Mocking actual on-chain analysis
      // In a real production app, this would call external APIs or RPCs with retries.
      const output = await this.mockAnalysis(input);

      logger.info('Task processed successfully', { metadata: { task_type: input.task_type, target: input.target } });
      return output;
    } catch (error: any) {
      logger.error('Error processing task', { metadata: { error: error.message, stack: error.stack } });
      return this.createErrorResponse(input, error.message);
    }
  }

  private createRefusedResponse(input: TaskInput, reason: string): TaskOutput {
    return {
      status: 'refused',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: input.chain || null,
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: []
      },
      findings: [],
      metrics: {},
      summary: {
        risk_level: 'inconclusive',
        flags_count: 0,
        key_observations: [],
        recommended_actions: []
      },
      limitations: ['Task was refused due to safety policies'],
      raw_references: {},
      error: reason
    };
  }

  private createErrorResponse(input: TaskInput, message: string): TaskOutput {
    return {
      status: 'error',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: input.chain || null,
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: []
      },
      findings: [],
      metrics: {},
      summary: {
        risk_level: 'inconclusive',
        flags_count: 0,
        key_observations: [],
        recommended_actions: []
      },
      limitations: ['An error occurred during processing'],
      raw_references: {},
      error: message
    };
  }

  private async mockAnalysis(input: TaskInput): Promise<TaskOutput> {
    // Simulate some delay
    await new Promise(resolve => setTimeout(resolve, 100));

    const dataSources = ['onchain_rpc', 'block_explorers'];

    return {
      status: 'success',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: input.chain || 'ethereum',
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: dataSources
      },
      findings: [
        {
          category: 'Identity',
          finding: 'Entity identified as standard contract',
          severity: 'info',
          confidence: 'high',
          evidence: ['On-chain code hash matching'],
          detail: `The target ${input.target} was successfully identified.`
        }
      ],
      metrics: {
        interaction_count: 150,
        unique_addresses: 42
      },
      summary: {
        risk_level: 'low',
        flags_count: 0,
        key_observations: ['No suspicious patterns detected in mock analysis.'],
        recommended_actions: ['Proceed with standard caution.']
      },
      limitations: ['This is a mock response for demonstration purposes.'],
      raw_references: {}
    };
  }
}

export const intelligenceService = new IntelligenceService();
