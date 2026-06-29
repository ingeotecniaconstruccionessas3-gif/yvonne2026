/**
 * Utilidades para perfil de suelo estratificado
 * Referencia: Braja M. Das - Principios de Ingeniería de Cimentaciones, 8va ed.
 */

export const SOIL_TYPES = {
  CLAY: 'arcilla',
  SAND: 'arena',
  SILT: 'limo',
  GRAVEL: 'grava',
  MIXED: 'mixto',
};

/**
 * Calcula esfuerzo vertical efectivo en cada capa
 * σ'v = Σ(γ_i × h_i) - u
 */
export function computeEffectiveStress(layers, waterTableDepth = 0) {
  const results = [];
  let totalDepth = 0;
  let sigmaV = 0;

  for (const layer of layers) {
    const topDepth = totalDepth;
    const botDepth = totalDepth + layer.thickness;
    const midDepth = (topDepth + botDepth) / 2;

    // Presión de poros en centro de capa
    const u_top = Math.max(0, (topDepth - waterTableDepth) * 9.81);
    const u_bot = Math.max(0, (botDepth - waterTableDepth) * 9.81);
    const u_mid = Math.max(0, (midDepth - waterTableDepth) * 9.81);

    const gamma = layer.gamma; // kN/m³
    const sigmaV_top = sigmaV;
    const sigmaV_bot = sigmaV + gamma * layer.thickness;
    const sigmaV_mid = sigmaV + gamma * layer.thickness / 2;

    const sigmaVeff_top = Math.max(0, sigmaV_top - u_top);
    const sigmaVeff_bot = Math.max(0, sigmaV_bot - u_bot);
    const sigmaVeff_mid = Math.max(0, sigmaV_mid - u_mid);

    results.push({
      ...layer,
      topDepth,
      botDepth,
      midDepth,
      sigmaV_top,
      sigmaV_bot,
      sigmaV_mid,
      sigmaVeff_top,
      sigmaVeff_bot,
      sigmaVeff_mid,
      u_mid,
    });

    sigmaV = sigmaV_bot;
    totalDepth = botDepth;
  }
  return results;
}

/**
 * Obtiene capas que intersectan con el pilote (de 0 a L)
 */
export function getPileLayers(processedLayers, pileLength) {
  return processedLayers
    .filter(l => l.topDepth < pileLength)
    .map(l => ({
      ...l,
      effectiveTop: l.topDepth,
      effectiveBot: Math.min(l.botDepth, pileLength),
      effectiveThickness: Math.min(l.botDepth, pileLength) - l.topDepth,
    }));
}

/** Esfuerzo vertical efectivo a una profundidad específica */
export function sigmaVeffAtDepth(processedLayers, depth) {
  let sigmaV = 0;
  for (const l of processedLayers) {
    if (depth <= l.topDepth) break;
    if (depth >= l.botDepth) {
      sigmaV = l.sigmaVeff_bot;
    } else {
      const frac = (depth - l.topDepth) / l.thickness;
      sigmaV = l.sigmaVeff_top + frac * (l.sigmaVeff_bot - l.sigmaVeff_top);
      break;
    }
  }
  return sigmaV;
}
