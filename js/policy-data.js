(function (global) {
  "use strict";

  const SCHEME_KPIS = [
    { label: "Total PM E-DRIVE Outlay", value: "₹11,900 Crore" },
    { label: "Scheme Window", value: "Oct 1, 2024 – Mar 31, 2028" },
    { label: "e-2W Allocation", value: "₹2,767 Crore" },
    { label: "e-Bus Capital Grants", value: "₹4,391 Crore (14,000+)" },
    { label: "EV Public Charging", value: "₹2,000 Crore" },
    { label: "Testing Agencies & e-Trucks", value: "₹780 Cr + ₹500 Cr" }
  ];

  const CENTRAL_CATEGORIES = {
    e2w: {
      id: "e2w",
      name: "Electric Two-Wheeler (e-2W)",
      outlay: "₹2,767 Cr demand incentive pool (private & commercial)",
      formulaText: "₹2,500/kWh, capped at ₹5,000/vehicle; ex-factory price ≤ ₹1,50,000",
      warrantyMinYears: 3,
      warrantyMinKm: 20000,
      aisStandard: "AIS-156 (L-category REESS & powertrain)",
      status: "Active through Mar 31, 2028",
      isOpenForNewClaims: true
    },
    e3w_rickshaw: {
      id: "e3w_rickshaw",
      name: "e-3W (e-Rickshaw / e-Cart)",
      outlay: "Demand incentive for commercial/last-mile e-3Ws",
      formulaText: "FY24–25: ₹5,000/kWh (cap ₹25,000); FY25–26+: ₹2,500/kWh (cap ₹12,500 for FY26–28), max 15% of ex-factory price",
      warrantyMinYears: 3,
      warrantyMinKm: 40000,
      aisStandard: "AIS-156 (L-category REESS & powertrain)",
      status: "Active through Mar 31, 2028",
      isOpenForNewClaims: true
    },
    e3w_l5: {
      id: "e3w_l5",
      name: "e-3W (L5 Auto / Heavy Loader)",
      outlay: "Commercial L5 passenger & cargo 3-wheelers",
      formulaText: "FY24–25: ₹5,000/kWh (cap ₹50,000); FY25–26: ₹2,500/kWh (cap ₹25,000)",
      warrantyMinYears: 5,
      warrantyMinKm: 80000,
      aisStandard: "AIS-156 (L-category REESS & powertrain)",
      status: "Central cap reached (Closed Dec 26, 2025)",
      isOpenForNewClaims: false
    },
    etruck: {
      id: "etruck",
      name: "Electric Truck (N2 / N3 GVW)",
      outlay: "₹500 Cr (~5,643 e-trucks)",
      formulaText: "Lowest of ₹5,000/kWh or 10% of ex-factory price (vehicle cap ₹1.25 Cr excl. trailers)",
      warrantyMinYears: null,
      warrantyMinKm: null,
      aisStandard: "AIS-038 Rev. 2 (M/N category) + MoRTH Scrapping Cert",
      status: "Active (Scrapping certificate mandatory)",
      isOpenForNewClaims: true
    },
    ebus: {
      id: "ebus",
      name: "Electric Bus (STU / Public Transit)",
      outlay: "₹4,391 Cr capital grant (14,000+ e-buses)",
      formulaText: "Capital grant via RfP / CESL procurement in major metros (no direct retail e-voucher)",
      warrantyMinYears: null,
      warrantyMinKm: null,
      aisStandard: "AIS-038 Rev. 2 + RfP SLA conditions",
      status: "Grant / Tender route",
      isOpenForNewClaims: true
    },
    eambulance: {
      id: "eambulance",
      name: "Electric / Hybrid Ambulance",
      outlay: "Dedicated green healthcare transport allocation",
      formulaText: "Covers electric, plug-in hybrid & strong hybrid ambulances per notified RfP/ministry guidelines",
      warrantyMinYears: null,
      warrantyMinKm: null,
      aisStandard: "AIS-038 Rev. 2 + Ministry healthcare specs",
      status: "Ministry guideline / RfP route",
      isOpenForNewClaims: true
    },
    e4w: {
      id: "e4w",
      name: "Electric 4-Wheeler (Car / Taxi)",
      outlay: "Not covered under central PM E-DRIVE retail subsidy",
      formulaText: "₹0 central retail subsidy (check State EV policies for road tax / fleet subsidies)",
      warrantyMinYears: null,
      warrantyMinKm: null,
      aisStandard: "AIS-038 Rev. 2 (M1/N1 traction battery)",
      status: "State policy dependent",
      isOpenForNewClaims: false
    }
  };

  const STATES = {
    maharashtra: {
      id: "maharashtra",
      name: "Maharashtra",
      horizon: "Active through Mar 2030",
      taxCars: "100% road tax & registration waiver",
      tax2w: "100% road tax & registration waiver",
      subsidySummary: "Commercial/fleet e-4Ws & taxis eligible for ₹1.5L–₹2L; ~10% off e-scooters/e-autos; private cars get tax waivers only.",
      infraRules: "Expressway toll waivers; mandatory EV-ready parking norms in new real estate.",
      summary: "Maharashtra provides a 100% road tax and registration exemption across EVs through March 2030. Direct purchase subsidies focus on commercial/fleet 4Ws (up to ₹1.5–₹2 lakh) and ~10% on e-scooters/e-autos rather than private cars."
    },
    delhi: {
      id: "delhi",
      name: "Delhi",
      horizon: "Extended through Mar 2030",
      taxCars: "100% road tax & registration waiver (EVs up to ₹30 lakh)",
      tax2w: "100% road tax & registration waiver",
      subsidySummary: "Targeted & scrappage-linked incentives (up to ₹1 lakh scrapping benefit for eligible older/commercial vehicles).",
      infraRules: "Extensive city-wide public charging grid expansion.",
      summary: "Delhi waives 100% of road tax and registration fees for EVs up to ₹30 lakh through March 2030, paired with scrappage-linked incentives (up to ₹1 lakh) for switching older/commercial vehicles."
    },
    karnataka: {
      id: "karnataka",
      name: "Karnataka",
      horizon: "Clean Mobility Policy 2025–2030",
      taxCars: "5%–10% lifetime road tax (100% exemption rolled back)",
      tax2w: "100% road tax exemption retained",
      subsidySummary: "No direct state purchase subsidy for private cars; e-2W retains road tax exemption.",
      infraRules: "25% capital subsidy (up to ₹10 lakh) for first 500 fast-charging stations.",
      summary: "Under Karnataka's Clean Mobility Policy (2025–2030), electric two-wheelers remain road-tax exempt, whereas electric cars now attract a 5%–10% lifetime road tax based on vehicle price. Focus is heavy on fast-charging capex grants."
    },
    tamil_nadu: {
      id: "tamil_nadu",
      name: "Tamil Nadu",
      horizon: "Tax waiver extended through Dec 31, 2027",
      taxCars: "100% road tax exemption",
      tax2w: "100% road tax exemption",
      subsidySummary: "Per-kWh purchase incentives (~₹10,000/kWh capped up to ₹1.5 lakh on select categories).",
      infraRules: "75% off demand charges for 2 years, subsidized daytime energy & 25% capex subsidy for public chargers.",
      summary: "Tamil Nadu extends 100% road tax exemption on all EVs through December 31, 2027, alongside targeted kWh-based incentives (around ₹10,000/kWh, capped up to ₹1.5 lakh on eligible categories) and deep utility tariff relief for CPOs."
    },
    gujarat: {
      id: "gujarat",
      name: "Gujarat",
      horizon: "2021 subsidy scheme expired; awaiting new policy",
      taxCars: "Standard / reduced local RTO rates apply",
      tax2w: "Standard / reduced local RTO rates apply",
      subsidySummary: "No active state cash purchase subsidy; buyers rely primarily on central PM E-DRIVE incentives.",
      infraRules: "Check latest GEDA / RTO circulars for local municipal waivers.",
      summary: "Gujarat's 2021 state purchase subsidy framework has lapsed and broad state-level cash incentives and full tax waivers are currently inactive; buyers primarily rely on central PM E-DRIVE benefits."
    },
    uttar_pradesh: {
      id: "uttar_pradesh",
      name: "Uttar Pradesh",
      horizon: "UP EV Manufacturing & Mobility Policy",
      taxCars: "Conditional waiver (local manufacturing & sale in UP)",
      tax2w: "Conditional waiver (local manufacturing & sale in UP)",
      subsidySummary: "Structured 2W/3W incentives tied to local assembly/manufacturing inside UP.",
      infraRules: "Exemptions prioritized for EVs manufactured, sold, and registered within Uttar Pradesh.",
      summary: "Uttar Pradesh shifted from blanket waivers to conditional road tax and registration exemptions prioritized for EVs manufactured, sold, and registered within Uttar Pradesh."
    }
  };

  const AUDIT_GROUPS = [
    {
      id: "pmp_testing",
      title: "1. PMP Localization & Testing Agency Certification",
      items: [
        {
          id: "pmp_components",
          label: "Phased Manufacturing Programme (PMP) localization met",
          detail: "Traction motor, controller, on-board charger, DC-DC converter, BMS & battery sub-parts meet domestic sourcing milestones with affidavit-cum-undertaking.",
          critical: true
        },
        {
          id: "testing_cert",
          label: "PM E-DRIVE Eligibility Certificate issued by ARAI / iCAT / GARC / NATRAX",
          detail: "Model cannot rely on self-certification; random plant sample verification completed and uploaded on MHI portal.",
          critical: true
        },
        {
          id: "revalidation",
          label: "Certificate revalidated after any price, spec, or PMP phase change",
          detail: "Fresh testing agency evaluation triggered whenever ex-factory price, battery kWh, or PMP milestone shifts.",
          critical: false
        }
      ]
    },
    {
      id: "battery_safety",
      title: "2. CMVR Battery Safety & Warranty Thresholds",
      items: [
        {
          id: "ais_standard",
          label: "AIS-156 (L-category) or AIS-038 Rev. 2 (M/N-category) type approval",
          detail: "Includes cell-to-cell thermal propagation protection, active thermal management, IPX7 ingress protection, smart BMS logging & traceability.",
          critical: true
        },
        {
          id: "oem_warranty",
          label: "Mandatory OEM comprehensive + battery warranty encoded",
          detail: "Minimums: e-2W 3 yrs/20,000 km; e-3W L2/L3 3 yrs/40,000 km; e-3W L5 5 yrs/80,000 km (whichever earlier).",
          critical: true
        },
        {
          id: "ex_factory_cap",
          label: "Ex-factory price verified within category ceiling",
          detail: "e-2W ≤ ₹1.50 lakh; e-3W cap checked against 15% ceiling; e-Truck ≤ ₹1.25 Cr (excl. trailers).",
          critical: false
        }
      ]
    },
    {
      id: "evoucher_kyc",
      title: "3. Dealership Aadhaar e-KYC & Digital e-Voucher Flow",
      items: [
        {
          id: "aadhaar_face",
          label: "Buyer Aadhaar-based face authentication / e-KYC completed at POS",
          detail: "Linked to buyer's active mobile number directly on the official PM E-DRIVE portal.",
          critical: true
        },
        {
          id: "one_per_cat",
          label: "One-vehicle-per-category deduplication verified",
          detail: "Portal confirmed no prior PM E-DRIVE incentive claim in the same vehicle category for this Aadhaar/mobile.",
          critical: true
        },
        {
          id: "upfront_invoice",
          label: "Upfront subsidy deduction & dual-signed e-Voucher uploaded",
          detail: "Invoice reflects upfront price reduction; both buyer and dealer digitally signed and uploaded the e-voucher.",
          critical: true
        }
      ]
    },
    {
      id: "buyer_rto",
      title: "4. Buyer Eligibility & State RTO Alignment",
      items: [
        {
          id: "non_govt",
          label: "Confirmed buyer is NOT a Central/State Govt department/agency",
          detail: "Government departments/agencies are excluded from PM E-DRIVE retail demand incentives.",
          critical: true
        },
        {
          id: "scrapping_etruck",
          label: "MoRTH-authorized scrapping certificate verified (if e-Truck)",
          detail: "Mandatory prerequisite before claiming N2/N3 e-Truck demand incentives.",
          critical: false
        },
        {
          id: "state_rto",
          label: "Live State RTO tax/registration & local-manufacturing rules verified",
          detail: "Checked Karnataka e-4W 5–10% tax, UP in-state manufacturing condition, Delhi ₹30L cap, or TN Dec 2027 extension.",
          critical: false
        }
      ]
    }
  ];

  global.EVSaarthi = global.EVSaarthi || {};
  global.EVSaarthi.PolicyData = {
    SCHEME_KPIS,
    CENTRAL_CATEGORIES,
    STATES,
    AUDIT_GROUPS
  };
})(window);
