# 2027 US Concrete Slab Pricing & Engineering Methodology

This document explains how **[SlabCostPro](https://slabcostpro.com/)** and the open-source **`us-concrete-slab-formulas`** dataset derive 2027 regional ready-mix concrete unit rates, 50-state and Top-30-MSA flatwork labor benchmarks, and residential/light-commercial takeoff quantities.

Interactive calculators powered by this methodology:
- **[SlabCostPro 50-State Concrete Slab Calculator](https://slabcostpro.com/)**
- **[2027 US Concrete Slab Cost Index (50 States & 30 Metros)](https://slabcostpro.com/us-concrete-slab-cost-index/)**
- **[20x20 Concrete Slab Cost Breakdown](https://slabcostpro.com/20x20-concrete-slab-cost/)**
- **[24x24 Garage Slab Cost Breakdown](https://slabcostpro.com/24x24-concrete-slab-cost/)**
- **[30x40 Shop Slab Cost Breakdown](https://slabcostpro.com/30x40-concrete-slab-cost/)**

---

## 1. Macro Inflation Anchor — Ready-Mix Concrete PPI (FRED `PCU327320327320`)

National ready-mix concrete material benchmarks are indexed against the Federal Reserve Economic Data (FRED) Producer Price Index for **Ready-Mix Concrete Manufacturing (`PCU327320327320`)**, stored in [`data/fred-ready-mix-ppi-pcu327320327320.csv`](./data/fred-ready-mix-ppi-pcu327320327320.csv).

| Observation Window | FRED `PCU327320327320` | Change | Modeling Impact |
|---|---:|---:|---|
| Nov 2024 | 382.104 | Baseline | Q4 2024 residential reference |
| Nov 2025 | 391.247 | +2.39% YoY | 2026 baseline index calibration |
| Nov 2026 | 404.885 | **+3.49% YoY** | **2027 baseline (`1.00x` = `$165 / yd³` for 4,000 PSI)** |

Strength-grade differentials are scaled proportionally from the regional 4,000 PSI baseline:
- **3,000 PSI**: `0.94×` (light patio/walkway where freeze-thaw is minimal)
- **3,500 PSI**: `0.97×` (mild-climate light residential)
- **4,000 PSI**: `1.00×` (standard driveway, garage, and freeze-thaw air-entrained baseline)
- **5,000 PSI**: `1.12×` (heavy shop, RV pad, or industrial forklift load)

---

## 2. 50-State + DC & Top-30-MSA Regional Labor Calibration (BLS OEWS `47-2051`)

Flatwork installation labor (forming, pouring, bull-floating, brooming/troweling, and control-joint saw-cutting) is anchored to the U.S. Bureau of Labor Statistics (BLS) Occupational Employment and Wage Statistics for **SOC `47-2051` (*Cement Masons and Concrete Finishers*)**:

- **National Baseline**: Median `$27.41/hr`, Mean `$28.87/hr` → Residential turnkey crew labor baseline **`$4.34 / sq ft`** (`1.00x`, 4" broom-finished slab with welded wire mesh).
- **State-Level Scaling** ([`data/us-state-concrete-index-2026.csv`](./data/us-state-concrete-index-2026.csv)): Combines state BLS `47-2051` median/mean hourly wages, aggregate haul distance, batch-plant density, and regional overhead multipliers across all **50 states + District of Columbia** (ranging from `0.85x` in Mississippi at `$150/yd³` & `$3.69/ft²` labor up to `1.34x` in Alaska at `$215/yd³` & `$5.82/ft²` labor).
- **Metro-Level Scaling** ([`data/us-metro-concrete-index-2027.csv`](./data/us-metro-concrete-index-2027.csv)): Refines the **Top 30 OMB CBSA metropolitan areas** where urban haul congestion, union prevailing wages, and quarry distance diverge from statewide averages (e.g., San Francisco `1.38x` / `$210/yd³`, NYC `1.34x` / `$204/yd³`, Seattle `1.31x` / `$198/yd³`, Chicago `1.18x` / `$182/yd³`, Houston `0.93x` / `$160/yd³`).

### State DOT Bid Normalization Factor

Public state Department of Transportation unit-bid tabulations (`TxDOT Item 531`, `FDOT Item 0522`, `MnDOT Item 2521`, `Caltrans`, `NYSDOT`, `WSDOT`, `NCDOT`, `ODOT`) are cross-checked as upper-bound validation anchors. Because DOT civil bids incorporate Davis-Bacon prevailing wages, traffic control, mobilization bonds, and state inspection overhead, private residential flatwork quotes typically normalize at **`0.72× – 0.85×`** of DOT bid unit prices.

---

## 3. Takeoff & Engineering Formulas (`src/formulas.mjs`)

Every line item in SlabCostPro is deterministic and reproducible from `src/formulas.mjs`:

1. **Concrete Volume & ASTM C94 Plant Ticket Rounding**:
   $$\text{Raw Volume (yd}^3) = \frac{L \times W \times (T / 12)}{27}$$
   $$\text{Order Ticket (yd}^3) = \frac{\lceil \text{Raw Volume} \times (1 + \text{Waste\%}) \times 4 \rceil}{4}$$
   Batch plants bill in **0.25 yd³** increments (`ASTM C94`). Default waste is `10%` to absorb subgrade depth variance and chute holdback.

2. **Short-Load Dispatch Threshold (`< 4.00 yd³`) vs. ASTM C387 Bagged Premix**:
   - Deliveries below `4.00 yd³` incur a regionalized short-load surcharge (`$175 × multiplier`) plus standard plant dispatch (`$95`).
   - Bagged premix yields `0.60 ft³` per `80-lb` bag (`45 bags / yd³`) and `0.45 ft³` per `60-lb` bag (`60 bags / yd³`). Hand-mixing above **`68` × 80-lb bags** triggers a **cold-joint risk** warning.

3. **Box-Out Excavation, Soil Swell & `#57` Crushed Stone Subbase**:
   - Dig depth = `slab thickness + compacted gravel depth + optional 2" XPS insulation`.
   - Undisturbed bank volume expands by **`1.25×`** when excavated loose (`1.35 tons / bank yd³` haul weight).
   - Compacted `#57` angular crushed stone is estimated at **`1.40 tons / yd³`**.

4. **Reinforcement & ACI 302.1R Contraction Joints**:
   - **#4 Grade 60 Rebar** at `18"` O.C. both ways includes **`10%` lap-splice allowance** (`20-ft` sticks) and chairs at `1 / 6 ft²`.
   - **Control Joints (ACI 302.1R)**: Saw-cut depth `T / 4` (minimum `1.0"` for `4"` slabs, `1.5"` for `6"` slabs), maximum panel spacing `24–30 × T` (`8 ft` O.C. for `4"` slabs; `12 ft` O.C. for `6"` slabs).

5. **Frost-Line & Expansive-Soil Compliance Flags**:
   - Northern frost-line depths (`36"`–`60"`) trigger **air-entrained concrete (`5%–7%`)** and thickened-edge / frost-protected footing reminders.
   - High expansive-clay states (`TX`, `CO`, `AL`, `LA`, `MS`, `OK`, `KS`, `MO`, `MT`, `ND`, `SD`, `WY`) flag subgrade stabilization and rebar over light wire mesh.

---

## 4. Regional Snapshot (2027 Selected Benchmarks — 20×20×4" Slab, 400 ft²)

| Market | Multiplier | 4,000 PSI Ready-Mix | BLS `47-2051` Median | Est. Pro Labor / ft² | Frost Line |
|---|---:|---:|---:|---:|---:|
| San Francisco MSA (CA) | `1.38×` | `$210 / yd³` | `$36.53 / hr` | `$5.99` | `6"` |
| New York MSA (NY) | `1.34×` | `$204 / yd³` | `$31.57 / hr` | `$5.82` | `48"` |
| Seattle MSA (WA) | `1.31×` | `$198 / yd³` | `$38.88 / hr` | `$5.69` | `18"` |
| Chicago MSA (IL) | `1.18×` | `$182 / yd³` | `$38.95 / hr` | `$5.12` | `42"` |
| Denver MSA (CO) | `1.10×` | `$178 / yd³` | `$29.87 / hr` | `$4.77` | `36"` |
| **US National Baseline** | **`1.00×`** | **`$165 / yd³`** | **`$27.41 / hr`** | **`$4.34`** | Varies |
| Florida Statewide (FL) | `0.96×` | `$162 / yd³` | `$23.40 / hr` | `$4.17` | `0"` |
| Dallas–Fort Worth MSA (TX) | `0.95×` | `$162 / yd³` | `$23.45 / hr` | `$4.12` | `6"` |
| Houston MSA (TX) | `0.93×` | `$160 / yd³` | `$22.40 / hr` | `$4.04` | `6"` |
| Mississippi Statewide (MS) | `0.85×` | `$150 / yd³` | `$21.14 / hr` | `$3.69` | `6"` |

---

## 5. Non-Binding Estimate Disclaimer & Verification

All outputs from `us-concrete-slab-formulas` and [SlabCostPro](https://slabcostpro.com/) are **estimates only for informational and budgeting purposes** — not professional structural engineering advice or binding contractor pricing. Actual turnkey bids vary with pump-truck reach, tree/root tear-out, haul dump fees, steep-slope grading, local permit schedules, and winter heating surcharges. Verify footing depth, reinforcement, and soil bearing requirements with a licensed local engineer and building inspector before pouring.
