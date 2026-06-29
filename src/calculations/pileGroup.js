/**
 * Capacidad y eficiencia de grupo de pilotes
 * Referencia: Braja M. Das Cap. 11.15 | NSR-10 C.21.6
 */

/**
 * Eficiencia de Converse-Labarre
 * Eg = 1 - [(n2-1)m + (m2-1)n] × θ / (90 × m × n)
 * donde θ = arctan(d/s) en grados
 */
export function efficiencyConverseLabbarre(m, n, diameter, spacing) {
  const theta = Math.atan(diameter / spacing) * (180 / Math.PI);
  const Eg = 1 - (theta * ((m - 1) * n + (n - 1) * m)) / (90 * m * n);
  return Math.max(0, Math.min(1, Eg));
}

/**
 * Eficiencia método Los Ángeles (Feld 1943)
 * Reduce capacidad de cada pilote 1/16 por pilote adyacente
 */
export function efficiencyLosAngeles(m, n) {
  // Aproximación para grupos rectangulares
  const totalPiles = m * n;
  const cornerPiles = 4;
  const edgePiles = Math.max(0, 2 * (m - 2) + 2 * (n - 2));
  const interiorPiles = Math.max(0, totalPiles - cornerPiles - edgePiles);

  // Número de adyacentes: esquina=2, borde=3, interior=4
  const adjacencyReduction =
    cornerPiles * (1 - 2 / 16) +
    edgePiles * (1 - 3 / 16) +
    interiorPiles * (1 - 4 / 16);

  return adjacencyReduction / totalPiles;
}

/**
 * Capacidad del grupo como bloque (Block Failure)
 * Para grupos en arcilla: Qg_bloque = Su_base × Lg × Bg + 2 × Su_avg × (Lg + Bg) × L
 * Referencia: Das Ec. 11.80
 */
export function blockFailureCapacity(m, n, diameter, spacing, pileLength, layerResults) {
  // Dimensiones del bloque
  const Lg = (n - 1) * spacing + diameter; // largo del bloque
  const Bg = (m - 1) * spacing + diameter; // ancho del bloque

  // Promedio de Su a lo largo del pilote
  const Su_avg = layerResults.reduce((acc, l) => {
    return acc + (l.Su || 0) * l.effectiveThickness;
  }, 0) / Math.max(pileLength, 1);

  // Su en la base del pilote
  const Su_base = layerResults[layerResults.length - 1]?.Su || Su_avg;

  // Capacidad de punta del bloque
  const Nc_block = 5 * (1 + 0.2 * Bg / Lg) * (1 + 0.2 * pileLength / Bg);
  const Qp_block = Nc_block * Su_base * Lg * Bg;

  // Capacidad lateral del bloque
  const Qs_block = 2 * Su_avg * (Lg + Bg) * pileLength;

  return {
    Lg: Lg.toFixed(2),
    Bg: Bg.toFixed(2),
    Su_avg: Su_avg.toFixed(1),
    Su_base: Su_base.toFixed(1),
    Nc_block: Nc_block.toFixed(2),
    Qp_block_kN: Qp_block.toFixed(1),
    Qs_block_kN: Qs_block.toFixed(1),
    Qu_block_kN: (Qp_block + Qs_block).toFixed(1),
    Qu_block: Qp_block + Qs_block,
  };
}

/**
 * Capacidad total del grupo de pilotes
 * Qg = min(Eg × n_total × Qu_individual, Qu_bloque)
 */
export function pileGroupCapacity(params) {
  const {
    m, n,              // número de filas y columnas
    diameter,          // m
    spacing,           // m (centro a centro)
    Qu_individual,     // kN por pilote (promedio de métodos)
    pileLength,        // m
    pileLayers,        // capas del pilote
    FS = 3.0,
  } = params;

  const totalPiles = m * n;
  const Eg_CL = efficiencyConverseLabbarre(m, n, diameter, spacing);
  const Eg_LA = efficiencyLosAngeles(m, n);

  // Capacidad por suma de pilotes individuales con eficiencia
  const Qg_CL = Eg_CL * totalPiles * Qu_individual;
  const Qg_LA = Eg_LA * totalPiles * Qu_individual;
  const Qg_sum = totalPiles * Qu_individual; // sin reducción (arena)

  // Capacidad de bloque (para arcillas)
  const block = blockFailureCapacity(m, n, diameter, spacing, pileLength, pileLayers);

  // NSR-10: En suelos cohesivos, Qg = menor entre eficiencia y bloque
  const Qg_design_clay = Math.min(Qg_CL, block.Qu_block);
  // En arenas: Qg ≥ Qg_sum (eficiencia ≥ 1 frecuentemente)
  const Qg_design_sand = Qg_sum;

  const sOverD = spacing / diameter;

  return {
    totalPiles,
    sOverD: sOverD.toFixed(2),
    Eg_CL: Eg_CL.toFixed(4),
    Eg_LA: Eg_LA.toFixed(4),
    Qg_CL_kN: Qg_CL.toFixed(1),
    Qg_LA_kN: Qg_LA.toFixed(1),
    Qg_sum_kN: Qg_sum.toFixed(1),
    blockFailure: block,
    Qg_design_clay_kN: Qg_design_clay.toFixed(1),
    Qg_design_sand_kN: Qg_design_sand.toFixed(1),
    Qg_adm_clay_kN: (Qg_design_clay / FS).toFixed(1),
    Qg_adm_sand_kN: (Qg_design_sand / FS).toFixed(1),
    Qg_adm_clay: Qg_design_clay / FS,
    Qg_adm_sand: Qg_design_sand / FS,
  };
}

/**
 * Distribución de cargas en grupo bajo carga excéntrica
 * Q_i = P/n ± Mx×yi/ΣyI² ± My×xi/Σxi²
 */
export function pileLoadDistribution(pilePositions, P, Mx, My) {
  const n = pilePositions.length;
  if (n === 0) return [];

  const sumX2 = pilePositions.reduce((s, p) => s + p.x ** 2, 0);
  const sumY2 = pilePositions.reduce((s, p) => s + p.y ** 2, 0);

  return pilePositions.map((p, i) => {
    const Q = P / n + (My * p.x) / (sumX2 || 1) + (Mx * p.y) / (sumY2 || 1);
    return {
      pile: i + 1,
      x: p.x.toFixed(2),
      y: p.y.toFixed(2),
      Q_kN: Q.toFixed(2),
      Q,
    };
  });
}

/**
 * Genera posiciones de pilotes en grupo rectangular
 */
export function generatePilePositions(m, n, spacing) {
  const positions = [];
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      positions.push({
        x: (j - (n - 1) / 2) * spacing,
        y: (i - (m - 1) / 2) * spacing,
        row: i + 1,
        col: j + 1,
      });
    }
  }
  return positions;
}

/**
 * Asentamiento del grupo de pilotes (Meyerhof 1976)
 * sg = n^0.5 × s1  (primera aproximación)
 * Método más riguroso: teoría elástica de Vesic
 */
export function groupSettlement(params) {
  const {
    m, n,
    spacing,
    diameter,
    pileLength,
    Qg_kN,        // carga total del grupo
    Es_kPa,       // módulo de elasticidad del suelo bajo punta
    nu = 0.4,     // relación de Poisson
    Ep_kPa,       // módulo de elasticidad del pilote
    pileLayers,
  } = params;

  const totalPiles = m * n;
  const Bg = (m - 1) * spacing + diameter;
  const Lg = (n - 1) * spacing + diameter;

  // Presión neta en base del grupo equivalente
  const q_net = Qg_kN / (Bg * Lg); // kPa

  // Asentamiento por compresión del suelo bajo el bloque
  // s = q_net × Bg × (1-ν²) × Iw / Es  (Boussinesq)
  const Iw = Math.PI / 4; // factor influencia circular simplificado
  const s_elastic = q_net * Bg * (1 - nu ** 2) * Iw / Es_kPa; // m

  // Factor de corrección por relación L/B
  const LoverB = Lg / Bg;
  const FB = Math.min(2.0, 1 + 0.4 * Math.log(LoverB));
  const s_corrected = s_elastic * FB;

  // Asentamiento axial del pilote individual (compresión del fuste)
  // s_e = (Qs/2 + Qp) × L / (Ap × Ep)  (Das Ec. 11.88)
  const tipArea = Math.PI * diameter ** 2 / 4;
  const Qu_pile = Qg_kN / totalPiles;

  return {
    Bg: Bg.toFixed(2),
    Lg: Lg.toFixed(2),
    q_net_kPa: q_net.toFixed(1),
    s_elastic_mm: (s_elastic * 1000).toFixed(1),
    s_corrected_mm: (s_corrected * 1000).toFixed(1),
    FB: FB.toFixed(3),
    note: 'Método elástico de Boussinesq para grupo equivalente',
  };
}
