/**
 * METADATA GENERATION
 * ===================
 * Generates Next.js Metadata objects for any route in the registry.
 *
 * CANONICAL URLS: Always use PRODUCTION_CANONICAL_HOST from src/config/site.ts.
 * Do NOT derive canonical host from NEXT_PUBLIC_SITE_URL env var — that can
 * be overridden to a staging/preview URL, leaking wrong canonicals.
 *
 * INDEXING GATE: Uses canIndexStaticBuild() from src/lib/indexing.ts.
 * All three conditions must be met for any page to emit index, follow.
 */

import type { Metadata } from 'next';
import type { RouteRecord } from '../routes/route-schema';
import { getRoute } from '../routes/route-registry';
import { loadContentRecord } from '@/content';
import { PRODUCTION_CANONICAL_HOST } from '@/config/site';
import { canIndexStaticBuild } from '@/lib/indexing';
import { isIndexableByTier } from '@/config/indexation';

/**
 * Build the canonical URL for a route.
 * Always uses the hard-coded production host — never env var.
 */
function getCanonicalUrl(path: string): string {
  return `${PRODUCTION_CANONICAL_HOST}${path === '/' ? '' : path}`;
}

/**
 * Generate robots directives for a route.
 * Non-production or un-gated: strictly noindex, nofollow.
 * Production gated: follows route.indexable configuration.
 */
function getRobots(route: RouteRecord): Metadata['robots'] {
  if (!canIndexStaticBuild()) {
    return {
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    };
  }

  return {
    index: route.indexable,
    follow: route.indexable,
    googleBot: {
      index: route.indexable,
      follow: route.indexable,
    },
  };
}

/**
 * Generate base metadata for any route in the registry.
 * Automatically looks up ContentRecord for unique title and metaDescription.
 */
/**
 * The card every share of this site renders: TAFM on Deep Navy, over the
 * strapline. Declared once here rather than per page, because a page that
 * forgets it falls back to whatever the platform scrapes, which before the
 * rebrand meant no image at all.
 */
const OG_IMAGE = {
  url: '/logos/tafm-og-default.png',
  width: 1200,
  height: 630,
  alt: 'TAFM — Total Assured Facilities Management',
} as const;

export function generateRouteMetadata(
  path: string,
  overrides?: {
    title?: string;
    description?: string;
    openGraphTitle?: string;
    openGraphDescription?: string;
  }
): Metadata {
  const route = getRoute(path);
  // loadContentRecord, not the raw registry — bespoke Tier 1 city records
  // supersede the generated ones and must drive metadata too.
  const content = loadContentRecord(path);

  // Fallback for unknown routes (404)
  if (!route) {
    return {
      title: 'Page Not Found | TAFM',
      description: 'The requested page could not be found.',
      robots: { index: false, follow: false },
    };
  }

  const canonicalTarget = route.canonical && route.canonical !== 'self' ? route.canonical : path;
  const canonicalUrl = getCanonicalUrl(canonicalTarget);
  const robots = getRobots(route);

  const title = overrides?.title ?? content?.title ?? `Page: ${path} | TAFM`;
  const description =
    overrides?.description ??
    content?.metaDescription ??
    `TAFM provides facilities management, mechanical and electrical engineering, and property maintenance services for ${path}.`;

  return {
    // `absolute` bypasses the root layout's '%s | TAFM' template.
    // Content titles already carry the brand, and letting the template also
    // apply produced a doubled '| TAFM | TAFM' suffix sitewide.
    title: { absolute: title },
    description,
    robots,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: overrides?.openGraphTitle ?? content?.title ?? title,
      description: overrides?.openGraphDescription ?? content?.metaDescription ?? description,
      url: canonicalUrl,
      siteName: 'TAFM',
      type: 'website',
      locale: 'en_GB',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      images: [OG_IMAGE.url],
      title: overrides?.openGraphTitle ?? content?.title ?? title,
      description: overrides?.openGraphDescription ?? content?.metaDescription ?? description,
    },
  };
}

/**
 * Site-wide default metadata (used by root layout).
 */
export const defaultMetadata: Metadata = {
  metadataBase: new URL(PRODUCTION_CANONICAL_HOST),
  title: {
    default: 'TAFM | Total Facilities Management',
    template: '%s | TAFM',
  },
  description:
    'TAFM provides integrated Hard FM, Soft FM, cleaning, PPM, and specialist facilities management services across the UK.',
  robots: canIndexStaticBuild()
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    siteName: 'TAFM',
    type: 'website',
    locale: 'en_GB',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    images: [OG_IMAGE.url],
  },
};
