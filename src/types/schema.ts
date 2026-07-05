import { z } from 'zod';

export const TaskTypeSchema = z.enum([
  'risk_scan',
  'contract_review',
  'token_profile',
  'wallet_exposure_check',
  'liquidity_check',
  'holder_distribution_check',
  'monitoring_snapshot',
  'entity_normalization'
]);

export const TaskInputSchema = z.object({
  id: z.string().optional(),
  task_type: TaskTypeSchema,
  target: z.string().min(1, "Target is required"),
  chain: z.string().nullable().optional(),
  timeframe: z.string().nullable().optional(),
  depth: z.enum(['quick', 'standard', 'deep']).default('standard'),
  output_mode: z.enum(['json', 'markdown', 'both']).default('json'),
  compare_targets: z.array(z.string()).default([]),
  user_goal: z.string().nullable().optional(),
  constraints: z.record(z.any()).default({}),
  notes: z.string().nullable().optional(),
});

export type TaskInput = z.infer<typeof TaskInputSchema>;

export const SeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info']);
export const ConfidenceSchema = z.enum(['high', 'medium', 'low', 'inconclusive']);
export const RiskLevelSchema = z.enum(['critical', 'high', 'medium', 'low', 'inconclusive']);

export const FindingSchema = z.object({
  category: z.string(),
  finding: z.string(),
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
  evidence: z.array(z.string()),
  detail: z.string()
});

export const TaskStatusSchema = z.enum(['success', 'partial', 'error', 'refused', 'needs_disambiguation']);

export const TaskOutputSchema = z.object({
  status: TaskStatusSchema,
  meta: z.object({
    task_type: TaskTypeSchema,
    target: z.string(),
    chain: z.string().nullable(),
    depth: z.enum(['quick', 'standard', 'deep']),
    generated_at: z.string(), // ISO8601
    data_sources: z.array(z.string())
  }),
  findings: z.array(FindingSchema),
  metrics: z.record(z.any()),
  summary: z.object({
    risk_level: RiskLevelSchema,
    confidence: ConfidenceSchema,
    flags_count: z.number(),
    key_observations: z.array(z.string()),
    recommended_actions: z.array(z.string()),
    recommended_next_checks: z.array(z.string())
  }),
  limitations: z.array(z.string()),
  raw_references: z.record(z.any()),
  error: z.string().optional()
});

export type TaskOutput = z.infer<typeof TaskOutputSchema>;
