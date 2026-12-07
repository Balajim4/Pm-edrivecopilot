# EV Saarthi — Indian EV Policy & PM E-DRIVE Subsidy Compliance Copilot

A zero-build compliance workbench for OEMs, EV dealerships, fleet operators, and policy teams working under India's **PM E-DRIVE** scheme (Ministry of Heavy Industries, Oct 1, 2024 – Mar 31, 2028) and key State EV Policies.

## Capabilities

1. **PM E-DRIVE Subsidy & Eligibility Simulator**:
   - Models e-2W, e-3W (e-Rickshaw / e-Cart & L5 closure status), e-Trucks (N2/N3 with MoRTH scrapping requirement), e-Buses, e-Ambulances, and e-4Ws across FY 2024–25, FY 2025–26, and FY 2026–28.
   - Checks ex-factory price ceilings, OEM minimum battery warranties, PMP + testing agency certificates (`ARAI`, `iCAT`, `GARC`, `NATRAX`), one-vehicle-per-category Aadhaar deduplication, and Government-department exclusions.
   - Overlays State EV tax/subsidy rules for **Maharashtra, Delhi, Karnataka, Tamil Nadu, Gujarat, and Uttar Pradesh**.
2. **Compliance Audit Checklist & Exports**:
   - 12-point readiness checklist across PMP localization, AIS-156 / AIS-038 Rev. 2 battery safety, Aadhaar face-auth e-Voucher workflows, and state RTO alignment.
   - Exports audit memos in **Markdown** and **JSON**.
3. **Policy Copilot Chat**:
   - Works out-of-the-box with the **Built-in Deterministic Policy Engine**, or connects via BYOK to **Google Gemini** or **OpenAI-compatible / Ollama** endpoints with live calculator & audit context attached.
4. **State & Scheme Matrix**:
   - Searchable reference tables for PM E-DRIVE outlays and state EV incentives.

## Running Locally

- **Direct launch**: Open `index.html` directly in Chrome or Edge.
- **Local static server**:
  ```bash
  npx serve .
  # or
  python -m http.server 8080
  ```

> **Note:** Always verify live MHI portal volume caps, testing agency revalidations, and current state RTO notifications before issuing customer invoices.
