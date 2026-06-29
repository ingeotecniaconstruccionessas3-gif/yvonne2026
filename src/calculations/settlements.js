/**
 * Asentamientos de pilotes individuales y grupos
 * Referencia: Braja Das Cap. 11.17 | Vesic 1977
 */

/**
 * Asentamiento elástico de pilote individual (Vesic 1977)
 * se = se(1) + se(2) + se(3)
 *
 * se(1): compresión elástica del fuste del pilote
 * se(2): asentamiento en punta por carga de punta
 * se(3): asentamiento en punta por transferencia de fricción
 */
export function elasticSettlement(params) {
  const {
    Qws_kN,     // carga en fricción lateral
    Qwp_kN,     // carga en punta
    pileLength, // L (m)
    diameter,   // D (m)
    shape,      // 'circular' o 'square'
    Ep_MPa,     // módulo elasticidad pilote (MPa)
    Es_MPa,     // módulo elasticidad suelo (MPa) – promedio a lo largo
    Ep_tip_MPa, // módulo elasticidad suelo bajo punta
    nu_s = 0.4, // Poisson del suelo
    Cp = 0.02,  // coeficiente de influencia punta (Vesic, Tabla 11.17)
    xi = 0.5,   // coeficiente distribución carga friccional (0.5 parabólico, 0.67 uniforme)
  } = params;

  const Ap = shape === 'square' ? diameter ** 2 : Math.PI * diameter ** 2 / 4; // m²
  const As_total = (shape === 'square' ? 4 * diameter : Math.PI * diameter) * pileLength;
  const Ep_kPa = Ep_MPa * 1000;
  const Es_kPa = Es_MPa * 1000;
  const Es_tip_kPa = Ep_tip_MPa * 1000;

  // se(1): Compresión elástica del pilote
  const Qwp_se1 = Qwp_kN;
  const Qws_se1 = xi * Qws_kN;
  const se1 = ((Qwp_se1 + Qws_se1) * pileLength) / (Ap * Ep_kPa); // m

  // se(2): Asentamiento por carga en punta
  // se(2) = (Qwp / (D × Es_tip)) × Iwp
  // Iwp = 0.85 (factor de influencia de Boussinesq para pilote rígido)
  const Iwp = 0.85;
  const se2 = (Qwp_kN / (diameter * Es_tip_kPa)) * Iwp; // m

  // se(3): Asentamiento por carga friccional sobre fuste
  // se(3) = (Qws / (L × Es)) × D × Iws
  // Iws = 2 + 0.35 × sqrt(L/D)
  const Iws = 2 + 0.35 * Math.sqrt(pileLength / diameter);
  const se3 = (Qws_kN / (pileLength * Es_kPa)) * diameter * Iws; // m

  const se_total = se1 + se2 + se3;

  return {
    se1_mm: (se1 * 1000).toFixed(2),
    se2_mm: (se2 * 1000).toFixed(2),
    se3_mm: (se3 * 1000).toFixed(2),
    se_total_mm: (se_total * 1000).toFixed(2),
    se_total_m: se_total,
    params: {
      Ap_m2: Ap.toFixed(4),
      Iwp: Iwp.toFixed(2),
      Iws: Iws.toFixed(2),
      xi,
    },
  };
}

/**
 * Módulo de elasticidad del suelo estimado a partir de SPT
 * Correlaciones típicas (Bowles 1996)
 */
export function Es_from_SPT(N_spt, soilType) {
  switch (soilType) {
    case 'arcilla': return Math.max(1, 4.2 + 0.32 * N_spt); // MPa
    case 'arena': return Math.max(1, 0.5 * N_spt); // MPa (aprox)
    case 'limo': return Math.max(1, 2 * N_spt * 0.3); // MPa
    case 'grava': return Math.max(5, N_spt * 1.5); // MPa
    default: return Math.max(1, 0.5 * N_spt);
  }
}

/**
 * Módulo de elasticidad estimado a partir de Su (arcillas)
 * E ≈ 200 × Su a 500 × Su (NC) / 750 × Su (OC)
 */
export function Es_from_Su(Su_kPa, isOC = false) {
  const factor = isOC ? 750 : 350;
  return (factor * Su_kPa) / 1000; // MPa
}

/**
 * Módulo de elasticidad del pilote según material
 */
export function Ep_pile(material, fc_MPa = 28, fy_MPa = 420) {
  switch (material) {
    case 'concrete': return 4700 * Math.sqrt(fc_MPa); // MPa (NSR-10 C.8.5.1)
    case 'steel': return 200000; // MPa
    case 'wood': return 12000; // MPa (aprox pino)
    case 'prestressed': return 4700 * Math.sqrt(fc_MPa) * 1.05; // MPa
    default: return 4700 * Math.sqrt(fc_MPa);
  }
}

/**
 * Capacidad de transferencia de carga (Curva t-z simplificada)
 * Para estimación de distribución de carga a lo largo del fuste
 */
export function loadTransferCurve(pileLayers, pile, frictionResults) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const points = [{ depth: 0, Q_kN: 0 }];

  let cumulativeQ = 0;
  const Qu_total = frictionResults?.Qu_kN || 1;

  for (const layer of pileLayers) {
    const z_mid = layer.effectiveTop + layer.effectiveThickness / 2;
    const As = perimeter * layer.effectiveThickness;
    // Simplificación: distribución proporcional
    cumulativeQ += (layer.Qs_contribution || 0);
    points.push({ depth: layer.effectiveBot, Q_kN: cumulativeQ });
  }

  return points;
}
