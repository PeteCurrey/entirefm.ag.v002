/**
 * CONTENT RECORD: /hvac-contractor
 * =====================
 * Provenance: LEGACY_VERIFIED
 * Historic: Yes
 * Protected: Yes
 */

import type { ContentRecord } from '@/lib/routes/route-schema';

const record: ContentRecord = {
  "path": "/hvac-contractor",
  "title": "Commercial HVAC Contractor | Heating, Ventilation & Air Conditioning | TAFM",
  "metaDescription": "Specialist commercial HVAC contractor providing heating, ventilation, VRV/VRF air conditioning maintenance, F-Gas compliance, and TM44 inspections nationwide.",
  "h1": "Commercial HVAC Contractor: Heating, Ventilation & Air Conditioning",
  "eyebrow": "Climate & Environmental Engineering",
  "heroIntro": "Certified commercial HVAC contractor delivering installation, planned maintenance, and rapid emergency repairs for commercial heating, chillers, air handling units, and VRV/VRF air conditioning systems.",
  "heroDescription": "Our multi-disciplinary engineering fleet and dedicated operations desk ensure statutory compliance, asset availability, and proactive maintenance standards.",
  "heroImage": "/images/tafm/tafm-london-commercial-estates.jpg",
  "historicIntent": "Historic commercial search intent for hvac contractor",
  "primaryIntent": "hvac contractor services",
  "secondaryIntents": [
    "commercial hvac contractor",
    "hvac contractor contractor UK"
  ],
  "pageType": "service",
  "service": null,
  "sector": null,
  "location": null,
  "historicTopics": [
    "Hvac Contractor overview",
    "Statutory compliance",
    "Preventative maintenance",
    "Contract management"
  ],
  "requiredSections": [
    "hero",
    "capabilities",
    "body",
    "faq",
    "cta"
  ],
  "sections": [
    {
      "heading": "Specialist Climate Engineering for Commercial Estates",
      "body": "Maintaining optimal indoor environmental quality, temperature stability, and energy efficiency requires specialist HVAC expertise. TAFM provides planned preventative maintenance and reactive engineering for offices, retail centres, healthcare facilities, and industrial manufacturing plants.",
      "bullets": [
        "Engineers equipped with electronic refrigerant recovery and leak detection equipment",
        "Planned filter and belt maintenance schedules preventing premature compressor and motor burnouts",
        "Integration with building management systems (BMS) for automated fault alerting and temperature profiling",
        "Emergency breakdown response for server room cooling and critical plant rooms"
      ]
    }
  ],
  "capabilities": [
    {
      "name": "VRV / VRF Air Conditioning Servicing",
      "description": "Comprehensive diagnostics, refrigerant leak testing, filter cleaning, and coil sanitisation for commercial AC systems.",
      "tag": "Air Conditioning"
    },
    {
      "name": "Commercial Chiller & Cooling Plant Care",
      "description": "Preventative servicing for air-cooled and water-cooled chillers, compressor overhauls, and glycol fluid analysis.",
      "tag": "Chillers"
    },
    {
      "name": "Air Handling Units (AHUs) & Ductwork",
      "description": "Belt tensioning, motor bearing lubrication, HEPA filter replacements, and duct hygiene inspections.",
      "tag": "Air Quality"
    },
    {
      "name": "Commercial Boiler & Heating Plant",
      "description": "Servicing of commercial condensing boilers, burner tuning, and expansion vessel checks.",
      "tag": "Commercial Heating"
    },
    {
      "name": "Refrigerant Statutory Log Management",
      "description": "Rigorous refrigerant tracking, electronic leak detection, and compliance log maintenance satisfying UK regulations.",
      "tag": "Refrigerant Logs"
    },
    {
      "name": "Air Conditioning Energy Inspections",
      "description": "Mandatory statutory air conditioning energy assessments identifying operational savings and compliance certificates.",
      "tag": "Energy Efficiency"
    }
  ],
  "assetTypes": [],
  "faqs": [
    {
      "question": "What is refrigerant compliance and does my commercial building require it?",
      "answer": "Under UK regulations, commercial refrigeration or air conditioning equipment containing fluorinated greenhouse gases above statutory thresholds requires regular leak checks and certified logbooks. We manage this entirely."
    },
    {
      "question": "How frequently should commercial air handling units (AHUs) be serviced?",
      "answer": "We recommend quarterly inspections for commercial AHUs to change filters, inspect drive belts, sanitize coils, and verify airflow volumes to ensure healthy indoor air quality."
    }
  ],
  "breadcrumbs": [
    {
      "name": "Home",
      "url": "/"
    },
    {
      "name": "Services",
      "url": "/services"
    },
    {
      "name": "Hvac Contractor",
      "url": "/hvac-contractor"
    }
  ],
  "relatedRoutes": [
    "/mechanical-electrical",
    "/ppm",
    "/hard-services",
    "/contact-us"
  ],
  "conversionGoal": "Generate commercial enquiries and survey requests for hvac contractor.",
  "verificationRequirements": [
    "Claims must match BUSINESS-CLAIMS-VERIFICATION.md",
    "No placeholder contact strings in rendered content",
    "No unverified statistics"
  ],
  "contentStatus": "CONTENT_COMPLETE"
};

export default record;
