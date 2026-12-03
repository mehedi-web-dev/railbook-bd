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
  BETTER_AUTH_SECRET: z
    .string()
    .trim()
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters long'),
  BETTER_AUTH_URL: z
    .string()
    .trim()
    .url('BETTER_AUTH_URL must be a valid URL')
    .default('http://localhost:5000'),
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().trim().optional(),
  SMTP_PASSWORD: z.string().trim().optional(),
  SMTP_FROM_NAME: z.string().trim().default('RailBook BD'),
  SMTP_FROM_EMAIL: z.string().trim().optional(),
  EMAIL_FROM: z.string().trim().default('noreply@railbook-bd.local'),
  SSLCOMMERZ_MODE: z.enum(['sandbox', 'production']).default('sandbox'),
  SSLCOMMERZ_STORE_ID: z.string().trim().optional(),
  SSLCOMMERZ_STORE_PASSWORD: z.string().trim().optional(),
  SSLCOMMERZ_SANDBOX_URL: z
    .string()
    .trim()
    .url()
    .default('https://sandbox.sslcommerz.com'),
  SSLCOMMERZ_PRODUCTION_URL: z
    .string()
    .trim()
    .url()
    .default('https://securepay.sslcommerz.com'),
  SSLCOMMERZ_SUCCESS_URL: z
    .string()
    .trim()
    .url()
    .default('http://localhost:5000/api/v1/payments/sslcommerz/success'),
  SSLCOMMERZ_FAIL_URL: z
    .string()
    .trim()
    .url()
    .default('http://localhost:5000/api/v1/payments/sslcommerz/fail'),
  SSLCOMMERZ_CANCEL_URL: z
    .string()
    .trim()
    .url()
    .default('http://localhost:5000/api/v1/payments/sslcommerz/cancel'),
  SSLCOMMERZ_IPN_URL: z
    .string()
    .trim()
    .url()
    .default('http://localhost:5000/api/v1/payments/sslcommerz/ipn'),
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
