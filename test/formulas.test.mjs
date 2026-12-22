import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateContractionJointGrid,
  calculateExcavationAndGravel,
  calculateRebarAndMesh,
  calculateSlabVolume,
  compareShortLoadVsBags,
} from '../src/formulas.mjs';

test('10x10x4 slab triggers under-4-yard short-load and compares bags vs ready-mix', () => {
  const vol = calculateSlabVolume({ lengthFt: 10, widthFt: 10, thicknessIn: 4, wastePercent: 10 });
  assert.equal(vol.netAreaSqFt, 100);
  assert.equal(vol.exactCubicYards, 1.23);
  assert.equal(vol.recommendedCubicYards, 1.36);
  assert.equal(vol.quarterYardTicketOrder, 1.5);
  assert.equal(vol.bags80lb, 62);

  const cmp = compareShortLoadVsBags({
    recommendedCubicYards: vol.recommendedCubicYards,
    bags80lb: vol.bags80lb,
    pricePerCubicYard: 165,
  });
  assert.equal(cmp.hasShortLoadFee, true);
  assert.equal(cmp.shortLoadFee, 175);
  assert.equal(cmp.hasColdJointDiyRisk, false);
});

test('20x20x4 slab box-out excavation, #57 gravel, and ACI 302.1R saw-cut layout', () => {
  const vol = calculateSlabVolume({ lengthFt: 20, widthFt: 20, thicknessIn: 4, wastePercent: 10 });
  assert.equal(vol.netAreaSqFt, 400);
  assert.equal(vol.quarterYardTicketOrder, 5.5);

  const dig = calculateExcavationAndGravel({ areaSqFt: vol.netAreaSqFt, thicknessIn: 4, gravelDepthIn: 4 });
  assert.equal(dig.excavationDepthIn, 8);
  assert.equal(dig.excavationBankCubicYards, 9.88);
  assert.equal(dig.excavationLooseCubicYards, 12.35);
  assert.equal(dig.gravelTons, 6.9);

  const joints = calculateContractionJointGrid({ lengthFt: 20, widthFt: 20, thicknessIn: 4 });
  assert.equal(joints.maxSpacingFt, 8);
  assert.equal(joints.cutDepthIn, 1);
  assert.equal(joints.cols, 3);
  assert.equal(joints.rows, 3);
  assert.equal(joints.controlJointLinearFt, 80);
});

test('24x24x6 heavy garage slab rebar grid, 12-ft saw-cut spacing, and cold-joint risk', () => {
  const vol = calculateSlabVolume({ lengthFt: 24, widthFt: 24, thicknessIn: 6, wastePercent: 10 });
  assert.equal(vol.netAreaSqFt, 576);
  assert.equal(vol.recommendedCubicYards, 11.73);
  assert.equal(vol.mixerTruckLoads, 2);

  const rebar = calculateRebarAndMesh({
    lengthFt: 24,
    widthFt: 24,
    recommendedCubicYards: vol.recommendedCubicYards,
    spacingIn: 18,
  });
  assert.equal(rebar.rebarLinearFeet, 898);
  assert.equal(rebar.rebarSticks20ft, 45);
  assert.equal(rebar.rebarChairsCount, 96);

  const joints = calculateContractionJointGrid({ lengthFt: 24, widthFt: 24, thicknessIn: 6 });
  assert.equal(joints.maxSpacingFt, 12);
  assert.equal(joints.cutDepthIn, 1.5);
  assert.equal(joints.panelCount, 4);

  const cmp = compareShortLoadVsBags({
    recommendedCubicYards: vol.recommendedCubicYards,
    bags80lb: vol.bags80lb,
  });
  assert.equal(cmp.hasShortLoadFee, false);
  assert.equal(cmp.hasColdJointDiyRisk, true);
});

test('v1.1.0 public BLS 47-2051 state, 30-metro, and FRED PPI CSV datasets are valid', () => {
  const dataDir = path.resolve(import.meta.dirname, '..', 'data');
  const stateRows = fs.readFileSync(path.join(dataDir, 'us-state-concrete-index-2026.csv'), 'utf8').trim().split(/\r?\n/);
  assert.equal(stateRows.length, 52, 'Expected header + 51 jurisdictions');
  assert.ok(stateRows[0].includes('bls_47_2051_median_hourly_usd'));
  assert.ok(stateRows[0].includes('dot_agency_ref'));

  const metroRows = fs.readFileSync(path.join(dataDir, 'us-metro-concrete-index-2027.csv'), 'utf8').trim().split(/\r?\n/);
  assert.equal(metroRows.length, 31, 'Expected header + 30 US metros');
  assert.ok(metroRows.some((r) => r.startsWith('SFO,41860,')));
  assert.ok(metroRows.some((r) => r.startsWith('AUS,12420,')));

  const fredRows = fs.readFileSync(path.join(dataDir, 'fred-ready-mix-ppi-pcu327320327320.csv'), 'utf8').trim().split(/\r?\n/);
  assert.ok(fredRows.length >= 13);
  assert.ok(fredRows[fredRows.length - 1] === '2026-11-01,404.885');
});
