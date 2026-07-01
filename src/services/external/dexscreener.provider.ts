import axios from 'axios';
import logger from '../../utils/logger';

export class DexScreenerProvider {
  private baseUrl: string;

  constructor() {
    this.baseUrl = 'https://api.dexscreener.com/latest/dex';
  }

  async getPairs(address: string, chain: string = 'ethereum') {
    try {
      const response = await axios.get(`${this.baseUrl}/tokens/${address}`);
      if (response.data && response.data.pairs) {
        // Filter by chain if specified
        return response.data.pairs.filter((p: any) =>
          p.chainId.toLowerCase() === this.mapChain(chain).toLowerCase()
        );
      }
      return [];
    } catch (error: any) {
      logger.error('DexScreener API Error', { metadata: { error: error.message, address } });
      return [];
    }
  }

  private mapChain(chain: string): string {
    const mapping: Record<string, string> = {
        'eth': 'ethereum',
        'bsc': 'bsc',
        'polygon': 'polygon',
        'solana': 'solana',
        'base': 'base'
    };
    return mapping[chain.toLowerCase()] || chain;
  }
}

export const dexScreenerProvider = new DexScreenerProvider();
