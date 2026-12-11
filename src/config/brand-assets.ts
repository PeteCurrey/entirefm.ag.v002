/**
 * BRAND ASSETS — SINGLE SOURCE OF TRUTH
 * =====================================
 * Authoritative registry of the approved TAFM brand logos, official brand
 * icons, and environmental photographic assets.
 *
 * WHAT THESE ARE FOR
 * ------------------
 * Files, not components. Anything rendering the logo inside the app should
 * use `<TafmLockup>` or `<BrandMark>`, which draw it from geometry and so
 * stay crisp, inherit colour and need no network request. These paths exist
 * for the places that can only take a URL: schema.org `logo`, Open Graph
 * images, PDF headers and outbound email.
 *
 * The six crystalline-infinity files this used to list — wireframe, brushed
 * metal and hybrid lockups of the EntireFM mark — are the previous identity
 * and are not part of TAFM.
 */

export const BRAND_LOGOS = {
  /** The A, on its own. Favicons, avatars, anywhere under ~90px wide. */
  primaryMark: {
    src: '/logos/tafm-mark-navy.svg',
    svg: '/logos/tafm-mark-navy.svg',
    png: '/logos/tafm-mark-navy.svg',
    alt: 'TAFM mark',
  },
  /** The A in white, for the navy ground and over photography. */
  primaryMarkLight: {
    src: '/logos/tafm-mark-white.svg',
    svg: '/logos/tafm-mark-white.svg',
    png: '/logos/tafm-mark-white.svg',
    alt: 'TAFM mark',
  },
  /** TAFM over the strapline. The primary asset: documents, email, OG. */
  fullLockup: {
    src: '/logos/tafm-lockup-navy.svg',
    svg: '/logos/tafm-lockup-navy.svg',
    png: '/logos/tafm-lockup-navy.svg',
    alt: 'TAFM — Total Assured Facilities Management',
  },
  fullLockupLight: {
    src: '/logos/tafm-lockup-white.svg',
    svg: '/logos/tafm-lockup-white.svg',
    png: '/logos/tafm-lockup-white.svg',
    alt: 'TAFM — Total Assured Facilities Management',
  },
  /**
   * The lockup with the navy ground painted in. For anywhere the background
   * is out of our hands — an email client forcing a white backdrop, a
   * third-party directory listing — where a transparent white lockup would
   * disappear entirely.
   */
  lockupOnNavy: {
    src: '/logos/tafm-lockup-on-navy.svg',
    svg: '/logos/tafm-lockup-on-navy.svg',
    png: '/logos/tafm-lockup-on-navy.svg',
    alt: 'TAFM — Total Assured Facilities Management',
  },
  /** TAFM without the strapline, for tight horizontal space. */
  wordmark: {
    src: '/logos/tafm-wordmark-navy.svg',
    svg: '/logos/tafm-wordmark-navy.svg',
    png: '/logos/tafm-wordmark-navy.svg',
    alt: 'TAFM',
  },
  wordmarkLight: {
    src: '/logos/tafm-wordmark-white.svg',
    svg: '/logos/tafm-wordmark-white.svg',
    png: '/logos/tafm-wordmark-white.svg',
    alt: 'TAFM',
  },
} as const;

export const BRAND_ICONS = {
  integratedServices: {
    src: '/icons/icon-integrated-services.png',
    alt: 'Integrated Facilities Management Services',
    label: 'Integrated Services',
  },
  dataInsights: {
    src: '/icons/icon-data-insights.png',
    alt: 'Data-Driven CAFM Insights & Reporting',
    label: 'Data Insights',
  },
  nationwideCoverage: {
    src: '/icons/icon-nationwide-coverage.png',
    alt: 'Nationwide Regional Depots & Operations',
    label: 'Nationwide Coverage',
  },
  riskCompliance: {
    src: '/icons/icon-risk-compliance.png',
    alt: 'Statutory Risk & Building Compliance',
    label: 'Risk & Compliance',
  },
  operationalExcellence: {
    src: '/icons/icon-operational-excellence.png',
    alt: 'Operational Engineering Excellence',
    label: 'Operational Excellence',
  },
  sustainableSolutions: {
    src: '/icons/icon-sustainable-solutions.png',
    alt: 'Sustainable ESG Energy & Environmental Solutions',
    label: 'Sustainable Solutions',
  },
  commercialBuildings: {
    src: '/icons/icon-commercial-buildings.png',
    alt: 'Commercial Real Estate & Sectors',
    label: 'Commercial Estates',
  },
  complianceAudit: {
    src: '/icons/icon-compliance-audit.png',
    alt: 'SFG20 Compliance & Statutory Auditing',
    label: 'Compliance Audit',
  },
  twentyFourSevenOps: {
    src: '/icons/icon-24-7-operations.png',
    alt: '24/7 Rapid Response Helpdesk & Operations',
    label: '24/7 Operations',
  },
  maintenanceTools: {
    src: '/icons/icon-maintenance-tools.png',
    alt: 'Hard FM & Mechanical Engineering Tools',
    label: 'Hard FM & M&E',
  },
  teamManagement: {
    src: '/icons/icon-team-management.png',
    alt: 'Workforce, Concierge & Dedicated Account Management',
    label: 'Team Management',
  },
  proposalReporting: {
    src: '/icons/icon-proposal-reporting.png',
    alt: 'Tender Proposals, Asset Registers & Service Level Agreements',
    label: 'Proposals & Audits',
  },
  powerElectrical: {
    src: '/icons/icon-power-electrical.png',
    alt: 'Electrical Power, Switchgear & Lighting Infrastructure',
    label: 'Power & Electrical',
  },
  commercialCleaning: {
    src: '/icons/icon-commercial-cleaning.png',
    alt: 'Specialist Industrial & Contract Cleaning',
    label: 'Specialist Cleaning',
  },
  customerSupport: {
    src: '/icons/icon-customer-support.png',
    alt: 'Helpdesk Dispatch & Client Account Support',
    label: 'Client Helpdesk',
  },
  securityCctv: {
    src: '/icons/icon-security-cctv.png',
    alt: 'CCTV Surveillance, Access Control & Physical Security',
    label: 'Security & Access',
  },
} as const;

export const BRAND_IMAGERY = {
  headquartersNight: {
    src: '/images/tafm/tafm-potable-water-booster-pump.jpg',
    alt: 'TAFM Commercial Headquarters & Operations Facility',
  },
  receptionInterior: {
    src: '/images/tafm/tafm-refrigerant-gauges.jpg',
    alt: 'TAFM Executive Operations & Client Suite',
  },
  officeParkPylon: {
    src: '/images/tafm/tafm-facade-detail.jpg',
    alt: 'Commercial Office Park & Multi-Building Campus',
  },
  commercialTowerDusk: {
    src: '/images/tafm/tafm-hero-building.jpg',
    alt: 'Prime Commercial High-Rise Real Estate Tower',
  },
  engineeringControlRoom: {
    src: '/images/tafm/tafm-atrium-corridor.jpg',
    alt: 'TAFM Technical Engineering Operations Team',
  },
  industrialPlantRoom: {
    src: '/images/tafm/tafm-hero-building.jpg',
    alt: 'Heavy Industrial HVAC & Mechanical Infrastructure Plant Room',
  },
  boardroomSuite: {
    src: '/images/tafm/tafm-atrium-corridor.jpg',
    alt: 'Executive Commercial Boardroom & Estates Management Suite',
  },
} as const;
