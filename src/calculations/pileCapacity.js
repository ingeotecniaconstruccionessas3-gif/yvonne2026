/**
 * Capacidad de carga de pilotes individuales
 * Métodos: α, β, λ, Meyerhof, Vesic, SPT, CPT
 * Referencia: Braja M. Das Cap. 11 | NSR-10 Cap. C.21
 */

import { getPileLayers, sigmaVeffAtDepth } from './soilProfile.js';

const DEG = Math.PI / 180;

// ─── Factores Nq para punta ───────────────────────────────────────────────

/** Nq de Meyerhof para capacidad en punta */
export function Nq_meyerhof(phi_deg) {
  const phi = phi_deg * DEG;
  return Math.exp(Math.PI * Math.tan(phi)) * Math.pow(Math.tan(45 * DEG + phi / 2), 2);
}

/** Nq de Vesic para punta de pilote */
export function Nq_vesic(phi_deg) {
  // Vesic usa Nq* = (Nq + 1) / 3 + ... pero la forma más usada:
  const phi = phi_deg * DEG;
  return Math.exp(Math.PI * Math.tan(phi)) * Math.pow(Math.tan(45 * DEG + phi / 2), 2);
}

/** N*q de Meyerhof para fricción lateral en arena */
export function Ks_meyerhof(phi_deg, isDisplacement = true) {
  // Coeficiente de presión lateral tierra
  // K0 = 1 - sin(φ) para pilotes perforados; ~1.0-1.5 para hincados
  const phi = phi_deg * DEG;
  return isDisplacement ? (1 + Math.sin(phi)) : (1 - Math.sin(phi));
}

// ─── MÉTODO α (Tomlinson / API) – SUELOS COHESIVOS ──────────────────────

/**
 * Factor α de adhesión según API/Tomlinson modificado
 * Para arcillas: α = f(Su/Pa) donde Pa = 100 kPa (presión atmosférica)
 */
export function alpha_factor(Su_kPa) {
  const ratio = Su_kPa / 100;
  if (ratio <= 0.5) return 1.0;
  if (ratio <= 1.0) return 1.0 - 0.5 * (ratio - 0.5) / 0.5;
  if (ratio <= 2.0) return 0.75 - 0.15 * (ratio - 1.0);
  return 0.60;
}

/**
 * Método α – Capacidad por fricción lateral (arcillas)
 * Qs = Σ α_i × Su_i × As_i
 * Qp = 9 × Su_tip × Ap (Skempton)
 */
export function alphaMethod(pileLayers, pile) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    if (layer.soilType !== 'arcilla' && layer.soilType !== 'limo') continue;
    const Su = layer.Su || 0;
    const alpha = alpha_factor(Su);
    const As = perimeter * layer.effectiveThickness;
    const qs = alpha * Su * As;
    Qs += qs;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      Su_kPa: Su.toFixed(1),
      alpha: alpha.toFixed(3),
      As_m2: As.toFixed(3),
      Qs_kN: qs.toFixed(2),
    });
  }

  // Punta: Qp = Nc* × Su × Ap, Nc* = 9 (Skempton para L/D > 4)
  const lastLayer = pileLayers[pileLayers.length - 1];
  const Su_tip = lastLayer?.Su || 0;
  const Qp = 9 * Su_tip * tipArea;

  return {
    method: 'Método α (Tomlinson)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      Su_kPa: Su_tip.toFixed(1),
      Nc: 9,
      Ap_m2: tipArea.toFixed(4),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO β – SUELOS COHESIVOS Y NO COHESIVOS ──────────────────────────

/**
 * Método β (Burland 1973)
 * Qs = Σ β_i × σ'v_mid_i × As_i
 * β = (1 - sinφ) × tan(φ) para pilotes perforados
 * β = (1 + sinφ) × tan(0.8φ) para pilotes hincados (aproximado)
 */
export function beta_factor(phi_deg, isDisplacement = true) {
  const phi = phi_deg * DEG;
  const K = isDisplacement ? (1 + Math.sin(phi)) : (1 - Math.sin(phi));
  const delta = isDisplacement ? 0.8 * phi_deg * DEG : phi;
  return K * Math.tan(delta);
}

export function betaMethod(pileLayers, pile, processedLayers, isDisplacement = true) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    const phi = layer.phi || 0;
    const beta = beta_factor(phi, isDisplacement);
    const sigmaV_mid = layer.sigmaVeff_mid;
    const As = perimeter * layer.effectiveThickness;
    const qs = beta * sigmaV_mid * As;
    Qs += qs;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      phi_deg: phi.toFixed(1),
      beta: beta.toFixed(3),
      sigmaVeff_mid: sigmaV_mid.toFixed(1),
      As_m2: As.toFixed(3),
      Qs_kN: qs.toFixed(2),
    });
  }

  // Punta (arena): Qp = Ap × σ'v_tip × Nq – limitado
  const lastLayer = pileLayers[pileLayers.length - 1];
  const phi_tip = lastLayer?.phi || 0;
  const Nq = Nq_meyerhof(phi_tip);
  const pileLength = pileLayers[pileLayers.length - 1]?.effectiveBot || 0;
  const sigmaV_tip = sigmaVeffAtDepth(processedLayers, pileLength);
  // Límite de Meyerhof: qp ≤ 50 × Nq (kPa) para pilotes en arena
  const qp_calc = sigmaV_tip * Nq;
  const qp_limit = 50 * Nq; // kPa (límite Meyerhof)
  const qp = Math.min(qp_calc, qp_limit);
  const Qp = qp * tipArea;

  return {
    method: 'Método β (Burland)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      phi_deg: phi_tip.toFixed(1),
      Nq: Nq.toFixed(2),
      sigmaVeff_tip: sigmaV_tip.toFixed(1),
      qp_calc: qp_calc.toFixed(1),
      qp_limit: qp_limit.toFixed(1),
      qp_used: qp.toFixed(1),
      Ap_m2: tipArea.toFixed(4),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO λ (Vijayvergiya & Focht 1972) – ARCILLAS ────────────────────

/**
 * λ Method: Qs = λ(σ'vm + 2 × Su_mean) × As_total
 * λ = f(longitud del pilote)
 */
export function lambda_factor(pileLength_m) {
  // Curva λ vs L (Braja Das, Tab. 11.14 aprox.)
  if (pileLength_m <= 5) return 0.5;
  if (pileLength_m <= 10) return 0.5 - 0.05 * (pileLength_m - 5) / 5;
  if (pileLength_m <= 15) return 0.45 - 0.05 * (pileLength_m - 10) / 5;
  if (pileLength_m <= 20) return 0.40 - 0.05 * (pileLength_m - 15) / 5;
  if (pileLength_m <= 25) return 0.35 - 0.03 * (pileLength_m - 20) / 5;
  if (pileLength_m <= 30) return 0.32 - 0.02 * (pileLength_m - 25) / 5;
  if (pileLength_m <= 40) return 0.30 - 0.05 * (pileLength_m - 30) / 10;
  if (pileLength_m <= 50) return 0.25 - 0.04 * (pileLength_m - 40) / 10;
  return 0.21;
}

export function lambdaMethod(pileLayers, pile) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;
  const pileLength = pileLayers[pileLayers.length - 1]?.effectiveBot || 0;

  const lambda = lambda_factor(pileLength);

  // Promedio ponderado de σ'v y Su a lo largo del pilote
  let totalArea = 0;
  let sumSigmaV = 0;
  let sumSu = 0;

  for (const layer of pileLayers) {
    const As_i = perimeter * layer.effectiveThickness;
    sumSigmaV += layer.sigmaVeff_mid * As_i;
    sumSu += (layer.Su || 0) * As_i;
    totalArea += As_i;
  }

  const sigmaV_mean = totalArea > 0 ? sumSigmaV / totalArea : 0;
  const Su_mean = totalArea > 0 ? sumSu / totalArea : 0;

  const Qs = lambda * (sigmaV_mean + 2 * Su_mean) * totalArea;

  // Punta: Qp = 9 × Su_tip × Ap
  const lastLayer = pileLayers[pileLayers.length - 1];
  const Su_tip = lastLayer?.Su || 0;
  const Qp = 9 * Su_tip * tipArea;

  return {
    method: 'Método λ (Vijayvergiya & Focht)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    details: {
      pileLength: pileLength.toFixed(1),
      lambda: lambda.toFixed(3),
      sigmaV_mean: sigmaV_mean.toFixed(1),
      Su_mean: Su_mean.toFixed(1),
      totalAs: totalArea.toFixed(3),
    },
    tipResult: {
      Su_tip: Su_tip.toFixed(1),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO MEYERHOF – ARENAS (SPT) ──────────────────────────────────────

/**
 * Método de Meyerhof para pilotes en arena usando N-SPT
 * Qs = 0.02 × N̄ × As  (kN, con N en golpes, As en m²)
 * Qp = 0.4 × N_tip × Ap × (L/D) ≤ 4 × N_tip × Ap  [Meyerhof en arena]
 *
 * Unidades: kN, kPa, m
 */
export function meyerhofSPT(pileLayers, pile) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;
  const pileLength = pileLayers[pileLayers.length - 1]?.effectiveBot || 0;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    const N = layer.N_spt || 0;
    const As = perimeter * layer.effectiveThickness;
    // frs (fricción unitaria) = 0.02 × N [kPa] para pilotes hincados en arena
    const frs = 0.02 * N; // MPa → kPa conversión no aplica; es directo: kPa = 0.02*N*100 kPa?
    // Fórmula Meyerhof: Qs = (N/50) × Ap... usemos la forma con kPa:
    // qs (kPa) = N_avg / 50 × 100 = 2N para pilotes hincados (aprox)
    // Según Das 8va ed: qs ≈ 2N (kPa) para pilotes en arena (hincados)
    const qs_kPa = 2 * N;
    const qs_val = qs_kPa * As;
    Qs += qs_val;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      N_spt: N,
      qs_kPa: qs_kPa.toFixed(1),
      As_m2: As.toFixed(3),
      Qs_kN: qs_val.toFixed(2),
    });
  }

  // Punta: qp = 0.4 × N_tip (MPa) → en kPa = 400 × N_tip, pero limitado
  const lastLayer = pileLayers[pileLayers.length - 1];
  const N_tip = lastLayer?.N_spt || 0;
  const LoverD = pileLength / diameter;
  // qp = 40 × N_tip × (L/D) kPa ≤ 400 × N_tip kPa (Das Ec. 11.62)
  const qp_calc = 40 * N_tip * Math.min(LoverD, 10);
  const qp_limit = 400 * N_tip;
  const qp = Math.min(qp_calc, qp_limit);
  const Qp = qp * tipArea;

  return {
    method: 'Meyerhof (correlación SPT)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      N_tip,
      LoverD: LoverD.toFixed(2),
      qp_calc: qp_calc.toFixed(1),
      qp_limit: qp_limit.toFixed(1),
      qp_used: qp.toFixed(1),
      Ap_m2: tipArea.toFixed(4),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO VESIC – ARENAS ───────────────────────────────────────────────

/**
 * Método de Vesic (1977) para pilotes en suelos no cohesivos
 * Qs = Σ f_s × As  donde f_s = K × σ'v × tan(δ)
 * Qp = (c × Nc* + σ'v × Nq*) × Ap
 * Nq* = Nq_meyerhof (escalar Vesic)
 */
export function vesicMethod(pileLayers, pile, processedLayers, isDisplacement = true) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    const phi = layer.phi || 0;
    const phi_rad = phi * DEG;
    const K = isDisplacement ? (1 + Math.sin(phi_rad / DEG)) : (1 - Math.sin(phi_rad / DEG));
    const delta = isDisplacement ? 0.75 * phi : phi * 0.67; // ángulo de fricción pilote-suelo
    const delta_rad = delta * DEG;
    const fs = K * layer.sigmaVeff_mid * Math.tan(delta_rad);
    const As = perimeter * layer.effectiveThickness;
    const qs = fs * As;
    Qs += qs;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      phi_deg: phi.toFixed(1),
      K: K.toFixed(3),
      delta_deg: delta.toFixed(1),
      sigmaVeff_mid: layer.sigmaVeff_mid.toFixed(1),
      fs_kPa: fs.toFixed(2),
      As_m2: As.toFixed(3),
      Qs_kN: qs.toFixed(2),
    });
  }

  // Punta: Qp = σ'v_tip × Nq* × Ap + c × Nc* × Ap
  const lastLayer = pileLayers[pileLayers.length - 1];
  const phi_tip = lastLayer?.phi || 0;
  const c_tip = lastLayer?.c || lastLayer?.Su || 0;
  const pileLength = lastLayer?.effectiveBot || 0;
  const sigmaV_tip = sigmaVeffAtDepth(processedLayers, pileLength);
  const Nq = Nq_vesic(phi_tip);
  // Nc* para punta (Vesic): Nc* = (Nq-1) × cot(φ) ≥ 5.14
  const phi_tip_rad = phi_tip * DEG;
  const Nc = phi_tip > 0
    ? Math.max(5.14, (Nq - 1) / Math.tan(phi_tip_rad))
    : 5.14;
  const Qp = (sigmaV_tip * Nq + c_tip * Nc) * tipArea;

  return {
    method: 'Método de Vesic (1977)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      phi_tip: phi_tip.toFixed(1),
      Nq: Nq.toFixed(2),
      Nc: Nc.toFixed(2),
      sigmaVeff_tip: sigmaV_tip.toFixed(1),
      c_tip: c_tip.toFixed(1),
      Ap_m2: tipArea.toFixed(4),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO MEYERHOF CLÁSICO (σ'v × Nq) – ARENA ────────────────────────

/**
 * Meyerhof clásico con factores Nq y Nc
 * Capacidad de punta: qp = c × Nc + σ'v × Nq ≤ qp_lim
 * Capacidad lateral: qs = K × σ'v × tan(δ) (igual que β aproximado)
 */
export function meyerhofClassic(pileLayers, pile, processedLayers, isDisplacement = true) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    const phi = layer.phi || 0;
    const Su = layer.Su || 0;
    const phi_rad = phi * DEG;
    const K = isDisplacement ? 1.0 + Math.sin(phi_rad) : 1.0 - Math.sin(phi_rad);
    const delta = phi * 0.8; // δ = 0.8φ para pilote de concreto
    const fs = layer.soilType === 'arcilla'
      ? alpha_factor(Su) * Su
      : K * layer.sigmaVeff_mid * Math.tan(delta * DEG);
    const As = perimeter * layer.effectiveThickness;
    const qs = fs * As;
    Qs += qs;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      soilType: layer.soilType,
      fs_kPa: fs.toFixed(2),
      As_m2: As.toFixed(3),
      Qs_kN: qs.toFixed(2),
    });
  }

  const lastLayer = pileLayers[pileLayers.length - 1];
  const phi_tip = lastLayer?.phi || 0;
  const c_tip = lastLayer?.Su || 0;
  const pileLength = lastLayer?.effectiveBot || 0;
  const sigmaV_tip = sigmaVeffAtDepth(processedLayers, pileLength);
  const Nq = Nq_meyerhof(phi_tip);
  const phi_rad_tip = phi_tip * DEG;
  const Nc = phi_tip > 0
    ? Math.max(5.14, (Nq - 1) / Math.tan(phi_rad_tip))
    : 5.14;

  // Límite qp para arena: 50 × Nq (tan(φ)) o 0.5 × Pa × Nq (Meyerhof)
  const qp_calc = c_tip * Nc + sigmaV_tip * Nq;
  const qp_limit = phi_tip > 0 ? 50 * Math.tan(phi_rad_tip) * Nq * 100 : qp_calc;
  const qp = Math.min(qp_calc, qp_limit);
  const Qp = qp * tipArea;

  return {
    method: 'Meyerhof Clásico (σ\'v×Nq)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      phi_tip: phi_tip.toFixed(1),
      Nq: Nq.toFixed(2),
      Nc: Nc.toFixed(2),
      qp_calc: qp_calc.toFixed(1),
      qp_used: qp.toFixed(1),
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── MÉTODO CPT ──────────────────────────────────────────────────────────

/**
 * Método CPT (Nottingham & Schmertmann para suelos cohesivos y no cohesivos)
 * Qs = Σ (qs_CPT_i × As_i)
 * Qp = qc_tip × factor × Ap
 */
export function cptMethod(pileLayers, pile) {
  const { diameter, shape } = pile;
  const perimeter = shape === 'square' ? 4 * diameter : Math.PI * diameter;
  const tipArea = shape === 'square' ? diameter * diameter : Math.PI * diameter ** 2 / 4;

  let Qs = 0;
  const layerResults = [];

  for (const layer of pileLayers) {
    const qc = layer.qc_cpt || 0; // MPa
    let qs_kPa;
    if (layer.soilType === 'arcilla' || layer.soilType === 'limo') {
      qs_kPa = qc * 1000 / 30; // qs = qc/30 para arcilla (MPa → kPa)
    } else {
      qs_kPa = qc * 1000 / 300; // qs = qc/300 para arena
    }
    const As = perimeter * layer.effectiveThickness;
    const qs = qs_kPa * As;
    Qs += qs;
    layerResults.push({
      layer: layer.name,
      depth: `${layer.effectiveTop.toFixed(1)}–${layer.effectiveBot.toFixed(1)}`,
      qc_MPa: qc.toFixed(2),
      qs_kPa: qs_kPa.toFixed(1),
      As_m2: As.toFixed(3),
      Qs_kN: qs.toFixed(2),
    });
  }

  const lastLayer = pileLayers[pileLayers.length - 1];
  const qc_tip = lastLayer?.qc_cpt || 0;
  // Para punta: qp = Kp × qc, Kp ≈ 1 para arcilla, 0.4 para arena (Nottingham)
  const Kp = lastLayer?.soilType === 'arcilla' ? 1.0 : 0.4;
  const Qp = Kp * qc_tip * 1000 * tipArea;

  return {
    method: 'Método CPT (Nottingham & Schmertmann)',
    Qs_kN: Qs,
    Qp_kN: Qp,
    Qu_kN: Qs + Qp,
    layerResults,
    tipResult: {
      qc_tip_MPa: qc_tip.toFixed(2),
      Kp,
      Qp_kN: Qp.toFixed(2),
    },
  };
}

// ─── CAPACIDAD ADMISIBLE ─────────────────────────────────────────────────

/**
 * Capacidad admisible con factor de seguridad
 * NSR-10 C.21.6.1: FS mínimo = 3.0 para cargas permanentes
 * En la práctica: FS = 2.5 para FS sobre Qs y Qp separados o FS = 3.0 total
 */
export function admissibleCapacity(Qu_kN, FS = 3.0) {
  return Qu_kN / FS;
}

/**
 * Calcula todos los métodos disponibles según el tipo de suelo
 */
export function runAllMethods(pileLayers, pile, processedLayers, options = {}) {
  const { FS = 3.0, isDisplacement = true } = options;
  const results = [];

  const hasClayLayers = pileLayers.some(l => l.soilType === 'arcilla' || l.soilType === 'limo');
  const hasSandLayers = pileLayers.some(l => l.soilType === 'arena' || l.soilType === 'grava');
  const hasSPT = pileLayers.some(l => l.N_spt > 0);
  const hasCPT = pileLayers.some(l => l.qc_cpt > 0);

  if (hasClayLayers) {
    const alpha = alphaMethod(pileLayers, pile);
    alpha.Qadm_kN = admissibleCapacity(alpha.Qu_kN, FS);
    results.push(alpha);

    const lambda = lambdaMethod(pileLayers, pile);
    lambda.Qadm_kN = admissibleCapacity(lambda.Qu_kN, FS);
    results.push(lambda);
  }

  // β sirve para todos los suelos
  const beta = betaMethod(pileLayers, pile, processedLayers, isDisplacement);
  beta.Qadm_kN = admissibleCapacity(beta.Qu_kN, FS);
  results.push(beta);

  if (hasSandLayers || !hasClayLayers) {
    const vesic = vesicMethod(pileLayers, pile, processedLayers, isDisplacement);
    vesic.Qadm_kN = admissibleCapacity(vesic.Qu_kN, FS);
    results.push(vesic);

    const meyClassic = meyerhofClassic(pileLayers, pile, processedLayers, isDisplacement);
    meyClassic.Qadm_kN = admissibleCapacity(meyClassic.Qu_kN, FS);
    results.push(meyClassic);
  }

  if (hasSPT) {
    const spt = meyerhofSPT(pileLayers, pile);
    spt.Qadm_kN = admissibleCapacity(spt.Qu_kN, FS);
    results.push(spt);
  }

  if (hasCPT) {
    const cpt = cptMethod(pileLayers, pile);
    cpt.Qadm_kN = admissibleCapacity(cpt.Qu_kN, FS);
    results.push(cpt);
  }

  return results;
}
