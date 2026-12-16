/**
 * Open-source US Residential & Light-Commercial Concrete Slab Takeoff Formulas.
 * Reference implementation accompanying SlabCostPro (https://slabcostpro.com).
 */

/**
 * Calculates concrete slab volume, waste buffer, ASTM C94 quarter-yard plant order,
 * dry premix bag counts (ASTM C387), and 10-yd³ mixer truck dispatches.
 */
export function calculateSlabVolume({
  lengthFt,
  widthFt,
  thicknessIn = 4,
  wastePercent = 10,
  extraAreaSqFt = 0,
  cutoutAreaSqFt = 0,
}) {
  const safeL = Math.max(0.5, Number(lengthFt));
  const safeW = Math.max(0.5, Number(widthFt));
  const safeThick = Math.max(1, Number(thicknessIn));
  const netAreaSqFt = Math.max(
    1,
    Number((safeL * safeW + Math.max(0, Number(extraAreaSqFt)) - Math.max(0, Number(cutoutAreaSqFt))).toFixed(2))
  );

  const exactCubicFeet = netAreaSqFt * (safeThick / 12);
  const exactCubicYards = exactCubicFeet / 27;
  const recommendedCubicYards = exactCubicYards * (1 + Math.max(0, Number(wastePercent)) / 100);
  const recommendedCubicFeet = recommendedCubicYards * 27;
  const quarterYardTicketOrder = Math.ceil(recommendedCubicYards * 4) / 4;

  const bags80lb = Math.ceil(Number((recommendedCubicFeet / 0.6).toFixed(6)));
  const bags60lb = Math.ceil(Number((recommendedCubicFeet / 0.45).toFixed(6)));
  const mixerTruckLoads = Math.max(1, Math.ceil(quarterYardTicketOrder / 10));

  return {
    netAreaSqFt,
    exactCubicFeet: Number(exactCubicFeet.toFixed(2)),
    exactCubicYards: Number(exactCubicYards.toFixed(2)),
    recommendedCubicYards: Number(recommendedCubicYards.toFixed(2)),
    quarterYardTicketOrder: Number(quarterYardTicketOrder.toFixed(2)),
    bags80lb,
    bags60lb,
    mixerTruckLoads,
  };
}

/**
 * Calculates subgrade box-out dig depth, undisturbed bank yd³, 1.25x swelled loose spoil yd³,
 * spoil haul tonnage, and compacted #57 angular stone volume/tonnage (1.4 tons/yd³).
 */
export function calculateExcavationAndGravel({
  areaSqFt,
  thicknessIn = 4,
  gravelDepthIn = 4,
  insulationIn = 0,
  soilSwellFactor = 1.25,
}) {
  const safeArea = Math.max(1, Number(areaSqFt));
  const excavationDepthIn = Number(
    (Math.max(1, Number(thicknessIn)) + Math.max(0, Number(gravelDepthIn)) + Math.max(0, Number(insulationIn))).toFixed(1)
  );
  const excavationBankCubicYards = Number(((safeArea * (excavationDepthIn / 12)) / 27).toFixed(2));
  const excavationLooseCubicYards = Number((excavationBankCubicYards * soilSwellFactor).toFixed(2));
  const excavationSpoilTons = Number((excavationBankCubicYards * 1.35).toFixed(1));

  const gravelCubicYards = Number(((safeArea * (Math.max(0, Number(gravelDepthIn)) / 12)) / 27).toFixed(2));
  const gravelTons = Number((gravelCubicYards * 1.4).toFixed(1));

  return {
    excavationDepthIn,
    excavationBankCubicYards,
    excavationLooseCubicYards,
    excavationSpoilTons,
    gravelCubicYards,
    gravelTons,
  };
}

/**
 * Calculates 2-direction #4 Grade 60 rebar linear footage with lap splice allowance,
 * 20-ft stick count, rebar chairs (1 per 6 sq ft), 4x8 ft 6x6 wire mesh sheets, and fiber lbs.
 */
export function calculateRebarAndMesh({
  lengthFt,
  widthFt,
  recommendedCubicYards = 0,
  spacingIn = 18,
  lapFactor = 1.1,
}) {
  const safeL = Math.max(1, Number(lengthFt));
  const safeW = Math.max(1, Number(widthFt));
  const areaSqFt = safeL * safeW;
  const spacingFt = Math.max(0.5, Number(spacingIn) / 12);

  const rowsAlongLength = Math.floor(safeW / spacingFt) + 1;
  const rowsAlongWidth = Math.floor(safeL / spacingFt) + 1;
  const rebarLinearFeet = Math.ceil((rowsAlongLength * safeL + rowsAlongWidth * safeW) * lapFactor);
  const rebarSticks20ft = Math.ceil(rebarLinearFeet / 20);
  const rebarChairsCount = Math.ceil(areaSqFt / 6);
  const wireMeshSheets4x8 = Math.ceil((areaSqFt * 1.08) / 32);
  const fiberMeshLbs = Number((Math.max(0, Number(recommendedCubicYards)) * 1.5).toFixed(1));

  return {
    rebarLinearFeet,
    rebarSticks20ft,
    rebarChairsCount,
    wireMeshSheets4x8,
    fiberMeshLbs,
  };
}

/**
 * Calculates ACI 302.1R control-joint grid spacing, saw-cut depth (T/4), and linear saw-cut footage.
 */
export function calculateContractionJointGrid({ lengthFt, widthFt, thicknessIn = 4 }) {
  const safeL = Math.max(1, Number(lengthFt));
  const safeW = Math.max(1, Number(widthFt));
  const safeThick = Math.max(2, Number(thicknessIn));

  const maxSpacingFt = Math.min(12, Math.max(6, Math.round((safeThick / 12) * 24)));
  const cutDepthIn = Number((safeThick / 4).toFixed(2));
  const cols = Math.max(1, Math.ceil(safeL / maxSpacingFt));
  const rows = Math.max(1, Math.ceil(safeW / maxSpacingFt));
  const controlJointLinearFt = Math.round((cols - 1) * safeW + (rows - 1) * safeL);

  return {
    maxSpacingFt,
    cutDepthIn,
    cols,
    rows,
    panelCount: cols * rows,
    controlJointLinearFt,
  };
}

/**
 * Compares ready-mix truck delivery (with automatic under-4-yd³ short-load surcharge)
 * against 80-lb premix bags + portable drum mixer rental, flagging high DIY cold-joint risk (> 68 bags).
 */
export function compareShortLoadVsBags({
  recommendedCubicYards,
  bags80lb,
  pricePerCubicYard = 165,
  regionalMultiplier = 1.0,
  bag80Price = 5.65,
  mixerRental = 65,
}) {
  const hasShortLoadFee = recommendedCubicYards < 4;
  const dispatchFee = Math.round(95 * regionalMultiplier);
  const shortLoadFee = hasShortLoadFee ? Math.round(175 * regionalMultiplier) : 0;

  const readyMixTotalUsd = Math.round(
    recommendedCubicYards * pricePerCubicYard + dispatchFee + shortLoadFee
  );
  const baggedPremixTotalUsd = Math.round(
    bags80lb * bag80Price * regionalMultiplier + mixerRental * regionalMultiplier
  );

  return {
    hasShortLoadFee,
    dispatchFee,
    shortLoadFee,
    readyMixTotalUsd,
    baggedPremixTotalUsd,
    cheaperSupply: baggedPremixTotalUsd < readyMixTotalUsd ? 'bagged_premix' : 'ready_mix',
    savingsUsd: Math.abs(readyMixTotalUsd - baggedPremixTotalUsd),
    hasColdJointDiyRisk: bags80lb > 68,
  };
}
