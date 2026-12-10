/**
 * EXTERNAL MEDIA CDN RESOLUTION
 * =============================
 * Video files are large (tens of MB each). Serving them from `public/` means
 * every play streams through the hosting platform's own bandwidth allowance,
 * which is the quickest way to exhaust it — on Vercel's Hobby plan, exceeding
 * the included Fast Data Transfer pauses the project for 30 days rather than
 * billing for the overage.
 *
 * This module lets the heavy media move to object storage / a video CDN
 * (Cloudflare R2, Bunny, Mux, S3+CloudFront, …) without touching components.
 *
 * USAGE
 * -----
 * Set NEXT_PUBLIC_MEDIA_CDN_URL to the public base URL of the bucket that
 * mirrors this project's `public/` layout, e.g.
 *
 *   NEXT_PUBLIC_MEDIA_CDN_URL=https://media.entirefm.com
 *
 * `mediaUrl('/video/drone/hero.mp4')` then resolves to
 * `https://media.entirefm.com/video/drone/hero.mp4`.
 *
 * Leave the variable UNSET and every path resolves to the local `public/`
 * path exactly as before, so development and any deployment that has not
 * migrated its media keep working unchanged.
 *
 * NOTE: the variable is NEXT_PUBLIC_ because these paths are consumed by
 * client components; it holds no secret, only a public base URL.
 */

/** Public base URL for externally hosted media. Empty string means "serve locally". */
const MEDIA_CDN_BASE = (process.env.NEXT_PUBLIC_MEDIA_CDN_URL || '').trim().replace(/\/+$/, '');

/**
 * Resolves a `public/`-relative asset path to its externally hosted URL when a
 * media CDN is configured, and returns the path untouched when it is not.
 *
 * Absolute URLs and protocol-relative URLs are returned as-is, so a path that
 * is already remote is never rewritten.
 */
export function mediaUrl(path: string): string {
  if (!path) return path;

  // Already absolute (http://, https://, //cdn...) or a data/blob URI — leave alone.
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(path) || /^(?:data|blob):/i.test(path)) {
    return path;
  }

  if (!MEDIA_CDN_BASE) return path;

  return `${MEDIA_CDN_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

/** True when media is being served from an external CDN rather than `public/`. */
export function isMediaCdnConfigured(): boolean {
  return MEDIA_CDN_BASE.length > 0;
}
