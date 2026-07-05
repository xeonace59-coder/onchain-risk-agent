import axios from 'axios';
import logger from '../../utils/logger';

export class MoralisProvider {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    // Support both MORALIS_API_KEY and COINGECKO_API_KEY as fallback
    this.apiKey = process.env.MORALIS_API_KEY || process.env.COINGECKO_API_KEY || '';
    this.baseUrl = 'https://deep-index.moralis.io/api/v2.2';
  }

  async getTokenMetadata(address: string, chain: string = 'eth') {
    if (!this.apiKey) {
      logger.warn('MORALIS_API_KEY missing');
      return null;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/erc20/metadata`, {
        params: {
          chain: this.mapChain(chain),
          addresses: [address]
        },
        headers: {
          'X-API-Key': this.apiKey,
          'accept': 'application/json'
        }
      });

      return response.data?.[0] || null;
    } catch (error: any) {
      logger.error('Moralis API Error (Metadata)', { metadata: { error: error.message, address } });
      return null;
    }
  }

  async getTokenPrice(address: string, chain: string = 'eth') {
    if (!this.apiKey) return null;

    try {
      const response = await axios.get(`${this.baseUrl}/erc20/${address}/price`, {
        params: {
          chain: this.mapChain(chain)
        },
        headers: {
          'X-API-Key': this.apiKey,
          'accept': 'application/json'
        }
      });

      return response.data;
    } catch (error: any) {
      logger.error('Moralis API Error (Price)', { metadata: { error: error.message, address } });
      return null;
    }
  }

  private mapChain(chain: string): string {
    const mapping: Record<string, string> = {
      'ethereum': 'eth',
      'eth': 'eth',
      'bsc': 'bsc',
      'polygon': 'polygon',
      'base': 'base',
      'arbitrum': 'arbitrum',
      'solana': 'solana' // Note: Solana might need different endpoints in Moralis
    };
    return mapping[chain.toLowerCase()] || 'eth';
  }
}

export const moralisProvider = new MoralisProvider();
