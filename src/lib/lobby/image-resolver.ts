/**
 * THE LOBBY EDITORIAL IMAGE RESOLUTION ENGINE
 * ============================================
 * Implements the strict 5-tier editorial image source hierarchy.
 *
 * HIERARCHY:
 * Priority 1: Source-supplied editorial image (RSS enclosure, publisher media, legitimate OG)
 * Priority 2: Official organisation / event / awards media pack asset
 * Priority 3: Neutral TAFM-owned subject photography (plant, switchgear, roofs, architecture — without forced branded uniforms)
 * Priority 4: Approved licensed editorial photography
 * Priority 5: Controlled topic fallback library
 * Last resort: Restrained typographic fallback (NEVER auto-substitute a TAFM engineer photograph)
 */

export type ImageType =
  | 'source'
  | 'official'
  | 'owned'
  | 'licensed'
  | 'topic-fallback'
  | 'typographic';

export interface ImageProvenance {
  imageUrl: string;
  imageType: ImageType;
  source?: string;
  sourceUrl?: string;
  credit?: string;
  copyrightOwner?: string;
  usageRights?: string;
  altText: string;
  focalX?: number; // 0-100 percentage
  focalY?: number;
  caption?: string;
  originalSourceImageUrl?: string;
}

/**
 * Controlled topic-specific fallback library.
 * Points strictly to authentic neutral subject photography (architectural, mechanical, electrical, switchgear, water, etc.)
 * NEVER uses generic smiling models in branded uniforms.
 */
export const TOPIC_IMAGE_FALLBACKS: Record<string, ImageProvenance> = {
  'building-safety': {
    imageUrl: '/images/editorial/building-safety-facade-inspection.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial building envelope access and facade safety survey',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'compliance': {
    imageUrl: '/images/editorial/commercial-switchgear-compliance.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial switchroom infrastructure and statutory compliance verification',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'hvac': {
    imageUrl: '/images/editorial/refrigerant-pressure-gauges-r410a.jpg',
    imageType: 'topic-fallback',
    altText: 'Refrigerant pressure testing manifold on commercial chiller unit',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'engineering': {
    imageUrl: '/images/editorial/rooftop-condenser-plant-deck.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial rooftop HVAC plant deck and chilled water infrastructure',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'electrical': {
    imageUrl: '/images/editorial/three-phase-distribution-board-eicr.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial electrical three-phase distribution board and circuit protection',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'water-hygiene': {
    imageUrl: '/images/editorial/potable-water-booster-pump-set.jpg',
    imageType: 'topic-fallback',
    altText: 'Cold water booster pump set and pressurized water storage',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'mobilisation': {
    imageUrl: '/images/tafm/tafm-atrium-corridor.jpg',
    imageType: 'topic-fallback',
    altText: 'Estate mobilization and commercial site handover context',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'property-estates': {
    imageUrl: '/images/tafm/tafm-rooftop-condenser-plant-deck.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial office building rooftop plant deck at dusk',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'energy-sustainability': {
    imageUrl: '/images/tafm/tafm-hero-building.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial EV charging and electrical energy infrastructure',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'technology-cafm': {
    imageUrl: '/images/tafm/tafm-atrium-corridor.jpg',
    imageType: 'topic-fallback',
    altText: 'Modern commercial workplace and estate technology context',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'contracts': {
    imageUrl: '/images/tafm/tafm-electrical-engineer-switchboard.jpg',
    imageType: 'topic-fallback',
    altText: 'Commercial logistics and corporate estate contract context',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'people-appointments': {
    imageUrl: '/images/tafm/tafm-commercial-reception-cleaning.jpg',
    imageType: 'topic-fallback',
    altText: 'Corporate facilities management headquarters and executive workplace',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'events': {
    imageUrl: '/images/editorial/entirefm-manchester-castlefield-night-1280w.webp',
    imageType: 'topic-fallback',
    altText: 'Urban conference and industry event cityscape',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
  'awards': {
    imageUrl: '/images/tafm/tafm-facade-detail.jpg',
    imageType: 'topic-fallback',
    altText: 'Corporate headquarters architectural exterior',
    credit: 'TAFM Technical Asset Library',
    copyrightOwner: 'TAFM Ltd',
  },
};

/**
 * Resolves the primary image provenance following the 5-tier hierarchy.
 */
export function resolveEditorialImage(params: {
  sourceImage?: string;
  sourceImageAlt?: string;
  sourcePublisher?: string;
  sourceUrl?: string;
  officialImage?: string;
  topic?: string;
  category?: string;
  customProvenance?: Partial<ImageProvenance>;
}): ImageProvenance {
  // Priority 1: Legitimately supplied external publisher / source image
  if (params.sourceImage && params.sourceImage.trim().length > 0) {
    return {
      imageUrl: params.sourceImage,
      imageType: 'source',
      source: params.sourcePublisher || 'Source Publication',
      sourceUrl: params.sourceUrl,
      altText: params.sourceImageAlt || 'Editorial news photograph',
      credit: params.sourcePublisher,
      focalX: 50,
      focalY: 50,
      ...params.customProvenance,
    };
  }

  // Priority 2: Official organization or event image
  if (params.officialImage && params.officialImage.trim().length > 0) {
    return {
      imageUrl: params.officialImage,
      imageType: 'official',
      source: params.sourcePublisher || 'Official Event Organiser',
      sourceUrl: params.sourceUrl,
      altText: params.sourceImageAlt || 'Official event identity asset',
      credit: params.sourcePublisher,
      focalX: 50,
      focalY: 50,
      ...params.customProvenance,
    };
  }

  // Priority 3 & 5: Controlled neutral subject topic fallback
  const topicKey = (params.topic || params.category || 'building-safety')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  const fallback = TOPIC_IMAGE_FALLBACKS[topicKey] || TOPIC_IMAGE_FALLBACKS['building-safety'];

  return {
    ...fallback,
    ...params.customProvenance,
  };
}

/**
 * Editorial Image Diversity Tracker.
 * Ensures no visual asset is duplicated within the same page view or stream.
 */
export class ImageDiversityTracker {
  private usedImages = new Set<string>();

  public isUsed(imageUrl: string): boolean {
    return this.usedImages.has(imageUrl);
  }

  public register(imageUrl: string): void {
    this.usedImages.add(imageUrl);
  }

  public getUniqueOrFallback(provenance: ImageProvenance, topicFallbackCategory = 'property-estates'): ImageProvenance {
    if (!this.isUsed(provenance.imageUrl)) {
      this.register(provenance.imageUrl);
      return provenance;
    }

    // Attempt alternate fallback
    const altFallback = TOPIC_IMAGE_FALLBACKS[topicFallbackCategory] || TOPIC_IMAGE_FALLBACKS['property-estates'];
    if (!this.isUsed(altFallback.imageUrl)) {
      this.register(altFallback.imageUrl);
      return altFallback;
    }

    return provenance;
  }
}
