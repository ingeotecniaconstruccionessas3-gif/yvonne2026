/**
 * Diseño de losa de pilotaje (pile cap) según NSR-10
 * Referencias:
 *   - NSR-10 Capítulo C (ACI 318-05 adaptado)
 *   - Braja Das – Principios de Ingeniería de Cimentaciones Cap. 11
 *   - NSR-10 B.2 – Combinaciones de carga
 */

// ─── COMBINACIONES DE CARGA NSR-10 B.2.4 ────────────────────────────────

/**
 * Combinaciones de carga últimas NSR-10 (= ACI 318 factores)
 * Retorna array de { combo, Pu, Mux, Muy, Vu } en kN y kN·m
 */
export function loadCombinations(loads) {
  const { D, L, Lr = 0, S = 0, W = 0, E = 0, H = 0, F = 0, T = 0 } = loads;
  const { Mx_D = 0, Mx_L = 0, Mx_W = 0, Mx_E = 0 } = loads;
  const { My_D = 0, My_L = 0, My_W = 0, My_E = 0 } = loads;
  const { Vx_D = 0, Vx_L = 0, Vy_D = 0, Vy_L = 0 } = loads;

  const combos = [
    {
      name: 'U1: 1.4D',
      Pu: 1.4 * D,
      Mux: 1.4 * Mx_D,
      Muy: 1.4 * My_D,
      Vux: 1.4 * Vx_D,
      Vuy: 1.4 * Vy_D,
    },
    {
      name: 'U2: 1.2D + 1.6L + 0.5(Lr,S)',
      Pu: 1.2 * D + 1.6 * L + 0.5 * Math.max(Lr, S),
      Mux: 1.2 * Mx_D + 1.6 * Mx_L,
      Muy: 1.2 * My_D + 1.6 * My_L,
      Vux: 1.2 * Vx_D + 1.6 * Vx_L,
      Vuy: 1.2 * Vy_D + 1.6 * Vy_L,
    },
    {
      name: 'U3: 1.2D + 1.6(Lr,S) + (L, 0.5W)',
      Pu: 1.2 * D + 1.6 * Math.max(Lr, S) + Math.max(L, 0.5 * W),
      Mux: 1.2 * Mx_D + Mx_L + 0.5 * Mx_W,
      Muy: 1.2 * My_D + My_L + 0.5 * My_W,
      Vux: 1.2 * Vx_D + Vx_L,
      Vuy: 1.2 * Vy_D + Vy_L,
    },
    {
      name: 'U4: 1.2D + 1.0W + L + 0.5(Lr,S)',
      Pu: 1.2 * D + 1.0 * W + L + 0.5 * Math.max(Lr, S),
      Mux: 1.2 * Mx_D + Mx_W + Mx_L,
      Muy: 1.2 * My_D + My_W + My_L,
      Vux: 1.2 * Vx_D + Vx_L,
      Vuy: 1.2 * Vy_D + Vy_L,
    },
    {
      name: 'U5: 0.9D + 1.0W',
      Pu: 0.9 * D + 1.0 * W,
      Mux: 0.9 * Mx_D + Mx_W,
      Muy: 0.9 * My_D + My_W,
      Vux: 0.9 * Vx_D,
      Vuy: 0.9 * Vy_D,
    },
    {
      name: 'U6: 1.2D + 1.0E + L + 0.2S',
      Pu: 1.2 * D + 1.0 * E + L + 0.2 * S,
      Mux: 1.2 * Mx_D + Mx_E + Mx_L,
      Muy: 1.2 * My_D + My_E + My_L,
      Vux: 1.2 * Vx_D + Vx_L,
      Vuy: 1.2 * Vy_D + Vy_L,
    },
    {
      name: 'U7: 0.9D + 1.0E',
      Pu: 0.9 * D + 1.0 * E,
      Mux: 0.9 * Mx_D + Mx_E,
      Muy: 0.9 * My_D + My_E,
      Vux: 0.9 * Vx_D,
      Vuy: 0.9 * Vy_D,
    },
  ];

  // Determinar caso crítico
  const maxPu = Math.max(...combos.map(c => c.Pu));
  return combos.map(c => ({ ...c, isCritical: c.Pu === maxPu }));
}

// ─── VERIFICACIÓN DE PUNZONAMIENTO (NSR-10 C.11.12) ──────────────────────

/**
 * Cortante por punzonamiento en losa de pilotaje
 * Para columna o pilote individual:
 * Vc = [0.083 × (2 + 4/βc) × λ × √f'c + αs×d/(bo)] × bo × d
 * Vc = 0.33 × λ × √f'c × bo × d  (mínimo generalizado)
 * Donde:
 *   bo = perímetro sección crítica = 4(c + d) para columna cuadrada
 *   βc = relación largo/corto de la columna
 *   αs = 40 (columna interior), 30 (borde), 20 (esquina)
 */
export function punchingShear(params) {
  const {
    fc_MPa,      // f'c del concreto
    h_slab,      // espesor losa (m)
    cover = 0.075, // recubrimiento (m)
    db = 0.025,  // diámetro barra (m)
    col_width,   // ancho columna (m)
    col_depth,   // profundidad columna (m)
    Pu_kN,       // carga última axial
    Mux_kNm = 0, // momento último eje x
    Muy_kNm = 0, // momento último eje y
    lambda = 1.0, // factor peso liviano concreto
    alpha_s = 40, // tipo de columna (40 int, 30 borde, 20 esquina)
  } = params;

  const d = h_slab - cover - db; // altura efectiva (m)

  // Sección crítica a d/2 del rostro de columna
  const b_crit = col_width + d;
  const h_crit = col_depth + d;
  const bo = 2 * (b_crit + h_crit); // perímetro crítico (m)
  const beta_c = Math.max(col_depth, col_width) / Math.min(col_depth, col_width);
  const fc_kPa = fc_MPa * 1000; // kPa

  // Tres expresiones NSR-10 C.11.12.2.1 → se toma el menor
  const phi_v = 0.75; // factor de reducción resistencia a cortante NSR-10
  const sqrtfc = Math.sqrt(fc_MPa) * 1000; // √f'c en kPa^0.5...

  // Usamos directamente en MPa y pasamos a kN
  const sqrtfc_MPa = Math.sqrt(fc_MPa); // MPa^0.5

  const Vc1 = (0.083 * (2 + 4 / beta_c) * lambda * sqrtfc_MPa) * bo * d * 1000; // kN
  const Vc2 = (0.083 * (alpha_s * d / bo + 2) * lambda * sqrtfc_MPa) * bo * d * 1000; // kN
  const Vc3 = (0.33 * lambda * sqrtfc_MPa) * bo * d * 1000; // kN

  const Vc = Math.min(Vc1, Vc2, Vc3); // kN
  const phi_Vc = phi_v * Vc;

  // Verificar si cumple
  const OK = Pu_kN <= phi_Vc;
  const DCR = Pu_kN / phi_Vc; // relación demanda/capacidad

  return {
    d_m: d.toFixed(3),
    bo_m: bo.toFixed(3),
    beta_c: beta_c.toFixed(2),
    Vc1_kN: Vc1.toFixed(1),
    Vc2_kN: Vc2.toFixed(1),
    Vc3_kN: Vc3.toFixed(1),
    Vc_kN: Vc.toFixed(1),
    phi_Vc_kN: phi_Vc.toFixed(1),
    Pu_kN: Pu_kN.toFixed(1),
    DCR: DCR.toFixed(3),
    OK,
    status: OK ? 'CUMPLE' : 'NO CUMPLE',
  };
}

// ─── VERIFICACIÓN CORTANTE EN UNA DIRECCIÓN (NSR-10 C.11.3) ─────────────

/**
 * Cortante en una dirección (beam shear)
 * Vc = 0.17 × λ × √f'c × bw × d  (NSR-10 C.11.3.1.1)
 */
export function oneWayShear(params) {
  const {
    fc_MPa,
    h_slab,
    cover = 0.075,
    db = 0.025,
    slab_width,    // bw en dirección de análisis (m)
    Vu_kN,         // cortante último
    lambda = 1.0,
  } = params;

  const d = h_slab - cover - db;
  const phi_v = 0.75;
  const sqrtfc_MPa = Math.sqrt(fc_MPa);

  const Vc = 0.17 * lambda * sqrtfc_MPa * slab_width * d * 1000; // kN
  const phi_Vc = phi_v * Vc;
  const OK = Vu_kN <= phi_Vc;
  const DCR = Vu_kN / phi_Vc;

  return {
    d_m: d.toFixed(3),
    Vc_kN: Vc.toFixed(1),
    phi_Vc_kN: phi_Vc.toFixed(1),
    Vu_kN: Vu_kN.toFixed(1),
    DCR: DCR.toFixed(3),
    OK,
    status: OK ? 'CUMPLE' : 'NO CUMPLE',
  };
}

// ─── DISEÑO A FLEXIÓN (NSR-10 C.10) ─────────────────────────────────────

/**
 * Diseño a flexión de losa de pilotaje
 * Mu ≤ φMn = φ × As × fy × (d - a/2)
 * Donde a = As×fy / (0.85×f'c×b)
 * Rho_min = 0.0018 (temperatura y contracción, NSR-10 C.7.12.2.1)
 * Rho_min flex = max(0.25√f'c/fy, 1.4/fy) NSR-10 C.10.5
 */
export function flexuralDesign(params) {
  const {
    Mu_kNm,      // momento último (kN·m)
    fc_MPa,      // f'c MPa
    fy_MPa,      // fy MPa
    b,           // ancho de la sección (m)
    h_slab,      // espesor losa (m)
    cover = 0.075,
    db = 0.025,
  } = params;

  const d = h_slab - cover - db; // m
  const phi_b = 0.90; // factor flexión NSR-10
  const Mu_Nm = Mu_kNm * 1000; // N·m
  const fc_Pa = fc_MPa * 1e6; // Pa
  const fy_Pa = fy_MPa * 1e6; // Pa
  const b_m = b;

  // Rn = Mu / (φ × b × d²)
  const Rn = Mu_Nm / (phi_b * b_m * d ** 2); // Pa

  // ρ requerido
  const m = fy_Pa / (0.85 * fc_Pa);
  const rho_req = (1 / m) * (1 - Math.sqrt(1 - 2 * m * Rn / fy_Pa));

  // Rho mínimo NSR-10 C.10.5.1
  const rho_min_flex = Math.max(
    0.25 * Math.sqrt(fc_MPa) / fy_MPa,
    1.4 / fy_MPa
  );
  // Rho mínimo temperatura NSR-10 C.7.12.2.1
  const rho_min_temp = fy_MPa <= 280 ? 0.0020 : (fy_MPa <= 420 ? 0.0018 : 0.0018 * 420 / fy_MPa);

  const rho_design = Math.max(rho_req, rho_min_flex);

  // Rho máximo (NSR-10 C.10.3.5: εt ≥ 0.004)
  const beta1 = fc_MPa <= 28 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (fc_MPa - 28) / 7);
  const rho_bal = (0.85 * beta1 * fc_MPa / fy_MPa) * (600 / (600 + fy_MPa));
  const rho_max = 0.75 * rho_bal; // conservador

  // Área de acero requerida
  const As_req = rho_design * b_m * d; // m²
  const As_min = rho_min_flex * b_m * d;
  const As_temp = rho_min_temp * b_m * h_slab;

  // Verificar si rho_req > rho_max (necesita doble refuerzo)
  const needsDoubleReinf = rho_req > rho_max;

  // Verificar capacidad con As calculado
  const a = As_req * fy_Pa / (0.85 * fc_Pa * b_m); // m
  const Mn = As_req * fy_Pa * (d - a / 2); // N·m
  const phi_Mn = phi_b * Mn / 1000; // kN·m

  // Sugerir barras
  const barDiameters = [10, 12, 16, 19, 22, 25, 28, 32]; // mm
  const suggestions = barDiameters.map(db_mm => {
    const Ab = Math.PI * (db_mm / 1000) ** 2 / 4; // m²
    const n = Math.ceil(As_req / Ab);
    const spacing = b_m / n;
    return {
      db_mm,
      Ab_cm2: (Ab * 10000).toFixed(2),
      n,
      spacing_mm: (spacing * 1000).toFixed(0),
      As_prov_cm2: (n * Ab * 10000).toFixed(2),
      OK: spacing * 1000 >= 25 && spacing * 1000 <= 300,
    };
  }).filter(s => s.spacing_mm >= 100 && s.spacing_mm <= 300);

  return {
    d_m: d.toFixed(3),
    Rn_kPa: (Rn / 1000).toFixed(1),
    rho_req: rho_req.toFixed(6),
    rho_min_flex: rho_min_flex.toFixed(6),
    rho_max: rho_max.toFixed(6),
    rho_design: rho_design.toFixed(6),
    As_req_cm2: (As_req * 10000).toFixed(2),
    As_min_cm2: (As_min * 10000).toFixed(2),
    As_temp_cm2: (As_temp * 10000).toFixed(2),
    phi_Mn_kNm: phi_Mn.toFixed(2),
    Mu_kNm: Mu_kNm.toFixed(2),
    OK: Mu_kNm <= phi_Mn,
    status: Mu_kNm <= phi_Mn ? 'CUMPLE' : 'NO CUMPLE',
    needsDoubleReinf,
    suggestions,
    beta1: beta1.toFixed(3),
    rho_bal: rho_bal.toFixed(6),
    a_m: a.toFixed(4),
  };
}

// ─── ESPESOR MÍNIMO DE LOSA ──────────────────────────────────────────────

/**
 * Espesor mínimo recomendado para losa de pilotaje
 * Reglas prácticas:
 *   h ≥ 300 mm siempre
 *   h ≥ D_pilote × 2  (para pilotes de hasta 600mm)
 *   h verificado por punzonamiento
 */
export function minSlabThickness(params) {
  const { diameter, pileCapLoad_kN, fc_MPa, col_width = 0.4 } = params;
  const h_by_pile = Math.max(0.30, 2 * diameter);
  const h_by_rule = Math.max(0.40, diameter + 0.15);
  // Estimación preliminar por punzonamiento: h ≈ Pu / (4×(c+h)×0.33√f'c×φ)
  // Iterativo simplificado
  let h = Math.max(h_by_pile, h_by_rule);
  const phi_v = 0.75;
  const sqrtfc = Math.sqrt(fc_MPa);
  for (let iter = 0; iter < 10; iter++) {
    const d = h - 0.075 - 0.025;
    const bo = 4 * (col_width + d);
    const Vc = 0.33 * sqrtfc * bo * d * 1000;
    if (pileCapLoad_kN <= phi_v * Vc) break;
    h += 0.05;
  }
  return {
    h_min_m: h.toFixed(2),
    h_by_pile_m: h_by_pile.toFixed(2),
    h_by_rule_m: h_by_rule.toFixed(2),
  };
}

// ─── DISEÑO COMPLETO DE LOSA ─────────────────────────────────────────────

export function designPileCap(params) {
  const {
    Pu_kN, Mux_kNm = 0, Muy_kNm = 0,
    fc_MPa, fy_MPa,
    h_slab, b_slab, l_slab,
    cover = 0.075, db = 0.025,
    col_width = 0.4, col_depth = 0.4,
    pilePositions,
    pileCapacityAdm_kN,
  } = params;

  // Cortante crítico para verificaciones (simplificado: asumimos Vu ≈ reacción pilote más alejado)
  const Vu_x = Math.abs(Pu_kN / 2);
  const Vu_y = Math.abs(Pu_kN / 2);

  const punching = punchingShear({
    fc_MPa, h_slab, cover, db,
    col_width, col_depth,
    Pu_kN,
  });

  const shear_x = oneWayShear({
    fc_MPa, h_slab, cover, db,
    slab_width: l_slab,
    Vu_kN: Vu_x,
  });

  const shear_y = oneWayShear({
    fc_MPa, h_slab, cover, db,
    slab_width: b_slab,
    Vu_kN: Vu_y,
  });

  // Momento de diseño en cara de columna (simplificado)
  // Mu ≈ Q_pile × dist_centro_pilote_a_cara_columna
  const lever_x = b_slab / 2 - col_width / 2;
  const lever_y = l_slab / 2 - col_depth / 2;
  const Mu_x = (Pu_kN / 2 + Muy_kNm / lever_x) * (lever_x - 0.0);
  const Mu_y = (Pu_kN / 2 + Mux_kNm / lever_y) * (lever_y - 0.0);

  const flex_x = flexuralDesign({
    Mu_kNm: Math.abs(Mu_x),
    fc_MPa, fy_MPa,
    b: l_slab,
    h_slab, cover, db,
  });

  const flex_y = flexuralDesign({
    Mu_kNm: Math.abs(Mu_y),
    fc_MPa, fy_MPa,
    b: b_slab,
    h_slab, cover, db,
  });

  return {
    punching,
    shear_x,
    shear_y,
    flex_x: { ...flex_x, Mu_kNm: Math.abs(Mu_x).toFixed(2) },
    flex_y: { ...flex_y, Mu_kNm: Math.abs(Mu_y).toFixed(2) },
    allOK: punching.OK && shear_x.OK && shear_y.OK && flex_x.OK && flex_y.OK,
  };
}
