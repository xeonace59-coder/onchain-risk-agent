import { checkRefusal } from '../../src/utils/refusal';

describe('Refusal Logic', () => {
  it('should refuse requests with malicious keywords', () => {
    const result = checkRefusal('0x123', 'I want to steal funds', 'steal');
    expect(result.refused).toBe(true);
    expect(result.reason).toContain('steal');
  });

  it('should refuse requests with private keys', () => {
    const privateKey = 'a'.repeat(64);
    const result = checkRefusal(privateKey);
    expect(result.refused).toBe(true);
    expect(result.reason).toContain('private key');
  });

  it('should refuse requests with deceptive financial guarantees', () => {
    const result = checkRefusal('0x123', 'This is 100% safe and guaranteed return');
    expect(result.refused).toBe(true);
    expect(result.reason).toContain('guaranteed return');
  });

  it('should allow benign requests', () => {
    const result = checkRefusal('0x71C7656EC7ab88b098defB751B7401B5f6d8976F', 'Perform a standard risk scan');
    expect(result.refused).toBe(false);
  });
});
