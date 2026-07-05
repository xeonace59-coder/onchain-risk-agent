import { TaskInput, TaskOutput, FindingSchema, ConfidenceSchema, RiskLevelSchema } from '../types/schema';
import { checkRefusal } from '../utils/refusal';
import logger from '../utils/logger';
import { etherscanProvider } from './external/etherscan.provider';
import { moralisProvider } from './external/moralis.provider';
import { dexScreenerProvider } from './external/dexscreener.provider';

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
      let output: TaskOutput;

      switch (input.task_type) {
        case 'risk_scan':
          output = await this.handleRiskScan(input);
          break;
        case 'token_profile':
          output = await this.handleTokenProfile(input);
          break;
        case 'contract_review':
          output = await this.handleContractReview(input);
          break;
        case 'liquidity_check':
          output = await this.handleLiquidityCheck(input);
          break;
        default:
          output = await this.mockAnalysis(input);
      }

      logger.info('Task processed successfully', { metadata: { task_type: input.task_type, target: input.target } });
      return output;
    } catch (error: any) {
      logger.error('Error processing task', { metadata: { error: error.message, stack: error.stack } });
      return this.createErrorResponse(input, error.message);
    }
  }

  private async handleRiskScan(input: TaskInput): Promise<TaskOutput> {
    const findings: any[] = [];
    const chain = input.chain || 'eth';

    const [tokenData, pairs] = await Promise.all([
      moralisProvider.getTokenMetadata(input.target, chain),
      dexScreenerProvider.getPairs(input.target, chain)
    ]);

    let riskLevel: TaskOutput['summary']['risk_level'] = 'inconclusive';
    let confidence: TaskOutput['summary']['confidence'] = 'low';

    if (tokenData) {
      findings.push({
        category: 'Market',
        finding: `Token identified as ${tokenData.name} (${tokenData.symbol})`,
        severity: 'info',
        confidence: 'high',
        evidence: ['Moralis verified metadata'],
        detail: `Token metadata retrieved via Moralis for ${tokenData.name}.`
      });
      confidence = 'medium';
    }

    if (pairs && pairs.length > 0) {
      const topPair = pairs[0];
      const liquidity = topPair.liquidity?.usd || 0;

      findings.push({
        category: 'Liquidity',
        finding: `Top liquidity pool found on ${topPair.dexId}`,
        severity: liquidity > 50000 ? 'low' : 'medium',
        confidence: 'high',
        evidence: [`DexScreener pair: ${topPair.pairAddress}`],
        detail: `Total liquidity in the primary pool is $${liquidity.toLocaleString()}. ${liquidity < 10000 ? 'Very low liquidity increases rugpull risk.' : ''}`
      });

      if (liquidity < 10000) riskLevel = 'high';
      else if (liquidity < 50000) riskLevel = 'medium';
      else riskLevel = 'low';

      confidence = 'high';
    }

    return {
      status: 'success',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: chain,
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: ['Moralis', 'DexScreener']
      },
      findings,
      metrics: {
        liquidity_usd: pairs?.[0]?.liquidity?.usd || 0,
        fdv: pairs?.[0]?.fdv || 0
      },
      summary: {
        risk_level: riskLevel,
        confidence: confidence,
        flags_count: findings.filter(f => ['high', 'critical'].includes(f.severity)).length,
        key_observations: findings.map(f => f.finding),
        recommended_actions: riskLevel === 'high' ? ['Avoid trading', 'Check contract for mint functions'] : ['Monitor liquidity'],
        recommended_next_checks: ['contract_review', 'holder_distribution_check']
      },
      limitations: tokenData ? [] : ['Token metadata not found on Moralis'],
      raw_references: { dexscreener: pairs?.[0] || null, moralis: tokenData }
    };
  }

  private async handleTokenProfile(input: TaskInput): Promise<TaskOutput> {
    const chain = input.chain || 'eth';
    const [tokenData, priceData] = await Promise.all([
        moralisProvider.getTokenMetadata(input.target, chain),
        moralisProvider.getTokenPrice(input.target, chain)
    ]);

    if (!tokenData) {
        return this.createErrorResponse(input, 'Token metadata not found on Moralis');
    }

    return {
      status: 'success',
      meta: {
        task_type: input.task_type,
        target: input.target,
        chain: chain,
        depth: input.depth,
        generated_at: new Date().toISOString(),
        data_sources: ['Moralis']
      },
      findings: [
        {
          category: 'Profile',
          finding: `Metadata for ${tokenData.name}`,
          severity: 'info',
          confidence: 'high',
          evidence: ['Moralis'],
          detail: `Symbol: ${tokenData.symbol}, Decimals: ${tokenData.decimals}, Verified: ${tokenData.verified_contract}`
        }
      ],
      metrics: {
        symbol: tokenData.symbol,
        name: tokenData.name,
        price_usd: priceData?.usdPrice,
        price_native: priceData?.nativePrice?.value
      },
      summary: {
        risk_level: 'low',
        confidence: 'high',
        flags_count: 0,
        key_observations: [`Token is ${tokenData.name}`],
        recommended_actions: [],
        recommended_next_checks: []
      },
      limitations: [],
      raw_references: { moralis_metadata: tokenData, moralis_price: priceData }
    };
  }

  private async handleContractReview(input: TaskInput): Promise<TaskOutput> {
    const source = await etherscanProvider.getContractSource(input.target);
    const findings: any[] = [];

    if (source) {
        findings.push({
            category: 'Source Code',
            finding: source.Proxy === '1' ? 'Proxy contract detected' : 'Standard contract',
            severity: source.Proxy === '1' ? 'medium' : 'info',
            confidence: 'high',
            evidence: ['Etherscan'],
            detail: source.Proxy === '1' ? `Implementation at ${source.Implementation}` : 'Direct implementation'
        });

        if (source.SourceCode) {
             findings.push({
                category: 'Verification',
                finding: 'Contract source code is verified',
                severity: 'info',
                confidence: 'high',
                evidence: ['Etherscan'],
                detail: `Compiler version: ${source.CompilerVersion}`
            });
        }
    }

    return {
        status: 'success',
        meta: {
            task_type: input.task_type,
            target: input.target,
            chain: input.chain || 'ethereum',
            depth: input.depth,
            generated_at: new Date().toISOString(),
            data_sources: ['Etherscan']
        },
        findings,
        metrics: {
            is_proxy: source?.Proxy === '1',
            is_verified: !!source?.SourceCode
        },
        summary: {
            risk_level: source?.Proxy === '1' ? 'medium' : 'low',
            confidence: source ? 'high' : 'low',
            flags_count: findings.filter(f => ['medium', 'high', 'critical'].includes(f.severity)).length,
            key_observations: source ? ['Contract code retrieved'] : ['Could not retrieve contract source'],
            recommended_actions: source?.Proxy === '1' ? ['Check implementation contract'] : [],
            recommended_next_checks: []
        },
        limitations: source ? [] : ['Etherscan API key missing or address not found'],
        raw_references: { etherscan: source }
    };
  }

  private async handleLiquidityCheck(input: TaskInput): Promise<TaskOutput> {
      const chain = input.chain || 'ethereum';
      const pairs = await dexScreenerProvider.getPairs(input.target, chain);

      const findings = pairs.map((p: any) => ({
          category: 'Pool',
          finding: `Liquidity on ${p.dexId} (${p.quoteToken.symbol})`,
          severity: p.liquidity?.usd > 10000 ? 'low' : 'medium',
          confidence: 'high',
          evidence: [p.pairAddress],
          detail: `Liquidity: $${p.liquidity?.usd?.toLocaleString()}. Volume 24h: $${p.volume?.h24?.toLocaleString()}`
      }));

      return {
          status: 'success',
          meta: {
              task_type: input.task_type,
              target: input.target,
              chain: chain,
              depth: input.depth,
              generated_at: new Date().toISOString(),
              data_sources: ['DexScreener']
          },
          findings,
          metrics: {
              total_pairs: pairs.length,
              top_dex: pairs[0]?.dexId
          },
          summary: {
              risk_level: pairs.length > 0 ? (pairs[0].liquidity?.usd > 50000 ? 'low' : 'medium') : 'inconclusive',
              confidence: 'high',
              flags_count: findings.filter((f: any) => f.severity !== 'low' && f.severity !== 'info').length,
              key_observations: [`Found ${pairs.length} pairs`],
              recommended_actions: [],
              recommended_next_checks: []
          },
          limitations: [],
          raw_references: { pairs }
      };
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
