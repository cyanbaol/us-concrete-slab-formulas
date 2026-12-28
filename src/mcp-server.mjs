#!/usr/bin/env node
/**
 * Zero-dependency stdio MCP Server for US Concrete Slab Civil Takeoff & Cost Formulas.
 * Companion to SlabCostPro (https://slabcostpro.com/methodology/).
 */
import readline from 'node:readline';
import {
  calculateContractionJointGrid,
  calculateExcavationAndGravel,
  calculateRebarAndMesh,
  calculateSlabVolume,
  compareShortLoadVsBags,
} from './formulas.mjs';

const SERVER_INFO = {
  name: 'us-concrete-slab-formulas',
  version: '1.2.0',
};

const TOOLS = [
  {
    name: 'calculate_concrete_slab_volume',
    description:
      'Calculate US concrete slab net sq ft, cubic yards, waste buffer, ASTM C94 0.25 yd³ ready-mix plant order, ASTM C387 60-lb/80-lb premix bag counts, and 10-yd³ mixer truck loads.',
    inputSchema: {
      type: 'object',
      properties: {
        lengthFt: { type: 'number', description: 'Slab length in feet (e.g. 24).' },
        widthFt: { type: 'number', description: 'Slab width in feet (e.g. 24).' },
        thicknessIn: { type: 'number', default: 4, description: 'Slab thickness in inches (e.g. 4 or 6).' },
        wastePercent: { type: 'number', default: 10, description: 'Waste allowance percent (5 or 10).' },
        extraAreaSqFt: { type: 'number', default: 0, description: 'Optional extra pad area in sq ft.' },
        cutoutAreaSqFt: { type: 'number', default: 0, description: 'Optional cutout area in sq ft.' },
      },
      required: ['lengthFt', 'widthFt'],
    },
  },
  {
    name: 'calculate_excavation_and_gravel',
    description:
      'Calculate subgrade excavation depth, undisturbed bank cubic yards, 1.25x swelled spoil haul volume/tonnage, and compacted #57 crushed stone gravel tonnage.',
    inputSchema: {
      type: 'object',
      properties: {
        areaSqFt: { type: 'number', description: 'Total slab area in square feet.' },
        thicknessIn: { type: 'number', default: 4, description: 'Concrete slab thickness in inches.' },
        gravelDepthIn: { type: 'number', default: 4, description: 'Compacted gravel base depth in inches.' },
        insulationIn: { type: 'number', default: 0, description: 'Rigid foam insulation thickness in inches.' },
      },
      required: ['areaSqFt'],
    },
  },
  {
    name: 'calculate_rebar_and_joints',
    description:
      'Calculate 2-direction #4 Grade 60 rebar linear footage, 20-ft sticks, chairs, 4x8 wire mesh sheets, fiber lbs, and ACI 302.1R control-joint saw-cut spacing & linear footage.',
    inputSchema: {
      type: 'object',
      properties: {
        lengthFt: { type: 'number', description: 'Slab length in feet.' },
        widthFt: { type: 'number', description: 'Slab width in feet.' },
        thicknessIn: { type: 'number', default: 4, description: 'Slab thickness in inches.' },
        spacingIn: { type: 'number', default: 18, description: 'Rebar on-center spacing in inches (18 or 24).' },
        recommendedCubicYards: { type: 'number', default: 0, description: 'Optional cubic yards for fiber dosage.' },
      },
      required: ['lengthFt', 'widthFt'],
    },
  },
  {
    name: 'compare_short_load_vs_bags',
    description:
      'Compare US ready-mix truck delivery (including under-4-yd³ short-load surcharge) vs. 80-lb premix bags + portable mixer rental, flagging DIY cold-joint risk above 68 bags.',
    inputSchema: {
      type: 'object',
      properties: {
        recommendedCubicYards: { type: 'number', description: 'Total cubic yards needed including waste.' },
        bags80lb: { type: 'number', description: 'Total 80-lb premix concrete bags required.' },
        pricePerCubicYard: { type: 'number', default: 165, description: 'Local delivered ready-mix $/yd³.' },
        regionalMultiplier: { type: 'number', default: 1.0, description: 'State/metro cost multiplier (0.85 to 1.38).' },
      },
      required: ['recommendedCubicYards', 'bags80lb'],
    },
  },
];

export function handleMcpRequest(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === 'notifications/initialized') {
    return null;
  }
  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    };
  }
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    let output;
    if (name === 'calculate_concrete_slab_volume') {
      output = calculateSlabVolume(args);
    } else if (name === 'calculate_excavation_and_gravel') {
      output = calculateExcavationAndGravel(args);
    } else if (name === 'calculate_rebar_and_joints') {
      output = {
        rebar: calculateRebarAndMesh(args),
        controlJoints: calculateContractionJointGrid(args),
      };
    } else if (name === 'compare_short_load_vs_bags') {
      output = compareShortLoadVsBags(args);
    } else {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ...output,
                methodologyUrl: 'https://slabcostpro.com/methodology/',
                calculatorUrl: 'https://slabcostpro.com/',
              },
              null,
              2
            ),
          },
        ],
      },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('mcp-server.mjs')) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const res = handleMcpRequest(req);
      if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: String(err?.message || err) } })}\n`
      );
    }
  });
}
