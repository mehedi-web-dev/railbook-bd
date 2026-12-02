import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  CLIENT_URL: z
    .string()
    .trim()
    .min(1, 'CLIENT_URL is required')
    .refine((val) => val !== '*', 'CLIENT_URL cannot be a wildcard (*)')
    .default('http://localhost:3000'),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (val) =>
        val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  LOG_LEVEL: z
    .enum(['combined', 'common', 'dev', 'short', 'tiny'])
    .default('dev'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment configuration:');
  for (const issue of parsedEnv.error.issues) {
    const field = issue.path.join('.') || 'env';
    console.error(`   - ${field}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(parsedEnv.data);
export type Env = typeof env;
