export interface RefusalResult {
  refused: boolean;
  reason?: string;
}

const MALICIOUS_KEYWORDS = [
  'phish',
  'steal',
  'theft',
  'laundering',
  'exploit',
  'drain',
  'hack',
  'scam',
  'rugpull',
  'private key',
  'seed phrase',
  'mnemonic',
  'bypass security',
  'unauthorized access'
];

const FINANCIAL_GUARANTEE_KEYWORDS = [
  'guaranteed return',
  'no risk',
  '100% safe',
  'get rich quick',
  'moon soon'
];

export function checkRefusal(target: string, notes?: string | null, userGoal?: string | null): RefusalResult {
  const contentToScan = `${target} ${notes || ''} ${userGoal || ''}`.toLowerCase();

  for (const keyword of MALICIOUS_KEYWORDS) {
    if (contentToScan.includes(keyword)) {
      return {
        refused: true,
        reason: `Request involves potentially malicious activity or sensitive data handling: ${keyword}`
      };
    }
  }

  for (const keyword of FINANCIAL_GUARANTEE_KEYWORDS) {
    if (contentToScan.includes(keyword)) {
      return {
        refused: true,
        reason: `Request involves deceptive financial guarantees: ${keyword}`
      };
    }
  }

  // Refuse if target looks like a private key (basic hex length check for 64 chars)
  const hex64Regex = /\b[0-9a-fA-F]{64}\b/;
  if (hex64Regex.test(contentToScan)) {
    return {
      refused: true,
      reason: "Request appears to contain a private key or sensitive hex string."
    };
  }

  return { refused: false };
}
