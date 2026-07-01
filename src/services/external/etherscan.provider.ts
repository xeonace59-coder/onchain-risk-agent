import axios from 'axios';
import logger from '../../utils/logger';

export class EtherscanProvider {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.ETHERSCAN_API_KEY || '';
    this.baseUrl = 'https://api.etherscan.io/api';
  }

  async getContractSource(address: string) {
    if (!this.apiKey) {
      logger.warn('Etherscan API key missing, returning null for source');
      return null;
    }

    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          module: 'contract',
          action: 'getsourcecode',
          address: address,
          apikey: this.apiKey
        }
      });

      if (response.data.status === '1') {
        return response.data.result[0];
      }
      return null;
    } catch (error: any) {
      logger.error('Etherscan API Error (getSource)', { metadata: { error: error.message } });
      return null;
    }
  }

  async getABI(address: string) {
    if (!this.apiKey) return null;
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          module: 'contract',
          action: 'getabi',
          address: address,
          apikey: this.apiKey
        }
      });
      if (response.data.status === '1') {
        return JSON.parse(response.data.result);
      }
      return null;
    } catch (error: any) {
      logger.error('Etherscan API Error (getABI)', { metadata: { error: error.message } });
      return null;
    }
  }
}

export const etherscanProvider = new EtherscanProvider();
