# US Concrete Slab Engineering Formulas & 50-State Pricing Index

Zero-dependency ES module implementing residential and light-commercial concrete flatwork takeoff equations aligned with **ACI 302.1R**, **ASTM C94**, and **ASTM C387**, plus a 2026 baseline concrete and flatwork labor dataset covering all 50 US states and DC.

Used as the open calculation core behind **[SlabCostPro](https://slabcostpro.com/)** (an interactive 50-state slab workbench featuring 2.5D subbase cutaway diagrams, live rebar CAD blueprints, contractor bid auditing, and client-ready PDF 1.4 export).

---

## Included Engineering Equations (`src/formulas.mjs`)

1. **`calculateSlabVolume`**: Net slab cubic feet, cubic yards, +5% / +10% waste allowance, **ASTM C94** 1/4-yard plant ticket rounding, **ASTM C387** 80-lb & 60-lb dry premix bag counts, and 10-yd³ ready-mix truck load splits.
2. **`calculateExcavationAndGravel`**: Box-out dig depth (`slab + compacted gravel + optional 2" XPS`), undisturbed bank yd³, **1.25x** loose soil swell yd³, haul spoil tonnage (`1.35 tons/bank yd³`), and `#57` crushed stone tonnage (`1.4 tons/yd³`).
3. **`calculateRebarAndMesh`**: Two-way `#4` Grade 60 rebar grid at `18"` O.C. with **10% lap splice allowance**, 20-ft stick count, rebar chair spacing (`1 / 6 ft²`), `6x6` welded wire mesh (`4x8` flat sheets), and synthetic fiber (`1.5 lb/yd³`).
4. **`calculateContractionJointGrid`**: **ACI 302.1R** max panel joint spacing (`8 ft` for `4"` slabs, `12 ft` for `6"` slabs), recommended `T/4` saw-cut depth, panel count, and total control-joint linear footage.
5. **`compareShortLoadVsBags`**: Evaluates batch-plant dispatch (`$95`) + under-4-yard short-load penalties (`$175` scaled regionally) against 80-lb bags + portable mixer rental, flagging high **cold-joint risk** above `68` hand-mixed bags.

---

## Quick Usage (Node 18+)

```js
import {
  calculateSlabVolume,
  calculateExcavationAndGravel,
  calculateRebarAndMesh,
  calculateContractionJointGrid,
  compareShortLoadVsBags,
} from './src/formulas.mjs';

const volume = calculateSlabVolume({
  lengthFt: 20,
  widthFt: 20,
  thicknessIn: 4,
  wastePercent: 10,
});

const dig = calculateExcavationAndGravel({
  areaSqFt: volume.netAreaSqFt,
  thicknessIn: 4,
  gravelDepthIn: 4,
});

const steel = calculateRebarAndMesh({
  lengthFt: 20,
  widthFt: 20,
  recommendedCubicYards: volume.recommendedCubicYards,
});

const sawCuts = calculateContractionJointGrid({
  lengthFt: 20,
  widthFt: 20,
  thicknessIn: 4,
});

const supplyCompare = compareShortLoadVsBags({
  recommendedCubicYards: volume.recommendedCubicYards,
  bags80lb: volume.bags80lb,
});

console.log({ volume, dig, steel, sawCuts, supplyCompare });
```

Run tests locally:

```bash
npm test
```

---

## Reference Benchmarks (National Baseline `1.00x`, `4,000 PSI @ $165/yd³`)

| Slab Size | Net Area | Order Ticket (+10%) | 80-lb Bags | Box-Out Dig (8") | #57 Gravel | Saw-Cut Grid (8' O.C.) |
|---|---:|---:|---:|---:|---:|---:|
| 10x10x4" Shed Pad | 100 ft² | 1.50 yd³ (Short-Load) | 62 bags | 2.47 bank / 3.09 loose yd³ | 1.7 tons | 20 lin ft (4 panels) |
| 20x20x4" Garage Apron | 400 ft² | 5.50 yd³ | 245 bags | 9.88 bank / 12.35 loose yd³ | 6.9 tons | 80 lin ft (9 panels) |
| 24x24x4" 2-Car Garage | 576 ft² | 7.75 yd³ | 352 bags | 14.22 bank / 17.78 loose yd³ | 10.0 tons | 96 lin ft (9 panels) |
| 30x40x6" Shop (10" Dig) | 1,200 ft² | 24.50 yd³ (3 trucks) | 1,100 bags | 37.04 bank / 46.30 loose yd³ | 20.7 tons | 220 lin ft (12' O.C.) |

---

## Open Datasets (`data/`) — v1.1.0

1. **`data/us-state-concrete-index-2026.csv`** (All **50 US states + District of Columbia**):
   - `state_code`, `state_name`, `region`, `cost_multiplier`, `ready_mix_4000psi_usd_per_yd3`, `baseline_4in_wiremesh_labor_usd_per_sqft`, `frost_line_in`
   - **New in v1.1.0**: `bls_47_2051_median_hourly_usd`, `bls_47_2051_mean_hourly_usd` (U.S. BLS OEWS SOC `47-2051` *Cement Masons and Concrete Finishers*, national median `$27.41/hr`, mean `$28.87/hr`), `dot_agency_ref`, `expansive_soil_risk`.
2. **`data/us-metro-concrete-index-2027.csv`** (**Top 30 US MSAs by OMB CBSA**):
   - `metro_code`, `cbsa_code`, `metro_name`, `state_code`, `sample_zip`, `cost_multiplier`, `ready_mix_4000psi_usd_per_yd3`, `bls_47_2051_median_hourly_usd`, `bls_47_2051_mean_hourly_usd`.
3. **`data/fred-ready-mix-ppi-pcu327320327320.csv`** (St. Louis Fed FRED PPI):
   - Monthly observations for `PCU327320327320` (*Producer Price Index by Industry: Ready-Mix Concrete Manufacturing*), Nov 2024 – Nov 2026 (`404.885`, **`+3.49%` YoY** vs Nov 2025 `391.247`).

Public DOT bid benchmarks (`TxDOT Item 531`, `FDOT Item 0522`, `MnDOT Item 2521`, `Caltrans`, `NYSDOT/WSDOT`, `NCDOT/ODOT`) include prevailing wages and traffic control; residential flatwork quotes normalize at roughly `0.72x–0.85x`.

For the full 2027 state-by-state pricing derivation, FRED PPI scaling (`PCU327320327320`), BLS `47-2051` labor indexation, and ACI/ASTM equations, see **[METHODOLOGY.md](./METHODOLOGY.md)**.

Interactive web tools powered by this dataset:
- **[2027 US Concrete Slab Cost Index (50 States & 30 Metros)](https://slabcostpro.com/us-concrete-slab-cost-index/)**
- **[Concrete Bag Calculator (40, 60 & 80 lb Bags, Pallets & Ready-Mix Crossover)](https://slabcostpro.com/concrete-bag-calculator/)**
- **[Quikrete vs. Sakrete Concrete Calculator & ASTM C387 PSI Comparison](https://slabcostpro.com/quikrete-vs-sakrete-calculator/)**
- **[Free Embeddable Concrete Slab Calculator Widget](https://slabcostpro.com/embed/)**
- **[SlabCostPro Full Engineering Workbench & PDF Takeoff](https://slabcostpro.com/)**

## License

MIT — see `LICENSE`.
