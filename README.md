# US Concrete Slab Formulas MCP Server (`us-concrete-slab-formulas`)

Zero-dependency local **Model Context Protocol (MCP)** server over **stdio (JSON-RPC 2.0)** for residential and light-commercial concrete flatwork quantity takeoffs and cost engineering aligned with **ACI 302.1R**, **ASTM C94**, and **ASTM C387**, bundled with 50-state and 30-metro US pricing datasets.

Powered by the open calculation core behind **[SlabCostPro](https://slabcostpro.com/)** — an interactive 50-state concrete slab workbench with 2.5D subbase cutaway diagrams, live rebar CAD blueprints, contractor bid auditing, and client-ready PDF 1.4 export:
- **[SlabCostPro Engineering Workbench & PDF Takeoff](https://slabcostpro.com/)**
- **[Formulas, ACI/ASTM Basis & Methodology](https://slabcostpro.com/methodology/)**
- **[2027 US Concrete Slab Cost Index (50 States & 30 Metros)](https://slabcostpro.com/us-concrete-slab-cost-index/)**
- **[Concrete Bag Calculator (40, 60 & 80 lb Bags & Ready-Mix Crossover)](https://slabcostpro.com/concrete-bag-calculator/)**
- **[Quikrete vs. Sakrete Concrete Calculator](https://slabcostpro.com/quikrete-vs-sakrete-calculator/)**
- **[Free Embeddable Concrete Slab Calculator Widget](https://slabcostpro.com/embed/)**

---

## Exposed MCP Tools (`src/mcp-server.mjs`)

The server implements MCP protocol version `2024-11-05` over newline-delimited **stdio JSON-RPC 2.0** (`initialize`, `notifications/initialized`, `tools/list`, `tools/call`) with zero external runtime dependencies.

| Tool | Purpose | Key Inputs |
|---|---|---|
| `calculate_concrete_slab_volume` | Computes net slab sq ft, cubic yards, waste buffer, **ASTM C94** `0.25 yd³` batch-plant order ticket rounding, **ASTM C387** 60-lb / 80-lb premix bag counts, and 10-yd³ mixer truck loads. | `lengthFt`, `widthFt`, `thicknessIn` (default `4`), `wastePercent` (`5`/`10`), `extraAreaSqFt`, `cutoutAreaSqFt` |
| `calculate_excavation_and_gravel` | Computes subgrade box-out dig depth, undisturbed bank yd³, `1.25x` swelled loose spoil haul volume/tonnage, and compacted `#57` crushed stone gravel tonnage. | `areaSqFt`, `thicknessIn`, `gravelDepthIn`, `insulationIn` |
| `calculate_rebar_and_joints` | Computes two-way `#4` Grade 60 rebar linear footage (`18"`/`24"` O.C. + 10% lap splice), 20-ft sticks, chairs, `4x8` wire mesh sheets, synthetic fiber lbs, and **ACI 302.1R** control-joint saw-cut spacing & linear footage. | `lengthFt`, `widthFt`, `thicknessIn`, `spacingIn`, `recommendedCubicYards` |
| `compare_short_load_vs_bags` | Compares US ready-mix delivery (including dispatch & under-4-yd³ short-load surcharge) against 80-lb premix bags + portable mixer rental, flagging DIY cold-joint risk above 68 bags. | `recommendedCubicYards`, `bags80lb`, `pricePerCubicYard`, `regionalMultiplier` |

---

## Quick Start (MCP stdio Server · Node 18+)

```bash
git clone https://github.com/cyanbaol/us-concrete-slab-formulas.git
cd us-concrete-slab-formulas
npm test
npm start
# or directly:
node src/mcp-server.mjs
```

### Claude Desktop / Cursor / Windsurf / LobeHub MCP Configuration

```json
{
  "mcpServers": {
    "us-concrete-slab-formulas": {
      "command": "node",
      "args": ["/absolute/path/to/us-concrete-slab-formulas/src/mcp-server.mjs"]
    }
  }
}
```

### Docker (`Dockerfile` included)

```bash
docker build -t us-concrete-slab-formulas-mcp .
docker run -i --rm us-concrete-slab-formulas-mcp
```

### Verify stdio JSON-RPC Manually

```bash
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n' | node src/mcp-server.mjs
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

## Open Datasets (`data/`) & Direct ES Module Library (`src/formulas.mjs`)

In addition to the stdio MCP server (`src/mcp-server.mjs`), the underlying pure ES module functions (`src/formulas.mjs`) and public US construction datasets (`data/`) are included in the repository:

1. **`data/us-state-concrete-index-2026.csv`** — All **50 US states + DC** (`cost_multiplier`, `ready_mix_4000psi_usd_per_yd3`, `baseline_4in_wiremesh_labor_usd_per_sqft`, `frost_line_in`, U.S. BLS OEWS SOC `47-2051` median/mean wages, `dot_agency_ref`, `expansive_soil_risk`).
2. **`data/us-metro-concrete-index-2027.csv`** — **Top 30 US MSAs** by OMB CBSA (`metro_code`, `cbsa_code`, `sample_zip`, `ready_mix_4000psi_usd_per_yd3`, BLS `47-2051` wages).
3. **`data/fred-ready-mix-ppi-pcu327320327320.csv`** — St. Louis Fed FRED PPI `PCU327320327320` (*Ready-Mix Concrete Manufacturing*, Nov 2024 – Nov 2026).

See **[METHODOLOGY.md](./METHODOLOGY.md)** for full equation derivations and data sources.

```js
import { calculateSlabVolume, calculateExcavationAndGravel } from './src/formulas.mjs';

const volume = calculateSlabVolume({ lengthFt: 24, widthFt: 24, thicknessIn: 4, wastePercent: 10 });
const dig = calculateExcavationAndGravel({ areaSqFt: volume.netAreaSqFt, thicknessIn: 4, gravelDepthIn: 4 });
```

## Privacy & Security

- Runs **100% locally** over MCP stdio with zero network calls and zero external npm runtime dependencies.

## License

MIT — see [LICENSE](./LICENSE).
