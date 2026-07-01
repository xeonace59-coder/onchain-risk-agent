import axios from 'axios';
import logger from '../../utils/logger';

export class CoinGeckoProvider {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.COINGECKO_API_KEY || '';
    this.baseUrl = 'https://api.coingecko.com/api/v3';
  }

  async getTokenData(address: string, chain: string = 'ethereum') {
    const platform = this.mapChainToPlatform(chain);
    try {
      const response = await axios.get(`${this.baseUrl}/coins/${platform}/contract/${address}`, {
        headers: this.apiKey ? { 'x-cg-demo-api-key': this.apiKey } : {}
      });
      return response.data;
    } catch (error: any) {
      logger.error('CoinGecko API Error', { metadata: { error: error.message, address } });
      return null;
    }
  }

  private mapChainToPlatform(chain: string): string {
    const mapping: Record<string, string> = {
      'ethereum': 'ethereum',
      'eth': 'ethereum',
      'bsc': 'binance-smart-chain',
      'polygon': 'polygon-pos',
      'solana': 'solana',
      'base': 'base'
    };
    return mapping[chain.toLowerCase()] || 'ethereum';
  }
}

export const coinGeckoProvider = new CoinGeckoProvider();
