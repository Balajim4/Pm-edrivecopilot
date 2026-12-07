(function (global) {
  "use strict";

  const STORAGE_KEY = "evSaarthi.aiSettings.v1";
  const DEFAULT_SETTINGS = {
    provider: "local",
    geminiKey: "",
    geminiModel: "gemini-2.5-flash",
    openaiUrl: "https://api.openai.com/v1",
    openaiKey: "",
    openaiModel: "gpt-4o-mini"
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(next) {
    const merged = { ...DEFAULT_SETTINGS, ...next };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }

  function getEngineLabel(settings) {
    if (settings.provider === "gemini") return `Gemini (${settings.geminiModel || "gemini-2.5-flash"})`;
    if (settings.provider === "openai") return `OpenAI-Compat (${settings.openaiModel || "gpt-4o-mini"})`;
    return "Built-in Policy Engine";
  }

  function buildGroundedSystemPrompt(contextText) {
    return [
      "You are EV Saarthi, an expert Indian EV Policy & PM E-DRIVE Subsidy Compliance Copilot.",
      "Ground all answers in verified PM E-DRIVE (MHI, Oct 1, 2024 – Mar 31, 2028; ₹11,900 crore total outlay) rules, AIS-156 / AIS-038 Rev. 2 standards, PMP localization, Aadhaar e-Voucher workflows, and State EV policy summaries.",
      "Do not invent unverified state subsidy numbers. Advise checking live MHI portal caps and local RTO circulars before invoicing.",
      contextText ? `Active User Workspace Context:\n${contextText}` : ""
    ].filter(Boolean).join("\n\n");
  }

  function answerLocally(query, evalResult, auditStats, policyData) {
    const q = (query || "").toLowerCase();
    const parts = [];

    if (/config|current|my vehicle|audit my|eligib|calculat/.test(q) && evalResult) {
      parts.push(
        `### Current Configuration Assessment`,
        `- **Category & State:** ${evalResult.category.name} in **${evalResult.state.name}**`,
        `- **Verdict:** ${evalResult.statusLabel}`,
        `- **Estimated Central PM E-DRIVE Subsidy:** ₹${Math.round(evalResult.centralSubsidy).toLocaleString("en-IN")} (${evalResult.formulaUsed})`,
        `- **State Road Tax / Reg.:** ${evalResult.stateTaxSummary}`,
        `- **Warranty Check:** ${evalResult.warrantyStatus}`,
        ``,
        `**Key Flags:**`,
        ...evalResult.flags.map((f) => `- ${f.text}`),
        ``,
        `**Compliance Checklist Progress:** ${auditStats.done}/${auditStats.total} controls verified (${auditStats.pct}%), with ${auditStats.criticalRemaining.length} critical control(s) remaining.`
      );
      return parts.join("\n");
    }

    if (/voucher|aadhaar|kyc|dealer|reimburse/.test(q)) {
      return [
        "### PM E-DRIVE Dealership Aadhaar e-KYC & Digital e-Voucher Workflow",
        "1. **Upfront Price Reduction:** The dealer applies the PM E-DRIVE demand incentive directly as an upfront price reduction on the purchase invoice.",
        "2. **Aadhaar Face Authentication / e-KYC:** At the dealership, the buyer completes compulsory Aadhaar-based face authentication/identity verification linked to their active mobile number on the official PM E-DRIVE portal.",
        "3. **Anti-Squatting Cap Check:** The portal enforces **one eligible EV per vehicle category per individual** (one Aadhaar + mobile mapping per category).",
        "4. **Dual-Signed e-Voucher:** The portal generates a digital e-voucher and sends a notification/link to the buyer's mobile. Both buyer and dealer digitally sign/acknowledge the e-voucher, and the dealer uploads it to the portal.",
        "5. **MHI Reimbursement:** After portal verification, MHI reimburses the subsidy amount directly to the OEM.",
        "",
        "*Note:* Central and State Government departments/agencies are excluded from demand incentives."
      ].join("\n");
    }

    if (/ais|156|038|battery|warranty|pmp|local|testing|arai|icat|garc|natrax/.test(q)) {
      return [
        "### Battery Safety (AIS-156 / AIS-038 Rev. 2), Warranty & PMP Localization",
        "- **AIS-156:** Applies to L-category vehicles (e-2W, e-3W, quadricycles). Requires cell-to-cell thermal propagation protection, active thermal management, IPX7 water ingress protection, smart BMS voltage/temperature logging, and permanent traceability.",
        "- **AIS-038 (Rev. 2):** Applies to M and N category vehicles (passenger cars, commercial 4Ws, e-buses, e-trucks).",
        "- **Mandatory OEM Minimum Warranties:**",
        "  - **e-2W:** 3 years or 20,000 km (whichever earlier)",
        "  - **e-3W (e-Rickshaw / L2 / L3):** 3 years or 40,000 km",
        "  - **e-3W (L5 heavy 3-wheeler):** 5 years or 80,000 km",
        "- **PMP & Testing Agencies:** Self-certification is not allowed. OEMs must pass PMP localization milestones (traction motor, controller, OBC, DC-DC, BMS, battery sub-parts) and secure a **PM E-DRIVE Eligibility Certificate** from **ARAI, iCAT, GARC, or NATRAX**, with revalidation whenever specs, prices, or PMP phases change."
      ].join("\n");
    }

    if (/state|maharashtra|delhi|karnataka|tamil|gujarat|uttar|rto|compare/.test(q)) {
      const stateLines = Object.values(policyData.STATES).map((s) =>
        `- **${s.name} (${s.horizon}):** Cars: ${s.taxCars} | 2W: ${s.tax2w} | Incentives: ${s.subsidySummary}`
      );
      return [
        "### State EV Policy Comparison (Central + State Stack)",
        ...stateLines,
        "",
        "*Reminder:* Always confirm live RTO circulars and budget availability before finalizing on-road quotes."
      ].join("\n");
    }

    if (/truck|bus|ambulance|l5|rickshaw|2w|outlay/.test(q)) {
      return [
        "### PM E-DRIVE Outlay & Category Rules (Oct 1, 2024 – Mar 31, 2028 | ₹11,900 Cr Total)",
        "- **e-2W (₹2,767 Cr):** ₹2,500/kWh capped at ₹5,000/vehicle (ex-factory ≤ ₹1.50 lakh).",
        "- **e-3W e-Rickshaw / e-Cart:** ₹5,000/kWh in FY24–25 (cap ₹25,000); ₹2,500/kWh from FY25–26+ (cap ₹12,500 for FY26–28), max 15% of ex-factory price.",
        "- **e-3W L5:** ₹5,000/kWh FY24–25 (cap ₹50,000); ₹2,500/kWh FY25–26 (cap ₹25,000). Central incentives closed on Dec 26, 2025 after hitting target volume caps.",
        "- **e-Trucks (₹500 Cr, ~5,643 units):** Lowest of ₹5,000/kWh or 10% ex-factory price (cap ₹1.25 Cr excl. trailers); requires MoRTH-authorized scrapping certificate.",
        "- **e-Buses (₹4,391 Cr):** Capital grants for 14,000+ e-buses across major metros.",
        "- **Charging & Testing:** ₹2,000 Cr for EV Public Charging Stations + ₹780 Cr for testing agency upgrades."
      ].join("\n");
    }

    return [
      "I can help evaluate PM E-DRIVE subsidies, OEM/dealer compliance, battery standards, and State EV policies. Try asking about:",
      "- **Your active configuration:** *\"Evaluate my current vehicle configuration\"*",
      "- **Dealership SOP:** *\"Walk through the Aadhaar e-KYC and digital e-Voucher workflow\"*",
      "- **Technical compliance:** *\"Compare AIS-156 vs AIS-038 Rev. 2, PMP localization, and warranty rules\"*",
      "- **State comparison:** *\"Compare Maharashtra, Delhi, Karnataka, Tamil Nadu, Gujarat, and UP\"*",
      "",
      `Active calculator snapshot: **${evalResult.category.name}** in **${evalResult.state.name}** → **${evalResult.statusLabel}** (Central est: ₹${Math.round(evalResult.centralSubsidy).toLocaleString("en-IN")}).`
    ].join("\n");
  }

  async function askGemini(settings, systemPrompt, userPrompt) {
    if (!settings.geminiKey) throw new Error("Missing Gemini API key.");
    const model = (settings.geminiModel || "gemini-2.5-flash").trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiKey.trim())}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35 }
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini error (${res.status}): ${(await res.text()).slice(0, 180)}`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response returned.";
  }

  async function askOpenAI(settings, systemPrompt, userPrompt) {
    const base = (settings.openaiUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const headers = { "Content-Type": "application/json" };
    if (settings.openaiKey && settings.openaiKey.trim()) {
      headers.Authorization = `Bearer ${settings.openaiKey.trim()}`;
    }

    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: (settings.openaiModel || "gpt-4o-mini").trim(),
        temperature: 0.35,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });

    if (!res.ok) {
      throw new Error(`OpenAI-compatible error (${res.status}): ${(await res.text()).slice(0, 180)}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || "No response returned.";
  }

  async function askCopilot({ query, settings, contextText, evalResult, auditStats, policyData }) {
    if (settings.provider === "gemini") {
      return await askGemini(settings, buildGroundedSystemPrompt(contextText), query);
    }
    if (settings.provider === "openai") {
      return await askOpenAI(settings, buildGroundedSystemPrompt(contextText), query);
    }
    await new Promise((r) => setTimeout(r, 220));
    return answerLocally(query, evalResult, auditStats, policyData);
  }

  async function testConnection(settings) {
    if (settings.provider === "local") {
      return { ok: true, message: "Built-in Deterministic Policy Engine is active (offline, zero key required)." };
    }
    const reply = await askCopilot({
      query: "Reply with: Connected to EV Saarthi Copilot.",
      settings,
      contextText: "",
      evalResult: null,
      auditStats: null,
      policyData: global.EVSaarthi.PolicyData
    });
    return { ok: true, message: `Connected (${getEngineLabel(settings)}): ${reply.slice(0, 60)}` };
  }

  global.EVSaarthi = global.EVSaarthi || {};
  global.EVSaarthi.CopilotAI = {
    loadSettings,
    saveSettings,
    getEngineLabel,
    askCopilot,
    testConnection
  };
})(window);
