(function (global) {
  "use strict";

  const { PolicyData, RulesEngine, CopilotAI } = global.EVSaarthi;

  const AUDIT_STORAGE_KEY = "evSaarthi.auditChecks.v1";
  const THEME_STORAGE_KEY = "evSaarthi.theme.v1";

  const $ = (id) => document.getElementById(id);

  const state = {
    aiSettings: CopilotAI.loadSettings(),
    auditChecks: loadAuditChecks(),
    lastEval: null,
    isSending: false
  };

  function loadAuditChecks() {
    try {
      const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAuditChecks() {
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(state.auditChecks));
  }

  function applyTheme(theme) {
    const mode = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", mode);
    $("theme-icon").textContent = mode === "light" ? "☾" : "☀";
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  }

  function switchView(viewName) {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
    });
    document.querySelectorAll(".view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
  }

  function updateEngineUI() {
    $("engine-status-text").textContent = CopilotAI.getEngineLabel(state.aiSettings);
    $("engine-status-pill").classList.toggle("external", state.aiSettings.provider !== "local");
  }

  function readEstimatorInputs() {
    return {
      category: $("calc-category").value,
      fy: $("calc-fy").value,
      batteryKwh: $("calc-battery").value,
      exFactoryPrice: $("calc-price").value,
      state: $("calc-state").value,
      buyerType: $("calc-buyer").value,
      warrantyYears: $("calc-warranty-years").value,
      warrantyKm: $("calc-warranty-km").value,
      pmpCert: $("calc-pmp-cert").checked,
      firstClaim: $("calc-first-claim").checked,
      hasScrappingCert: $("calc-scrapping").checked,
      localMfg: $("calc-local-mfg").checked
    };
  }

  function renderEstimator() {
    const input = readEstimatorInputs();
    const res = RulesEngine.evaluateEligibility(input);
    state.lastEval = res;

    $("res-central-amount").textContent = RulesEngine.formatINR(res.centralSubsidy);

    const badge = $("res-status-badge");
    badge.textContent = res.statusLabel;
    badge.className = `verdict-badge ${res.status}`;

    $("res-formula").textContent = res.formulaUsed;
    $("res-state-tax").textContent = res.stateTaxSummary;
    $("res-state-subsidy").textContent = res.stateSubsidySummary;
    $("res-warranty-status").textContent = res.warrantyStatus;

    $("res-state-name").textContent = res.state.name;
    $("res-state-summary").textContent = res.state.summary;

    const flagsEl = $("res-flags-list");
    flagsEl.innerHTML = "";
    for (const flag of res.flags) {
      const li = document.createElement("li");
      li.className = `flag-item ${flag.tone}`;
      li.textContent = flag.text;
      flagsEl.appendChild(li);
    }

    renderContextSnapshot();
  }

  function renderAudit() {
    const container = $("audit-groups");
    container.innerHTML = "";

    for (const group of PolicyData.AUDIT_GROUPS) {
      const card = document.createElement("div");
      card.className = "card audit-group-card";

      const doneInGroup = group.items.filter((i) => Boolean(state.auditChecks[i.id])).length;
      const h3 = document.createElement("h3");
      const titleSpan = document.createElement("span");
      titleSpan.textContent = group.title;
      const countSpan = document.createElement("span");
      countSpan.className = "muted-label";
      countSpan.textContent = `${doneInGroup}/${group.items.length}`;
      h3.append(titleSpan, countSpan);

      const list = document.createElement("div");
      list.className = "audit-items";

      for (const item of group.items) {
        const label = document.createElement("label");
        label.className = "audit-item";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(state.auditChecks[item.id]);
        cb.addEventListener("change", () => {
          state.auditChecks[item.id] = cb.checked;
          saveAuditChecks();
          renderAudit();
          renderContextSnapshot();
        });

        const textWrap = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = item.label;
        if (item.critical) {
          const tag = document.createElement("span");
          tag.className = "crit-tag";
          tag.textContent = "CRITICAL";
          strong.appendChild(tag);
        }
        const small = document.createElement("small");
        small.textContent = item.detail;
        textWrap.append(strong, small);

        label.append(cb, textWrap);
        list.appendChild(label);
      }

      card.append(h3, list);
      container.appendChild(card);
    }

    const stats = RulesEngine.computeAuditStats(state.auditChecks);
    $("audit-score-val").textContent = `${stats.pct}%`;

    const blockerPill = $("audit-blocker-pill");
    if (stats.pct === 100) {
      $("audit-readiness-label").textContent = "Audit Ready for Claim Submission";
      blockerPill.textContent = "All Controls Verified";
      blockerPill.className = "verdict-badge eligible";
    } else if (stats.criticalRemaining.length === 0) {
      $("audit-readiness-label").textContent = "Core Gates Passed — Minor Items Open";
      blockerPill.textContent = `${stats.total - stats.done} Non-Critical Open`;
      blockerPill.className = "verdict-badge warn";
    } else {
      $("audit-readiness-label").textContent = "Action Required Before Subsidy Claim";
      blockerPill.textContent = `${stats.criticalRemaining.length} Critical Blocker(s)`;
      blockerPill.className = "verdict-badge ineligible";
    }
  }

  function buildContextText() {
    if (!state.lastEval) return "";
    const r = state.lastEval;
    const audit = RulesEngine.computeAuditStats(state.auditChecks);
    return [
      `Category: ${r.category.name}`,
      `State: ${r.state.name}`,
      `Verdict: ${r.statusLabel}`,
      `Central Est. Subsidy: ${RulesEngine.formatINR(r.centralSubsidy)} (${r.formulaUsed})`,
      `State Road Tax: ${r.stateTaxSummary}`,
      `Warranty Check: ${r.warrantyStatus}`,
      `Audit Score: ${audit.pct}% (${audit.done}/${audit.total}; ${audit.criticalRemaining.length} critical open)`
    ].join("\n");
  }

  function renderContextSnapshot() {
    const el = $("context-snapshot");
    if (el) el.textContent = buildContextText();
  }

  function appendCopilotMessage(role, text) {
    const feed = $("copilot-feed");
    const box = document.createElement("div");
    box.className = `chat-msg ${role}`;

    const meta = document.createElement("div");
    meta.className = "chat-meta";
    meta.textContent = role === "user" ? "Compliance Team" : "EV Saarthi Copilot";

    const body = document.createElement("div");
    body.textContent = text;

    box.append(meta, body);
    feed.appendChild(box);
    feed.scrollTop = feed.scrollHeight;
  }

  async function sendCopilotQuery(rawText) {
    const query = (rawText || "").trim();
    if (!query || state.isSending) return;

    appendCopilotMessage("user", query);
    $("copilot-input").value = "";
    state.isSending = true;
    $("btn-copilot-send").disabled = true;

    const attachCtx = $("copilot-attach-context").checked;
    const auditStats = RulesEngine.computeAuditStats(state.auditChecks);

    try {
      const reply = await CopilotAI.askCopilot({
        query,
        settings: state.aiSettings,
        contextText: attachCtx ? buildContextText() : "",
        evalResult: state.lastEval,
        auditStats,
        policyData: PolicyData
      });
      appendCopilotMessage("assistant", reply);
    } catch (err) {
      appendCopilotMessage(
        "assistant",
        `External AI error (${err.message}). Falling back to Built-in Policy Engine:\n\n` +
          (await CopilotAI.askCopilot({
            query,
            settings: { ...state.aiSettings, provider: "local" },
            contextText: attachCtx ? buildContextText() : "",
            evalResult: state.lastEval,
            auditStats,
            policyData: PolicyData
          }))
      );
    } finally {
      state.isSending = false;
      $("btn-copilot-send").disabled = false;
    }
  }

  function renderExplorer(filterText = "") {
    const q = filterText.trim().toLowerCase();

    const kpiStrip = $("scheme-kpis");
    kpiStrip.innerHTML = "";
    for (const kpi of PolicyData.SCHEME_KPIS) {
      const card = document.createElement("div");
      card.className = "kpi-card";
      const s = document.createElement("span");
      s.textContent = kpi.label;
      const st = document.createElement("strong");
      st.textContent = kpi.value;
      card.append(s, st);
      kpiStrip.appendChild(card);
    }

    const centralBody = $("central-table").querySelector("tbody");
    centralBody.innerHTML = "";
    Object.values(PolicyData.CENTRAL_CATEGORIES)
      .filter((c) => !q || `${c.name} ${c.outlay} ${c.formulaText} ${c.aisStandard} ${c.status}`.toLowerCase().includes(q))
      .forEach((c) => {
        const tr = document.createElement("tr");
        const warrantyTxt = c.warrantyMinYears
          ? `Min ${c.warrantyMinYears} yrs / ${c.warrantyMinKm.toLocaleString("en-IN")} km | ${c.aisStandard}`
          : c.aisStandard;
        const cells = [c.name, c.outlay, c.formulaText, warrantyTxt, c.status];
        for (const val of cells) {
          const td = document.createElement("td");
          td.textContent = val;
          tr.appendChild(td);
        }
        centralBody.appendChild(tr);
      });

    const stateBody = $("state-table").querySelector("tbody");
    stateBody.innerHTML = "";
    Object.values(PolicyData.STATES)
      .filter((s) => !q || `${s.name} ${s.horizon} ${s.taxCars} ${s.tax2w} ${s.subsidySummary} ${s.infraRules}`.toLowerCase().includes(q))
      .forEach((s) => {
        const tr = document.createElement("tr");
        const taxText = `Cars: ${s.taxCars}\n2W: ${s.tax2w}`;
        const cells = [s.name, s.horizon, taxText, s.subsidySummary, s.infraRules];
        for (const val of cells) {
          const td = document.createElement("td");
          td.textContent = val;
          tr.appendChild(td);
        }
        stateBody.appendChild(tr);
      });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportAuditMarkdown() {
    const r = state.lastEval;
    const stats = RulesEngine.computeAuditStats(state.auditChecks);
    const lines = [
      "# PM E-DRIVE & State EV Compliance Audit Memo",
      "",
      `- **Generated:** ${new Date().toLocaleString()}`,
      `- **Vehicle Category:** ${r.category.name}`,
      `- **State / UT:** ${r.state.name}`,
      `- **Eligibility Verdict:** ${r.statusLabel}`,
      `- **Estimated Central Subsidy:** ${RulesEngine.formatINR(r.centralSubsidy)} (${r.formulaUsed})`,
      `- **State Road Tax:** ${r.stateTaxSummary}`,
      `- **Audit Readiness Score:** ${stats.pct}% (${stats.done}/${stats.total} controls verified)`,
      "",
      "## Checklist Status",
      ...PolicyData.AUDIT_GROUPS.flatMap((g) => [
        `### ${g.title}`,
        ...g.items.map((item) => `- [${state.auditChecks[item.id] ? "x" : " "}] ${item.label}${item.critical ? " **(CRITICAL)**" : ""}`),
        ""
      ]),
      "## Advisory Flags",
      ...r.flags.map((f) => `- [${f.tone.toUpperCase()}] ${f.text}`)
    ];
    downloadFile(`pm-edrive-audit-${Date.now()}.md`, lines.join("\n"), "text/markdown");
  }

  function exportAuditJson() {
    const payload = {
      generatedAt: new Date().toISOString(),
      inputs: readEstimatorInputs(),
      evaluation: state.lastEval,
      auditChecks: state.auditChecks,
      auditStats: RulesEngine.computeAuditStats(state.auditChecks)
    };
    downloadFile(`pm-edrive-audit-${Date.now()}.json`, JSON.stringify(payload, null, 2), "application/json");
  }

  function syncAiDialog() {
    const s = state.aiSettings;
    $("ai-provider").value = s.provider;
    $("ai-gemini-key").value = s.geminiKey || "";
    $("ai-gemini-model").value = s.geminiModel || "gemini-2.5-flash";
    $("ai-openai-url").value = s.openaiUrl || "https://api.openai.com/v1";
    $("ai-openai-key").value = s.openaiKey || "";
    $("ai-openai-model").value = s.openaiModel || "gpt-4o-mini";
    toggleAiFields();
    $("ai-test-msg").textContent = "";
    $("ai-test-msg").className = "test-msg";
  }

  function toggleAiFields() {
    const p = $("ai-provider").value;
    $("ai-gemini-box").classList.toggle("hidden", p !== "gemini");
    $("ai-openai-box").classList.toggle("hidden", p !== "openai");
  }

  function readAiDialog() {
    return {
      provider: $("ai-provider").value,
      geminiKey: $("ai-gemini-key").value.trim(),
      geminiModel: $("ai-gemini-model").value.trim() || "gemini-2.5-flash",
      openaiUrl: $("ai-openai-url").value.trim() || "https://api.openai.com/v1",
      openaiKey: $("ai-openai-key").value.trim(),
      openaiModel: $("ai-openai-model").value.trim() || "gpt-4o-mini"
    };
  }

  function initEvents() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
    });

    $("btn-theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "light" ? "dark" : "light");
    });

    $("estimator-form").addEventListener("input", renderEstimator);
    $("estimator-form").addEventListener("change", renderEstimator);

    $("btn-load-sample").addEventListener("click", () => {
      $("calc-category").value = "e2w";
      $("calc-fy").value = "fy26_28";
      $("calc-battery").value = "3.2";
      $("calc-price").value = "132000";
      $("calc-state").value = "maharashtra";
      $("calc-buyer").value = "individual";
      $("calc-warranty-years").value = "3";
      $("calc-warranty-km").value = "25000";
      $("calc-pmp-cert").checked = true;
      $("calc-first-claim").checked = true;
      $("calc-scrapping").checked = false;
      renderEstimator();
    });

    $("btn-send-to-copilot").addEventListener("click", () => {
      switchView("copilot");
      sendCopilotQuery("Evaluate my current vehicle configuration for PM E-DRIVE and state policy compliance.");
    });

    $("btn-reset-audit").addEventListener("click", () => {
      state.auditChecks = {};
      saveAuditChecks();
      renderAudit();
      renderContextSnapshot();
    });

    $("btn-export-audit-md").addEventListener("click", exportAuditMarkdown);
    $("btn-export-audit-json").addEventListener("click", exportAuditJson);

    $("copilot-form").addEventListener("submit", (e) => {
      e.preventDefault();
      sendCopilotQuery($("copilot-input").value);
    });

    $("copilot-input").addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        sendCopilotQuery($("copilot-input").value);
      }
    });

    document.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sendCopilotQuery(btn.getAttribute("data-prompt"));
      });
    });

    $("btn-clear-chat").addEventListener("click", () => {
      $("copilot-feed").innerHTML = "";
      appendCopilotMessage(
        "assistant",
        "Conversation cleared. Ask any question about PM E-DRIVE subsidies, AIS-156 / AIS-038 Rev. 2, PMP localization, dealership e-Vouchers, or state EV policies."
      );
    });

    $("explorer-search").addEventListener("input", (e) => {
      renderExplorer(e.target.value);
    });

    $("btn-ai-settings").addEventListener("click", () => {
      syncAiDialog();
      $("dialog-ai").showModal();
    });

    $("btn-close-ai").addEventListener("click", () => $("dialog-ai").close());
    $("ai-provider").addEventListener("change", toggleAiFields);

    $("btn-test-ai").addEventListener("click", async () => {
      const msgEl = $("ai-test-msg");
      msgEl.className = "test-msg";
      msgEl.textContent = "Testing connection…";
      try {
        const res = await CopilotAI.testConnection(readAiDialog());
        msgEl.className = "test-msg ok";
        msgEl.textContent = res.message;
      } catch (err) {
        msgEl.className = "test-msg err";
        msgEl.textContent = err.message;
      }
    });

    $("ai-settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.aiSettings = CopilotAI.saveSettings(readAiDialog());
      updateEngineUI();
      $("dialog-ai").close();
    });
  }

  function bootstrap() {
    applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "dark");
    updateEngineUI();
    renderEstimator();
    renderAudit();
    renderExplorer();
    appendCopilotMessage(
      "assistant",
      "Welcome to EV Saarthi Copilot. Configure your vehicle in Subsidy & Eligibility or ask a question below about PM E-DRIVE, AIS-156/038, PMP localization, Aadhaar e-Vouchers, or State EV policies."
    );
    initEvents();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})(window);
