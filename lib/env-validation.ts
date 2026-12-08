// lib/env-validation.ts
import { z } from 'zod';

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url('Invalid database URL'),
  DIRECT_URL: z.string().url('Invalid direct database URL'),

  // Clerk Authentication
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1, 'Clerk publishable key is required'),
  CLERK_SECRET_KEY: z.string().min(1, 'Clerk secret key is required'),
  CLERK_WEBHOOK_SECRET: z.string().min(1, 'Clerk webhook secret is required'),

  // Payments (Stripe)
  STRIPE_API_KEY: z.string().min(1, 'Stripe API key is required').optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'Stripe webhook secret is required').optional(),
  STRIPE_PRICE_MONTHLY: z.string().min(1, 'Stripe Monthly price ID is required').optional(),
  STRIPE_PRICE_PASS_3M: z.string().min(1, 'Stripe 3-Month Pass price ID is required').optional(),
  STRIPE_PRICE_PASS_6M: z.string().min(1, 'Stripe 6-Month Pass price ID is required').optional(),
  STRIPE_REQUIRE_TOS_CONSENT: z.enum(['true', 'false']).optional(),
  STRIPE_PRICE_BASIC: z.string().min(1, 'Stripe Basic price ID is required').optional(),
  STRIPE_PRICE_PRO: z.string().min(1, 'Stripe Pro price ID is required').optional(),
  STRIPE_PRICE_PREMIUM: z.string().min(1, 'Stripe Premium price ID is required').optional(),
  STRIPE_PRICE_CREDITS_BASIC: z.string().min(1).optional(),
  STRIPE_PRICE_CREDITS_STANDARD: z.string().min(1).optional(),
  STRIPE_PRICE_CREDITS_PREMIUM: z.string().min(1).optional(),

  // AI & Email
  OPENAI_API_KEY: z.string().min(1, 'OpenAI API key is required').optional(),
  RESEND_API_KEY: z.string().min(1, 'Resend API key is required').optional(),

  // AWS S3
  AWS_ACCESS_KEY_ID: z.string().min(1, 'AWS access key ID is required').optional(),
  AWS_SECRET_ACCESS_KEY: z.string().min(1, 'AWS secret access key is required').optional(),
  AWS_BUCKET_NAME: z.string().min(1, 'AWS bucket name is required').optional(),
  AWS_REGION: z.string().min(1, 'AWS region is required').optional(),

  // File Upload & Video Processing
  UPLOADTHING_SECRET: z.string().min(1, 'UploadThing secret is required').optional(),
  UPLOADTHING_APP_ID: z.string().min(1, 'UploadThing app ID is required').optional(),
  MUX_TOKEN_ID: z.string().min(1, 'Mux token ID is required').optional(),
  MUX_TOKEN_SECRET: z.string().min(1, 'Mux token secret is required').optional(),

  // Rate Limiting (Upstash Redis)
  UPSTASH_REDIS_REST_URL: z.string().url('Invalid Upstash Redis REST URL').optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1, 'Upstash Redis REST token is required').optional(),

  // App Configuration
  NEXT_PUBLIC_APP_URL: z.string().url('Invalid app URL').optional(),
  NEXT_PUBLIC_TEACHER_ID: z.string().min(1, 'Teacher ID is required').optional(),

  // Node Environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export type Env = z.infer<typeof envSchema>;

let validatedEnv: Env | null = null;

export function validateEnv(): Env {
  if (validatedEnv) {
    return validatedEnv;
  }

  try {
    validatedEnv = envSchema.parse(process.env);
    return validatedEnv;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.issues.map(err => `${err.path.join('.')}: ${err.message}`);
      throw new Error(
        `Environment validation failed:\n${missingVars.join('\n')}`
      );
    }
    throw error;
  }
}

// Validate environment on module load in production
if (process.env.NODE_ENV === 'production') {
  validateEnv();
}

export default validateEnv;
