/**
 * TAFM REGIONAL CONTACT & INBOX MATRIX
 * ========================================
 * Structured contact inboxes and regional telephone routing for geographical
 * landing pages, ensuring direct mailto: and tel: conversion architecture.
 */

export interface RegionalContact {
  city: string;
  slug: string;
  email: string;
  emailHref: string;
  phone: {
    display: string;
    href: string;
  };
  regionName: string;
  coverageLabel: string;
}

const REGIONAL_INBOX_MAP: Record<string, Partial<RegionalContact>> = {
  // --- TIER 1 CITIES ---
  london: {
    city: 'London',
    slug: 'london',
    email: 'london@tafm.co.uk',
    emailHref: 'mailto:london@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Greater London & M25 Commercial Corridor',
    coverageLabel: 'London Regional Operations Desk',
  },
  manchester: {
    city: 'Manchester',
    slug: 'manchester',
    email: 'manchester@tafm.co.uk',
    emailHref: 'mailto:manchester@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Greater Manchester & North West Corridor',
    coverageLabel: 'North West Operations Desk',
  },
  birmingham: {
    city: 'Birmingham',
    slug: 'birmingham',
    email: 'birmingham@tafm.co.uk',
    emailHref: 'mailto:birmingham@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'West Midlands Commercial Belt',
    coverageLabel: 'Midlands Operations Desk',
  },
  leeds: {
    city: 'Leeds',
    slug: 'leeds',
    email: 'leeds@tafm.co.uk',
    emailHref: 'mailto:leeds@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'West Yorkshire Commercial Hub',
    coverageLabel: 'Yorkshire Operations Desk',
  },
  sheffield: {
    city: 'Sheffield',
    slug: 'sheffield',
    email: 'sheffield@tafm.co.uk',
    emailHref: 'mailto:sheffield@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'South Yorkshire Industrial Corridor',
    coverageLabel: 'South Yorkshire Operations Desk',
  },
  liverpool: {
    city: 'Liverpool',
    slug: 'liverpool',
    email: 'liverpool@tafm.co.uk',
    emailHref: 'mailto:liverpool@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Merseyside & Estuary Logistics Corridor',
    coverageLabel: 'Merseyside Operations Desk',
  },
  derby: {
    city: 'Derby',
    slug: 'derby',
    email: 'derby@tafm.co.uk',
    emailHref: 'mailto:derby@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Derbyshire & Advanced Manufacturing Hub',
    coverageLabel: 'East Midlands Operations Desk',
  },
  nottingham: {
    city: 'Nottingham',
    slug: 'nottingham',
    email: 'nottingham@tafm.co.uk',
    emailHref: 'mailto:nottingham@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Nottinghamshire & East Midlands',
    coverageLabel: 'East Midlands Operations Desk',
  },

  // --- TIER 2 CITIES WITH LIVE ROUTES ---
  oxford: {
    city: 'Oxford',
    slug: 'oxford',
    email: 'oxford@tafm.co.uk',
    emailHref: 'mailto:oxford@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Oxfordshire & Science Vale Corridor',
    coverageLabel: 'South Regional Operations Desk',
  },
  chesterfield: {
    city: 'Chesterfield',
    slug: 'chesterfield',
    email: 'chesterfield@tafm.co.uk',
    emailHref: 'mailto:chesterfield@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'North Derbyshire & M1 J29 Corridor',
    coverageLabel: 'Derbyshire Operations Desk',
  },
  doncaster: {
    city: 'Doncaster',
    slug: 'doncaster',
    email: 'doncaster@tafm.co.uk',
    emailHref: 'mailto:doncaster@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'South Yorkshire & Humber Rail-Freight Hub',
    coverageLabel: 'South Yorkshire Operations Desk',
  },
  rotherham: {
    city: 'Rotherham',
    slug: 'rotherham',
    email: 'rotherham@tafm.co.uk',
    emailHref: 'mailto:rotherham@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Don Valley Advanced Materials Hub',
    coverageLabel: 'South Yorkshire Operations Desk',
  },
  lincoln: {
    city: 'Lincoln',
    slug: 'lincoln',
    email: 'lincoln@tafm.co.uk',
    emailHref: 'mailto:lincoln@tafm.co.uk',
    phone: {
      display: '01522 449 449',
      href: 'tel:01522449449',
    },
    regionName: 'Lincolnshire Commercial & Agricultural Corridor',
    coverageLabel: 'Lincolnshire Regional Operations',
  },
  bradford: {
    city: 'Bradford',
    slug: 'bradford',
    email: 'bradford@tafm.co.uk',
    emailHref: 'mailto:bradford@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'West Yorkshire Commercial Belt',
    coverageLabel: 'Yorkshire Operations Desk',
  },
  bolton: {
    city: 'Bolton',
    slug: 'bolton',
    email: 'bolton@tafm.co.uk',
    emailHref: 'mailto:bolton@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Greater Manchester North Corridor',
    coverageLabel: 'North West Operations Desk',
  },
  bury: {
    city: 'Bury',
    slug: 'bury',
    email: 'bury@tafm.co.uk',
    emailHref: 'mailto:bury@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Greater Manchester M66 Corridor',
    coverageLabel: 'North West Operations Desk',
  },
  preston: {
    city: 'Preston',
    slug: 'preston',
    email: 'preston@tafm.co.uk',
    emailHref: 'mailto:preston@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Lancashire & M6 Commercial Corridor',
    coverageLabel: 'North West Operations Desk',
  },
  wigan: {
    city: 'Wigan',
    slug: 'wigan',
    email: 'wigan@tafm.co.uk',
    emailHref: 'mailto:wigan@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Greater Manchester West & M6 Corridor',
    coverageLabel: 'North West Operations Desk',
  },
  grimsby: {
    city: 'Grimsby',
    slug: 'grimsby',
    email: 'grimsby@tafm.co.uk',
    emailHref: 'mailto:grimsby@tafm.co.uk',
    phone: {
      display: '01522 449 449',
      href: 'tel:01522449449',
    },
    regionName: 'North East Lincolnshire & Humber Ports',
    coverageLabel: 'Lincolnshire & Humber Operations',
  },
  telford: {
    city: 'Telford',
    slug: 'telford',
    email: 'telford@tafm.co.uk',
    emailHref: 'mailto:telford@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Shropshire & M54 Industrial Corridor',
    coverageLabel: 'Midlands Operations Desk',
  },
  matlock: {
    city: 'Matlock',
    slug: 'matlock',
    email: 'matlock@tafm.co.uk',
    emailHref: 'mailto:matlock@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Derbyshire Dales & Peak District Fringe',
    coverageLabel: 'Derbyshire Operations Desk',
  },

  // --- REGIONAL PIPELINE / TRAVEL PATTERNS ---
  hull: {
    city: 'Hull',
    slug: 'hull',
    email: 'hull@tafm.co.uk',
    emailHref: 'mailto:hull@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'Humber Estuary & East Yorkshire',
    coverageLabel: 'Humber Operations Desk',
  },
  mansfield: {
    city: 'Mansfield',
    slug: 'mansfield',
    email: 'mansfield@tafm.co.uk',
    emailHref: 'mailto:mansfield@tafm.co.uk',
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: 'North Nottinghamshire & M1 Corridor',
    coverageLabel: 'East Midlands Operations Desk',
  },
  grantham: {
    city: 'Grantham',
    slug: 'grantham',
    email: 'grantham@tafm.co.uk',
    emailHref: 'mailto:grantham@tafm.co.uk',
    phone: {
      display: '01522 449 449',
      href: 'tel:01522449449',
    },
    regionName: 'South Lincolnshire & A1 Corridor',
    coverageLabel: 'Lincolnshire Regional Operations',
  },
  newark: {
    city: 'Newark',
    slug: 'newark',
    email: 'newark@tafm.co.uk',
    emailHref: 'mailto:newark@tafm.co.uk',
    phone: {
      display: '01522 449 449',
      href: 'tel:01522449449',
    },
    regionName: 'Nottinghamshire / Lincolnshire Border Corridor',
    coverageLabel: 'Midlands Operations Desk',
  },
  scunthorpe: {
    city: 'Scunthorpe',
    slug: 'scunthorpe',
    email: 'scunthorpe@tafm.co.uk',
    emailHref: 'mailto:scunthorpe@tafm.co.uk',
    phone: {
      display: '01522 449 449',
      href: 'tel:01522449449',
    },
    regionName: 'North Lincolnshire Industrial Belt',
    coverageLabel: 'Lincolnshire Regional Operations',
  },
};

/**
 * Retrieve verified regional contact details for a city
 */
export function getRegionalContact(cityOrSlug: string): RegionalContact {
  const normalized = (cityOrSlug || '').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  
  // Direct match or partial key search
  let matchedKey = Object.keys(REGIONAL_INBOX_MAP).find(k => normalized.includes(k) || k.includes(normalized));
  
  if (matchedKey && REGIONAL_INBOX_MAP[matchedKey]) {
    const item = REGIONAL_INBOX_MAP[matchedKey]!;
    return {
      city: item.city || cityOrSlug,
      slug: matchedKey,
      email: item.email || `${matchedKey}@tafm.co.uk`,
      emailHref: item.emailHref || `mailto:${matchedKey}@tafm.co.uk`,
      phone: item.phone || { display: '020 4617 0228', href: 'tel:02046170228' },
      regionName: item.regionName || `${cityOrSlug} & Regional Corridors`,
      coverageLabel: item.coverageLabel || 'Regional Operations Desk',
    };
  }

  // Fallback default
  const cleanCity = cityOrSlug ? cityOrSlug.charAt(0).toUpperCase() + cityOrSlug.slice(1) : 'Regional';
  const inferredSlug = cleanCity.toLowerCase().replace(/\s+/g, '-');
  return {
    city: cleanCity,
    slug: inferredSlug,
    email: `${inferredSlug}@tafm.co.uk`,
    emailHref: `mailto:${inferredSlug}@tafm.co.uk`,
    phone: {
      display: '020 4617 0228',
      href: 'tel:02046170228',
    },
    regionName: `${cleanCity} & Surrounding Commercial Areas`,
    coverageLabel: 'Regional Operations Desk',
  };
}

/**
 * Full Email Matrix for Audit & Compliance
 */
export function getRegionalEmailMatrix(): Array<{ city: string; email: string; phone: string; region: string }> {
  return Object.values(REGIONAL_INBOX_MAP).map(c => ({
    city: c.city || '',
    email: c.email || '',
    phone: c.phone?.display || '',
    region: c.regionName || '',
  }));
}
