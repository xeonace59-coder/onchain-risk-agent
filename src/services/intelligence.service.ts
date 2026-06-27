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
      // Defaulting to inconclusive risk to stay conservative.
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
        confidence: 'low',
        flags_count: 0,
        key_observations: [],
        recommended_actions: [],
        recommended_next_checks: []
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
        confidence: 'low',
        flags_count: 0,
        key_observations: [],
        recommended_actions: [],
        recommended_next_checks: []
      },
      limitations: ['An error occurred during processing'],
      raw_references: {},
      error: message
    };
  }

  private async mockAnalysis(input: TaskInput): Promise<TaskOutput> {
    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 100));

    return {
      status: 'success',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: input.chain || 'ethereum',
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: ['mock_provider']
      },
      findings: [
        {
          category: 'Analysis',
          finding: 'Provider connection established',
          severity: 'info',
          confidence: 'high',
          evidence: ['Mock connection active'],
          detail: `Initial connection to analysis provider for ${input.target} was successful.`
        }
      ],
      metrics: {
        provider_calls: 1
      },
      summary: {
        risk_level: 'inconclusive',
        confidence: 'inconclusive',
        flags_count: 0,
        key_observations: ['Analysis is inconclusive without real data source integration.'],
        recommended_actions: ['Integrate real data providers for full risk assessment.'],
        recommended_next_checks: ['Verify contract source code', 'Check liquidity lock status']
      },
      limitations: ['This is a mock response; no real on-chain data was scanned.'],
      raw_references: {}
    };
  }
}

export const intelligenceService = new IntelligenceService();
