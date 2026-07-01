import { TaskInputSchema } from '../../src/types/schema';

describe('Schema Validation', () => {
  it('should validate a valid risk_scan input', () => {
    const input = {
      task_type: 'risk_scan',
      target: '0x1234567890123456789012345678901234567890',
      chain: 'ethereum',
      depth: 'standard'
    };
    expect(() => TaskInputSchema.parse(input)).not.toThrow();
  });

  it('should fail validation if target is missing', () => {
    const input = {
      task_type: 'risk_scan',
      chain: 'ethereum'
    };
    expect(() => TaskInputSchema.parse(input)).toThrow();
  });

  it('should fail validation if task_type is invalid', () => {
    const input = {
      task_type: 'invalid_task',
      target: '0x1234'
    };
    expect(() => TaskInputSchema.parse(input)).toThrow();
  });
});
