import { NextResponse } from 'next/server';
import crypto from 'crypto';

/**
 * Validates incoming cron requests.
 *
 * Security properties:
 * - FAILS CLOSED. A missing / empty CRON_SECRET rejects every request rather
 *   than leaving the endpoint publicly callable. Cron routes can send email,
 *   dispatch newsletters and mutate operational data, so an unconfigured
 *   secret must never mean "no auth required".
 * - Bearer header ONLY. The secret is never accepted from the query string,
 *   because URLs are persisted in access logs, referrers and analytics.
 * - Constant-time comparison, so the secret is not recoverable by timing.
 * - Cron execution is disabled on preview deployments unless explicitly
 *   enabled, to protect live data integrity.
 */
export function validateCronRequest(req: Request): {
  authorized: boolean;
  errorResponse?: NextResponse;
} {
  // 1. Preview guard: don't execute cron on preview deployments unless permitted.
  if (process.env.VERCEL_ENV === 'preview' && process.env.ALLOW_CRON_IN_PREVIEW !== 'true') {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        { error: 'Cron execution is disabled on preview deployments to protect live data integrity.' },
        { status: 403 }
      ),
    };
  }

  // 2. Fail closed when the secret is absent or blank.
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret || configuredSecret.trim().length === 0) {
    console.error('[cron-auth] CRON_SECRET is not configured — rejecting request.');
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        { error: 'CRON_SECRET is not configured on this server.' },
        { status: 500 }
      ),
    };
  }

  // 3. Bearer token only — never the query string.
  const authHeader = req.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!bearerToken || !timingSafeEqualStr(bearerToken, configuredSecret)) {
    return {
      authorized: false,
      errorResponse: NextResponse.json(
        { error: '401 Unauthorized: Invalid or missing cron credentials.' },
        { status: 401 }
      ),
    };
  }

  return { authorized: true };
}

/** Length-safe, constant-time string comparison. */
function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  // timingSafeEqual throws on length mismatch, so compare digests of equal length.
  const hashA = crypto.createHash('sha256').update(bufA).digest();
  const hashB = crypto.createHash('sha256').update(bufB).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
