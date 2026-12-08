// lib/rate-limit.ts
import { NextRequest, NextResponse } from 'next/server';

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string; // Custom error message
  prefix?: string; // Optional namespace prefix for distributed keys
}

interface RequestRecord {
  count: number;
  resetTime: number;
}

interface UpstashPipelineEntry {
  result?: unknown;
  error?: string;
}

const UPSTASH_TIMEOUT_MS = 3000;

// In-memory store for synchronous rate limiting and local/fallback distributed limiting
const requestStore = new Map<string, RequestRecord>();

// Clean up expired entries every 5 minutes without preventing Node process shutdown
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, record] of requestStore.entries()) {
    if (now > record.resetTime) {
      requestStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

if (typeof cleanupInterval.unref === 'function') {
  cleanupInterval.unref();
}

function getClientIp(req: Request | NextRequest): string {
  if ('ip' in req && typeof req.ip === 'string' && req.ip.trim().length > 0) {
    return req.ip.trim();
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }

  return 'unknown';
}

function getPathname(req: Request | NextRequest): string {
  if ('nextUrl' in req && req.nextUrl?.pathname) {
    return req.nextUrl.pathname;
  }

  try {
    return new URL(req.url).pathname;
  } catch {
    return '/';
  }
}

function buildRateLimitResponse(
  config: RateLimitConfig,
  count: number,
  resetTime: number,
  now: number
): NextResponse {
  const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - now) / 1000));

  return new NextResponse(
    JSON.stringify({
      error: config.message || 'Too many requests',
      retryAfter: retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': retryAfterSeconds.toString(),
        'X-RateLimit-Limit': config.maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, config.maxRequests - count).toString(),
        'X-RateLimit-Reset': new Date(resetTime).toISOString(),
      },
    }
  );
}

function checkInMemoryRateLimit(key: string, config: RateLimitConfig): NextResponse | null {
  const now = Date.now();
  const record = requestStore.get(key);

  if (!record || now > record.resetTime) {
    requestStore.set(key, {
      count: 1,
      resetTime: now + config.windowMs,
    });
    return null;
  }

  if (record.count >= config.maxRequests) {
    return buildRateLimitResponse(config, record.count, record.resetTime, now);
  }

  record.count++;
  return null;
}

/**
 * Checks a rate limit key against Upstash Redis REST API when configured,
 * falling back gracefully to the in-memory store if env vars are absent or Redis fails.
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<NextResponse | null> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!upstashUrl || !upstashToken) {
    return checkInMemoryRateLimit(key, config);
  }

  const baseUrl = upstashUrl.replace(/\/+$/, '');
  const redisKey = `rl:${key}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTASH_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, config.windowMs, 'NX'],
        ['PTTL', redisKey],
      ]),
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Upstash REST returned HTTP ${response.status}`);
    }

    const results = (await response.json()) as UpstashPipelineEntry[];
    if (!Array.isArray(results) || results.length < 2) {
      throw new Error('Unexpected Upstash pipeline response format');
    }

    if (results[0]?.error) {
      throw new Error(`Upstash INCR error: ${results[0].error}`);
    }

    const count = Number(results[0]?.result);
    if (!Number.isFinite(count)) {
      throw new Error('Invalid count returned from Upstash INCR');
    }

    const rawTtl = results[2]?.result;
    const ttlMs = typeof rawTtl === 'number' && rawTtl > 0 ? rawTtl : config.windowMs;

    // Safeguard: if the key exists without an expiration (TTL === -1), ensure an expiry is set
    if (rawTtl === -1) {
      fetch(`${baseUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['PEXPIRE', redisKey, config.windowMs]]),
        cache: 'no-store',
      }).catch(() => {});
    }

    if (count > config.maxRequests) {
      const now = Date.now();
      return buildRateLimitResponse(config, count, now + ttlMs, now);
    }

    return null;
  } catch (error) {
    console.warn(
      '[RATE_LIMIT] Upstash Redis unavailable, falling back to in-memory store:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return checkInMemoryRateLimit(key, config);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Synchronous in-memory rate limiter (preserved for backward compatibility with existing callers).
 */
export function createRateLimit(config: RateLimitConfig) {
  return function rateLimit(req: NextRequest): NextResponse | null {
    const ip = getClientIp(req);
    const key = `${ip}:${getPathname(req)}`;
    return checkInMemoryRateLimit(key, config);
  };
}

/**
 * Async distributed rate limiter backed by Upstash Redis REST API with automatic
 * in-memory fallback. Accepts an optional identifier (e.g. Clerk userId) or falls back to IP.
 */
export function createDistributedRateLimit(config: RateLimitConfig) {
  return async function distributedRateLimit(
    req: Request,
    identifier?: string
  ): Promise<NextResponse | null> {
    const subject = identifier?.trim() || getClientIp(req);
    const scope = config.prefix || getPathname(req);
    const key = `${scope}:${subject}`;
    return checkRateLimit(key, config);
  };
}

// Predefined synchronous rate limiters (backward-compatible)
export const authRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // 5 attempts per 15 minutes
  message: 'Too many authentication attempts',
});

export const apiRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
  message: 'API rate limit exceeded',
});

export const uploadRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 uploads per minute
  message: 'Upload rate limit exceeded',
});

export const contactRateLimit = createRateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 3, // 3 contact form submissions per hour
  message: 'Too many contact form submissions',
});

// Predefined distributed rate limiters (Upstash Redis REST + in-memory fallback)
export const aiRateLimit = createDistributedRateLimit({
  prefix: 'ai',
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 20, // 20 AI requests per 10 minutes per userId (or IP)
  message: 'Too many AI requests. Please wait a few minutes before trying again.',
});

export const betaAccessRateLimit = createDistributedRateLimit({
  prefix: 'beta-access',
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10, // 10 invite-code attempts per 15 minutes per IP
  message: 'Too many beta access attempts. Please try again later.',
});
