import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
} else {
  dotenv.config();
}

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
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
  GEMINI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(128).max(4096).default(1024),
}).superRefine((data, ctx) => {
  if (data.NODE_ENV !== 'production') return;

  const isLocalUrl = (val: string) =>
    /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(val);

  if (isLocalUrl(data.CLIENT_URL)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['CLIENT_URL'],
      message: 'CLIENT_URL cannot point to localhost in production',
    });
  }

  if (isLocalUrl(data.BETTER_AUTH_URL)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['BETTER_AUTH_URL'],
      message: 'BETTER_AUTH_URL cannot point to localhost in production',
    });
  }

  if (data.SSLCOMMERZ_MODE === 'production') {
    if (!data.SSLCOMMERZ_STORE_ID) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SSLCOMMERZ_STORE_ID'],
        message: 'SSLCOMMERZ_STORE_ID is required when SSLCOMMERZ_MODE=production',
      });
    }
    if (!data.SSLCOMMERZ_STORE_PASSWORD) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SSLCOMMERZ_STORE_PASSWORD'],
        message:
          'SSLCOMMERZ_STORE_PASSWORD is required when SSLCOMMERZ_MODE=production',
      });
    }
    for (const key of [
      'SSLCOMMERZ_SUCCESS_URL',
      'SSLCOMMERZ_FAIL_URL',
      'SSLCOMMERZ_CANCEL_URL',
      'SSLCOMMERZ_IPN_URL',
    ] as const) {
      if (isLocalUrl(data[key])) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} cannot point to localhost in production payment mode`,
        });
      }
    }
  }
});

export function validateEnv(input: Record<string, string | undefined>) {
  return envSchema.safeParse(input);
}

const parsedEnv = validateEnv(process.env);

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
