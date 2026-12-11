import { z } from '@/config/zod';

const EnvSchema = z.object({
  nodeEnv: z.enum(['development', 'production', 'test']).optional().catch(undefined),
  mockoonUrl: z.url().optional(),
  mainLanguage: z.enum(['uk', 'en']).optional(),
  fallbackLanguage: z.enum(['uk', 'en']).optional(),
  release: z.string().optional(),
  sentryDsn: z.string().optional(),
  sentryEnvironment: z.string().optional(),
  requestTimeoutMs: z.coerce.number().int().positive().optional(),
});

export default EnvSchema;
