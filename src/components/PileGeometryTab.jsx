import React from 'react';
import { Ep_pile } from '../calculations/settlements.js';

export default function PileGeometryTab({ pile, setPile }) {
  const update = (field, value) => setPile(prev => ({ ...prev, [field]: value }));

  const perimeter = pile.shape === 'square'
    ? (4 * pile.diameter).toFixed(3)
    : (Math.PI * pile.diameter).toFixed(3);
  const tipArea = pile.shape === 'square'
    ? (pile.diameter ** 2).toFixed(4)
    : (Math.PI * pile.diameter ** 2 / 4).toFixed(4);
  const Ep = Ep_pile(pile.material, pile.fc_MPa, pile.fy_MPa).toFixed(0);
  const slenderness = (pile.length / pile.diameter).toFixed(1);

  const pileVolume = parseFloat(tipArea) * pile.length;
  const pileSelfWeight = pileVolume * (pile.material === 'steel' ? 78.5 : 24);

  return (
    <div>
      <div className="grid-2">
        {/* Geometría */}
        <div className="card">
          <div className="card-header">
            <span className="icon">📐</span>
            <h2>Geometría del Pilote</h2>
          </div>
          <div className="card-body">
            <div className="grid-2" style={{ marginBottom: '1rem' }}>
              <div className="field">
                <label>Tipo de sección</label>
                <select value={pile.shape} onChange={e => update('shape', e.target.value)}>
                  <option value="circular">Circular</option>
                  <option value="square">Cuadrada</option>
                </select>
              </div>
              <div className="field">
                <label>{pile.shape === 'circular' ? 'Diámetro' : 'Lado'} (m)</label>
                <input type="number" step="0.05" min="0.1" max="3"
                  value={pile.diameter}
                  onChange={e => update('diameter', parseFloat(e.target.value) || 0.4)} />
                <span className="unit">metros – Rango típico: 0.25 a 2.0 m</span>
              </div>
              <div className="field">
                <label>Longitud total del pilote (m)</label>
                <input type="number" step="0.5" min="1"
                  value={pile.length}
                  onChange={e => update('length', parseFloat(e.target.value) || 10)} />
              </div>
              <div className="field">
                <label>Tipo de instalación</label>
                <select value={pile.installationType} onChange={e => update('installationType', e.target.value)}>
                  <option value="driven">Hincado (desplazamiento)</option>
                  <option value="bored">Perforado (sin desplazamiento)</option>
                  <option value="cfa">CFA (tornillo continuo)</option>
                  <option value="micropile">Micropilote</option>
                </select>
              </div>
            </div>

            <div className="section-title">Propiedades calculadas</div>
            <div className="grid-4">
              <div className="result-box">
                <div className="label">Perímetro</div>
                <div className="value" style={{ fontSize: '1.1rem' }}>{perimeter} m</div>
              </div>
              <div className="result-box">
                <div className="label">Área punta</div>
                <div className="value" style={{ fontSize: '1.1rem' }}>{tipArea} m²</div>
              </div>
              <div className="result-box">
                <div className="label">L/D (esbeltez)</div>
                <div className="value" style={{ fontSize: '1.1rem' }}>{slenderness}</div>
              </div>
              <div className="result-box">
                <div className="label">Peso propio</div>
                <div className="value" style={{ fontSize: '1.1rem' }}>{(pileSelfWeight).toFixed(1)} kN</div>
              </div>
            </div>
          </div>
        </div>

        {/* Material */}
        <div className="card">
          <div className="card-header">
            <span className="icon">🏗️</span>
            <h2>Material y Resistencia</h2>
          </div>
          <div className="card-body">
            <div className="grid-2" style={{ marginBottom: '1rem' }}>
              <div className="field">
                <label>Material del pilote</label>
                <select value={pile.material} onChange={e => update('material', e.target.value)}>
                  <option value="concrete">Concreto reforzado</option>
                  <option value="prestressed">Concreto pretensado</option>
                  <option value="steel">Acero</option>
                  <option value="wood">Madera</option>
                </select>
              </div>
              {(pile.material === 'concrete' || pile.material === 'prestressed') && (
                <>
                  <div className="field">
                    <label>f'c (MPa) – NSR-10 C.5.1</label>
                    <input type="number" step="1" min="17" max="70"
                      value={pile.fc_MPa}
                      onChange={e => update('fc_MPa', parseFloat(e.target.value) || 28)} />
                    <span className="unit">Mín. NSR-10: 21 MPa para pilotes</span>
                  </div>
                  <div className="field">
                    <label>fy (MPa) – Refuerzo longitudinal</label>
                    <input type="number" step="10" min="240" max="520"
                      value={pile.fy_MPa}
                      onChange={e => update('fy_MPa', parseFloat(e.target.value) || 420)} />
                  </div>
                  <div className="field">
                    <label>ρ acero longitudinal (%)</label>
                    <input type="number" step="0.1" min="0.5" max="8"
                      value={pile.rho_long || 1.5}
                      onChange={e => update('rho_long', parseFloat(e.target.value) || 1.5)} />
                    <span className="unit">NSR-10 C.21.6.4.3: ρ mín = 0.01</span>
                  </div>
                </>
              )}
            </div>

            <div className="section-title">Módulo de elasticidad calculado</div>
            <div className="result-box">
              <div className="label">Ep (módulo pilote)</div>
              <div className="value">{(parseFloat(Ep) / 1000).toFixed(0)} GPa = {Ep} MPa</div>
            </div>

            <div className="section-title" style={{ marginTop: '1rem' }}>Capacidad estructural axial</div>
            <StructuralCapacity pile={pile} />
          </div>
        </div>
      </div>

      {/* Diagrama del pilote */}
      <div className="card">
        <div className="card-header">
          <span className="icon">🖼️</span>
          <h2>Vista del Pilote</h2>
        </div>
        <div className="card-body" style={{ display: 'flex', justifyContent: 'center' }}>
          <PileDiagram pile={pile} />
        </div>
      </div>

      {/* NSR-10 requisitos */}
      <div className="card">
        <div className="card-header">
          <span className="icon">📋</span>
          <h2>Requisitos NSR-10 para Pilotes (Cap. C.21.6)</h2>
        </div>
        <div className="card-body">
          <NSR10Requirements pile={pile} />
        </div>
      </div>
    </div>
  );
}

function StructuralCapacity({ pile }) {
  const tipArea = pile.shape === 'square'
    ? pile.diameter ** 2
    : Math.PI * pile.diameter ** 2 / 4; // m²

  let Pn_kN = 0;
  let phi = 0.65;

  if (pile.material === 'concrete' || pile.material === 'prestressed') {
    const fc = pile.fc_MPa * 1000; // kPa
    const fy = pile.fy_MPa * 1000; // kPa
    const rho = (pile.rho_long || 1.5) / 100;
    const Ag = tipArea; // m²
    const As_long = rho * Ag;
    const Ac = Ag - As_long;
    // NSR-10 C.10.3.6: Pn = 0.80 × [0.85×f'c×(Ag-Ast) + fy×Ast]
    Pn_kN = 0.80 * (0.85 * fc * Ac + fy * As_long); // kN
    phi = 0.65;
  } else if (pile.material === 'steel') {
    const fy = pile.fy_MPa * 1000;
    const t = 0.012; // espesor de pared asumido 12mm
    const As_steel = Math.PI * pile.diameter * t; // m² (sección hueca aprox)
    Pn_kN = fy * As_steel;
    phi = 0.90;
  }

  const phi_Pn = phi * Pn_kN;

  return (
    <div className="grid-3">
      <div className="result-box green">
        <div className="label">Pn (nominal)</div>
        <div className="value">{(Pn_kN / 1000).toFixed(2)} MN</div>
      </div>
      <div className="result-box green">
        <div className="label">φPn (diseño)</div>
        <div className="value">{(phi_Pn / 1000).toFixed(2)} MN</div>
      </div>
      <div className="result-box">
        <div className="label">φ factor</div>
        <div className="value">{phi}</div>
      </div>
    </div>
  );
}

function NSR10Requirements({ pile }) {
  const checks = [];
  const Ag = pile.shape === 'square'
    ? pile.diameter ** 2
    : Math.PI * pile.diameter ** 2 / 4;

  if (pile.material === 'concrete' || pile.material === 'prestressed') {
    checks.push({
      ref: 'NSR-10 C.21.6.4.3a',
      desc: 'f\'c mínimo 21 MPa',
      value: `f'c = ${pile.fc_MPa} MPa`,
      ok: pile.fc_MPa >= 21,
    });
    checks.push({
      ref: 'NSR-10 C.21.6.4.3b',
      desc: 'ρ longitudinal ≥ 1% y ≤ 8%',
      value: `ρ = ${pile.rho_long || 1.5}%`,
      ok: (pile.rho_long || 1.5) >= 1.0 && (pile.rho_long || 1.5) <= 8.0,
    });
    checks.push({
      ref: 'NSR-10 C.21.6.4.4',
      desc: 'Mínimo 4 barras longitudinales',
      value: 'Verificar planos',
      ok: true,
    });
  }
  checks.push({
    ref: 'NSR-10 C.21.6.3',
    desc: 'L/D ≤ 100 recomendado',
    value: `L/D = ${(pile.length / pile.diameter).toFixed(1)}`,
    ok: pile.length / pile.diameter <= 100,
  });

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Referencia</th>
            <th>Requisito</th>
            <th>Valor</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c, i) => (
            <tr key={i}>
              <td><code style={{ fontSize: '0.75rem' }}>{c.ref}</code></td>
              <td>{c.desc}</td>
              <td>{c.value}</td>
              <td>
                <span className={c.ok ? 'badge-ok' : 'badge-fail'}>
                  {c.ok ? '✓ CUMPLE' : '✗ NO CUMPLE'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PileDiagram({ pile }) {
  const svgW = 160;
  const svgH = 340;
  const pileW = pile.shape === 'circular' ? 40 : 44;
  const pileX = (svgW - pileW) / 2;

  // Scale: 300px = pile.length m
  const scale = Math.min(280 / pile.length, 20);
  const pileH = pile.length * scale;

  return (
    <svg width={svgW} height={svgH} className="pile-canvas">
      {/* Ground surface */}
      <line x1="10" y1="30" x2={svgW - 10} y2="30" stroke="#92400e" strokeWidth="3" />
      <text x={svgW / 2} y="20" textAnchor="middle" fontSize="9" fill="#92400e">Superficie</text>

      {/* Pile body */}
      <rect x={pileX} y="30" width={pileW} height={Math.min(pileH, svgH - 60)}
        fill="#93c5fd" stroke="#2563eb" strokeWidth="2" rx={pile.shape === 'circular' ? pileW / 2 : 3} />

      {/* Tip */}
      <polygon
        points={`${pileX},${30 + Math.min(pileH, svgH - 60)} ${pileX + pileW / 2},${30 + Math.min(pileH, svgH - 60) + 20} ${pileX + pileW},${30 + Math.min(pileH, svgH - 60)}`}
        fill="#1d4ed8" />

      {/* Dimensions */}
      <line x1={pileX - 15} y1="30" x2={pileX - 15} y2={30 + Math.min(pileH, svgH - 60)}
        stroke="#64748b" strokeWidth="1" markerEnd="url(#arrow)" />
      <text x={pileX - 18} y={30 + Math.min(pileH, svgH - 60) / 2}
        textAnchor="end" fontSize="9" fill="#475569">
        L={pile.length}m
      </text>

      {/* Diameter label */}
      <line x1={pileX} y1={svgH - 20} x2={pileX + pileW} y2={svgH - 20}
        stroke="#64748b" strokeWidth="1" />
      <text x={pileX + pileW / 2} y={svgH - 8} textAnchor="middle" fontSize="9" fill="#475569">
        {pile.shape === 'circular' ? 'D' : 'B'}={pile.diameter}m
      </text>

      {/* Material label */}
      <text x={pileX + pileW / 2} y={30 + Math.min(pileH, svgH - 60) / 2}
        textAnchor="middle" fontSize="8" fill="#1e3a5f" fontWeight="bold">
        {pile.material === 'concrete' ? 'H.A.' : pile.material.toUpperCase()}
      </text>
    </svg>
  );
}
