(function (global) {
  "use strict";

  const { CENTRAL_CATEGORIES, STATES, AUDIT_GROUPS } = global.EVSaarthi.PolicyData;

  function formatINR(amount) {
    return "₹" + Math.round(Number(amount) || 0).toLocaleString("en-IN");
  }

  function evaluateEligibility(input) {
    const cat = CENTRAL_CATEGORIES[input.category] || CENTRAL_CATEGORIES.e2w;
    const state = STATES[input.state] || STATES.maharashtra;
    const kwh = Math.max(0, Number(input.batteryKwh) || 0);
    const price = Math.max(0, Number(input.exFactoryPrice) || 0);
    const wYears = Math.max(0, Number(input.warrantyYears) || 0);
    const wKm = Math.max(0, Number(input.warrantyKm) || 0);

    const flags = [];
    let centralSubsidy = 0;
    let formulaUsed = cat.formulaText;
    let status = "eligible";
    let statusLabel = "Eligible";

    // Global exclusions / prerequisites
    if (input.buyerType === "govt") {
      status = "ineligible";
      statusLabel = "Excluded (Govt Buyer)";
      flags.push({
        tone: "danger",
        text: "Central and State Government departments/agencies are explicitly excluded from PM E-DRIVE retail demand incentives."
      });
    }

    if (!input.pmpCert && !["e4w"].includes(cat.id)) {
      status = "ineligible";
      statusLabel = "Blocked (No PMP / Testing Cert)";
      flags.push({
        tone: "danger",
        text: "Missing PM E-DRIVE Eligibility Certificate from an MHI-recognized testing agency (ARAI / iCAT / GARC / NATRAX) and PMP localization sign-off."
      });
    }

    if (!input.firstClaim && ["e2w", "e3w_rickshaw", "e3w_l5"].includes(cat.id)) {
      status = "ineligible";
      statusLabel = "Blocked (Duplicate Aadhaar Claim)";
      flags.push({
        tone: "danger",
        text: "PM E-DRIVE caps retail demand incentives at ONE vehicle per category per Aadhaar & registered mobile number."
      });
    }

    // Category-specific subsidy computation
    if (cat.id === "e2w") {
      if (price > 150000) {
        status = "ineligible";
        statusLabel = "Ineligible (Price > ₹1.50L)";
        formulaUsed = "Ex-factory price exceeds ₹1,50,000 cap";
        flags.push({
          tone: "danger",
          text: `Ex-factory price (${formatINR(price)}) exceeds the ₹1,50,000 PM E-DRIVE ceiling for e-2W.`
        });
      } else {
        centralSubsidy = Math.min(2500 * kwh, 5000);
        formulaUsed = `min(₹2,500 × ${kwh} kWh, ₹5,000 cap) = ${formatINR(centralSubsidy)}`;
        flags.push({
          tone: "good",
          text: `Meets e-2W ₹1,50,000 price ceiling. Central incentive calculated at ₹2,500/kWh capped at ₹5,000.`
        });
      }
    } else if (cat.id === "e3w_rickshaw") {
      const rate = input.fy === "fy24_25" ? 5000 : 2500;
      const cap = input.fy === "fy24_25" ? 25000 : 12500;
      const pctCap = Math.round(price * 0.15);
      centralSubsidy = Math.min(rate * kwh, cap, pctCap);
      formulaUsed = `min(${formatINR(rate)} × ${kwh} kWh, ${formatINR(cap)} cap, 15% price ${formatINR(pctCap)})`;
      flags.push({
        tone: "good",
        text: `e-Rickshaw / e-Cart window remains active through March 31, 2028 subject to the 15% ex-factory price cap.`
      });
    } else if (cat.id === "e3w_l5") {
      if (input.fy === "fy26_28") {
        status = "ineligible";
        statusLabel = "Closed (Volume Cap Reached)";
        centralSubsidy = 0;
        formulaUsed = "L5 central incentives closed Dec 26, 2025";
        flags.push({
          tone: "danger",
          text: "Central PM E-DRIVE demand incentives for L5 e-3W reached their target volume cap and officially closed on December 26, 2025."
        });
      } else {
        const rate = input.fy === "fy24_25" ? 5000 : 2500;
        const cap = input.fy === "fy24_25" ? 50000 : 25000;
        centralSubsidy = Math.min(rate * kwh, cap);
        formulaUsed = `min(${formatINR(rate)} × ${kwh} kWh, ${formatINR(cap)} cap)`;
        if (input.fy === "fy25_26") {
          status = status === "eligible" ? "warn" : status;
          if (status === "warn") statusLabel = "Check Claim Date (Closed Dec 26, 2025)";
          flags.push({
            tone: "warn",
            text: "L5 central demand incentives concluded on December 26, 2025 upon hitting target caps—only invoices/e-vouchers prior to closure qualify."
          });
        }
      }
    } else if (cat.id === "etruck") {
      if (price > 12500000) {
        status = "ineligible";
        statusLabel = "Ineligible (Price > ₹1.25 Cr)";
        formulaUsed = "Ex-factory price exceeds ₹1.25 Cr cap (excl. trailers)";
        flags.push({
          tone: "danger",
          text: `Ex-factory price (${formatINR(price)}) exceeds ₹1.25 crore ceiling (excluding trailers).`
        });
      } else if (!input.hasScrappingCert) {
        status = "ineligible";
        statusLabel = "Blocked (Scrapping Cert Missing)";
        formulaUsed = "MoRTH scrapping certificate required";
        flags.push({
          tone: "danger",
          text: "e-Truck demand incentives strictly require a valid vehicle scrapping certificate from a MoRTH-authorized scrapping center."
        });
      } else {
        const rawKwh = 5000 * kwh;
        const tenPct = Math.round(price * 0.1);
        centralSubsidy = Math.min(rawKwh, tenPct);
        formulaUsed = `min(₹5,000 × ${kwh} kWh = ${formatINR(rawKwh)}, 10% price = ${formatINR(tenPct)})`;
        flags.push({
          tone: "good",
          text: "MoRTH scrapping certificate verified. Eligible under the ₹500 Cr N2/N3 e-Truck allocation."
        });
      }
    } else if (cat.id === "ebus") {
      status = status === "eligible" ? "warn" : status;
      if (status === "warn") statusLabel = "Capital Grant / RfP Route";
      centralSubsidy = 0;
      formulaUsed = "₹4,391 Cr Capital Grant via STU / RfP tenders";
      flags.push({
        tone: "warn",
        text: "e-Buses receive capital grants through State Transport Undertaking (STU) tenders rather than dealer retail e-vouchers."
      });
    } else if (cat.id === "eambulance") {
      status = status === "eligible" ? "warn" : status;
      if (status === "warn") statusLabel = "Ministry / RfP Route";
      centralSubsidy = 0;
      formulaUsed = "Notified Ministry / RfP guidelines";
      flags.push({
        tone: "warn",
        text: "Covers electric, plug-in hybrid & strong hybrid ambulances per notified ministry guidelines and RfP terms."
      });
    } else if (cat.id === "e4w") {
      status = "warn";
      statusLabel = "No Central Retail Subsidy";
      centralSubsidy = 0;
      formulaUsed = "₹0 Central PM E-DRIVE (State EV Policy applies)";
      flags.push({
        tone: "warn",
        text: "Private/commercial e-4Ws do not receive a central PM E-DRIVE retail demand incentive; evaluate State road tax and commercial fleet subsidies below."
      });
    }

    if (status === "ineligible") {
      centralSubsidy = 0;
    }

    // Warranty check
    let warrantyStatus = "Governed by RfP / OEM policy";
    if (cat.warrantyMinYears !== null && cat.warrantyMinKm !== null) {
      const okWarranty = wYears >= cat.warrantyMinYears && wKm >= cat.warrantyMinKm;
      if (okWarranty) {
        warrantyStatus = `Pass (≥ ${cat.warrantyMinYears}y / ${cat.warrantyMinKm.toLocaleString("en-IN")} km)`;
      } else {
        warrantyStatus = `Fail (Needs ≥ ${cat.warrantyMinYears}y & ${cat.warrantyMinKm.toLocaleString("en-IN")} km)`;
        if (status === "eligible") {
          status = "ineligible";
          statusLabel = "Warranty Below Mandate";
          centralSubsidy = 0;
        }
        flags.push({
          tone: "danger",
          text: `OEM warranty (${wYears} yrs / ${wKm.toLocaleString("en-IN")} km) is below the PM E-DRIVE minimum of ${cat.warrantyMinYears} years or ${cat.warrantyMinKm.toLocaleString("en-IN")} km.`
        });
      }
    }

    // State policy overlay
    let stateTaxSummary = cat.id === "e2w" ? state.tax2w : state.taxCars;
    if (state.id === "delhi" && price > 3000000) {
      stateTaxSummary = "Taxable (Price exceeds Delhi ₹30L EV waiver ceiling)";
      flags.push({
        tone: "warn",
        text: "Vehicle price exceeds Delhi's ₹30 lakh ceiling for 100% road tax & registration waiver."
      });
    }
    if (state.id === "uttar_pradesh" && !input.localMfg) {
      stateTaxSummary = "Conditional: Requires local UP manufacturing & sale";
      flags.push({
        tone: "warn",
        text: "Uttar Pradesh restricts full road tax/registration waivers to EVs manufactured, sold, and registered within the state."
      });
    }
    if (state.id === "karnataka" && cat.id === "e4w") {
      flags.push({
        tone: "warn",
        text: "Karnataka rolled back its 100% road tax exemption on electric cars (5%–10% lifetime road tax applies), while e-2Ws remain exempt."
      });
    }
    if (state.id === "gujarat") {
      flags.push({
        tone: "warn",
        text: "Gujarat's 2021 state purchase subsidy has expired; check active GEDA/RTO notifications before assuming state-level waivers."
      });
    }

    flags.push({
      tone: "good",
      text: `Required battery safety standard: ${cat.aisStandard}.`
    });

    return {
      category: cat,
      state,
      centralSubsidy,
      formulaUsed,
      status,
      statusLabel,
      stateTaxSummary,
      stateSubsidySummary: state.subsidySummary,
      warrantyStatus,
      flags
    };
  }

  function computeAuditStats(checkedMap) {
    const allItems = AUDIT_GROUPS.flatMap((g) => g.items);
    const total = allItems.length;
    const done = allItems.filter((item) => Boolean(checkedMap[item.id])).length;
    const criticalRemaining = allItems.filter((item) => item.critical && !checkedMap[item.id]);
    const pct = total ? Math.round((done / total) * 100) : 0;

    return {
      total,
      done,
      pct,
      criticalRemaining
    };
  }

  global.EVSaarthi = global.EVSaarthi || {};
  global.EVSaarthi.RulesEngine = {
    formatINR,
    evaluateEligibility,
    computeAuditStats
  };
})(window);
