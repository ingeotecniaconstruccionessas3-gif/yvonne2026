import React, { useState, useMemo } from 'react';
import { loadCombinations, designPileCap, punchingShear, oneWayShear, flexuralDesign, minSlabThickness } from '../calculations/slabDesign.js';
import { generatePilePositions, pileLoadDistribution } from '../calculations/pileGroup.js';

export default function SlabTab({ pile }) {
  const [loads, setLoads] = useState({
    D: 1500, L: 800, Lr: 0, S: 0, W: 200, E: 300,
    Mx_D: 50, Mx_L: 30, Mx_W: 80, Mx_E: 120,
    My_D: 50, My_L: 30, My_W: 80, My_E: 120,
    Vx_D: 0, Vx_L: 0, Vy_D: 0, Vy_L: 0,
  });

  const [slab, setSlab] = useState({
    fc_MPa: 28,
    fy_MPa: 420,
    h: 0.80,
    b: 3.0,
    l: 3.0,
    cover: 0.075,
    db: 0.025,
    col_width: 0.40,
    col_depth: 0.40,
    rows: 2,
    cols: 2,
    spacing: 1.2,
  });

  const updateLoad = (k, v) => setLoads(prev => ({ ...prev, [k]: parseFloat(v) || 0 }));
  const updateSlab = (k, v) => setSlab(prev => ({ ...prev, [k]: parseFloat(v) || 0 }));

  const { combos, design, criticalCombo } = useMemo(() => {
    const c = loadCombinations(loads);
    const critical = c.reduce((a, b) => b.Pu > a.Pu ? b : a, c[0]);
    const d = designPileCap({
      Pu_kN: critical.Pu,
      Mux_kNm: critical.Mux,
      Muy_kNm: critical.Muy,
      fc_MPa: slab.fc_MPa,
      fy_MPa: slab.fy_MPa,
      h_slab: slab.h,
      b_slab: slab.b,
      l_slab: slab.l,
      cover: slab.cover,
      db: slab.db,
      col_width: slab.col_width,
      col_depth: slab.col_depth,
    });
    return { combos: c, design: d, criticalCombo: critical };
  }, [loads, slab]);

  const minH = useMemo(() => minSlabThickness({
    diameter: pile.diameter,
    pileCapLoad_kN: criticalCombo?.Pu || 1000,
    fc_MPa: slab.fc_MPa,
    col_width: slab.col_width,
  }), [pile.diameter, criticalCombo, slab.fc_MPa, slab.col_width]);

  return (
    <div>
      {/* Cargas de servicio */}
      <div className="card">
        <div className="card-header">
          <span className="icon">⚡</span>
          <h2>Cargas de Servicio (sin mayorar)</h2>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            Las cargas se mayorarán automáticamente usando las <strong>7 combinaciones NSR-10 B.2.4</strong>
          </div>
          <div className="section-title">Cargas axiales (kN)</div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            {[
              ['D', 'Carga muerta D (kN)'],
              ['L', 'Carga viva L (kN)'],
              ['W', 'Viento W (kN)'],
              ['E', 'Sismo E (kN)'],
              ['Lr', 'Techo Lr (kN)'],
              ['S', 'Nieve S (kN)'],
            ].map(([k, label]) => (
              <div key={k} className="field">
                <label>{label}</label>
                <input type="number" step="10" value={loads[k] || 0}
                  onChange={e => updateLoad(k, e.target.value)} />
              </div>
            ))}
          </div>

          <div className="section-title">Momentos eje X (kN·m)</div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            {[['Mx_D', 'Mx muerta'], ['Mx_L', 'Mx viva'], ['Mx_W', 'Mx viento'], ['Mx_E', 'Mx sismo']].map(([k, label]) => (
              <div key={k} className="field">
                <label>{label}</label>
                <input type="number" step="5" value={loads[k] || 0}
                  onChange={e => updateLoad(k, e.target.value)} />
              </div>
            ))}
          </div>

          <div className="section-title">Momentos eje Y (kN·m)</div>
          <div className="grid-4">
            {[['My_D', 'My muerta'], ['My_L', 'My viva'], ['My_W', 'My viento'], ['My_E', 'My sismo']].map(([k, label]) => (
              <div key={k} className="field">
                <label>{label}</label>
                <input type="number" step="5" value={loads[k] || 0}
                  onChange={e => updateLoad(k, e.target.value)} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Combinaciones de carga */}
      <div className="card">
        <div className="card-header">
          <span className="icon">🔀</span>
          <h2>Combinaciones de Carga NSR-10 B.2.4</h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Combinación</th>
                  <th>Pu (kN)</th>
                  <th>Mux (kN·m)</th>
                  <th>Muy (kN·m)</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {combos.map((c, i) => (
                  <tr key={i} style={{ background: c.isCritical ? '#fef9c3' : '' }}>
                    <td style={{ fontWeight: c.isCritical ? 700 : 400 }}>
                      {c.name}
                      {c.isCritical && <span className="badge-warn" style={{ marginLeft: 8 }}>CRÍTICA</span>}
                    </td>
                    <td style={{ fontWeight: c.isCritical ? 700 : 400 }}>{c.Pu.toFixed(1)}</td>
                    <td>{c.Mux.toFixed(1)}</td>
                    <td>{c.Muy.toFixed(1)}</td>
                    <td>
                      {c.isCritical
                        ? <span className="badge-warn">GOVERNA</span>
                        : <span className="badge-info">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dimensionamiento de losa */}
      <div className="card">
        <div className="card-header">
          <span className="icon">📏</span>
          <h2>Dimensiones de la Losa de Pilotaje (Pile Cap)</h2>
        </div>
        <div className="card-body">
          <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
            Espesor mínimo recomendado: <strong>{minH.h_min_m} m</strong>
            &nbsp;(por 2D = {minH.h_by_pile_m} m, regla práctica = {minH.h_by_rule_m} m, punzonamiento iterado)
          </div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            <div className="field">
              <label>Espesor losa h (m)</label>
              <input type="number" step="0.05" min="0.3"
                value={slab.h} onChange={e => updateSlab('h', e.target.value)} />
              <span className={`unit ${slab.h < parseFloat(minH.h_min_m) ? 'badge-fail' : 'badge-ok'}`} style={{ marginTop: 2 }}>
                {slab.h < parseFloat(minH.h_min_m) ? 'INSUFICIENTE' : 'OK'}
              </span>
            </div>
            <div className="field">
              <label>Ancho losa B (m)</label>
              <input type="number" step="0.1" min="0.5"
                value={slab.b} onChange={e => updateSlab('b', e.target.value)} />
            </div>
            <div className="field">
              <label>Largo losa L (m)</label>
              <input type="number" step="0.1" min="0.5"
                value={slab.l} onChange={e => updateSlab('l', e.target.value)} />
            </div>
            <div className="field">
              <label>Recubrimiento (m)</label>
              <input type="number" step="0.005" min="0.04"
                value={slab.cover} onChange={e => updateSlab('cover', e.target.value)} />
              <span className="unit">NSR-10 C.7.7: mín 75mm en contacto suelo</span>
            </div>
            <div className="field">
              <label>Diámetro barras principal (m)</label>
              <input type="number" step="0.002" min="0.01"
                value={slab.db} onChange={e => updateSlab('db', e.target.value)} />
            </div>
            <div className="field">
              <label>Ancho columna (m)</label>
              <input type="number" step="0.05" min="0.2"
                value={slab.col_width} onChange={e => updateSlab('col_width', e.target.value)} />
            </div>
            <div className="field">
              <label>Profundidad columna (m)</label>
              <input type="number" step="0.05" min="0.2"
                value={slab.col_depth} onChange={e => updateSlab('col_depth', e.target.value)} />
            </div>
          </div>

          <div className="section-title">Materiales</div>
          <div className="grid-4">
            <div className="field">
              <label>f'c concreto (MPa)</label>
              <input type="number" step="1" min="21"
                value={slab.fc_MPa} onChange={e => updateSlab('fc_MPa', e.target.value)} />
            </div>
            <div className="field">
              <label>fy acero (MPa)</label>
              <input type="number" step="10" min="240"
                value={slab.fy_MPa} onChange={e => updateSlab('fy_MPa', e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* Resultados del diseño */}
      {design && (
        <>
          {/* Estado general */}
          <div className="card" style={{ borderTop: `4px solid ${design.allOK ? '#059669' : '#dc2626'}` }}>
            <div className="card-header" style={{ background: design.allOK ? '#065f46' : '#7f1d1d' }}>
              <span className="icon">{design.allOK ? '✅' : '❌'}</span>
              <h2>{design.allOK ? 'LOSA CUMPLE – Todos los chequeos OK' : 'LOSA NO CUMPLE – Revisar diseño'}</h2>
            </div>
            <div className="card-body">
              <div className="grid-4">
                <StatusBox label="Punzonamiento" ok={design.punching.OK} dcr={design.punching.DCR} />
                <StatusBox label="Cortante X" ok={design.shear_x.OK} dcr={design.shear_x.DCR} />
                <StatusBox label="Cortante Y" ok={design.shear_y.OK} dcr={design.shear_y.DCR} />
                <StatusBox label="Flexión X" ok={design.flex_x.OK} dcr={null} />
              </div>
            </div>
          </div>

          {/* Punzonamiento */}
          <DesignResultCard
            title="Verificación Punzonamiento (NSR-10 C.11.12)"
            icon="⬛"
            result={design.punching}
            fields={[
              ['d (m)', 'd_m'],
              ['bo (m)', 'bo_m'],
              ['βc', 'beta_c'],
              ['Vc1 (kN)', 'Vc1_kN'],
              ['Vc2 (kN)', 'Vc2_kN'],
              ['Vc3 (kN)', 'Vc3_kN'],
              ['Vc = mín (kN)', 'Vc_kN'],
              ['φVc (kN)', 'phi_Vc_kN'],
              ['Pu (kN)', 'Pu_kN'],
              ['DCR', 'DCR'],
            ]}
          />

          {/* Cortante */}
          <div className="grid-2">
            <DesignResultCard
              title="Cortante en una dirección – eje X (NSR-10 C.11.3)"
              icon="↔️"
              result={design.shear_x}
              fields={[
                ['d (m)', 'd_m'],
                ['Vc (kN)', 'Vc_kN'],
                ['φVc (kN)', 'phi_Vc_kN'],
                ['Vu (kN)', 'Vu_kN'],
                ['DCR', 'DCR'],
              ]}
            />
            <DesignResultCard
              title="Cortante en una dirección – eje Y (NSR-10 C.11.3)"
              icon="↕️"
              result={design.shear_y}
              fields={[
                ['d (m)', 'd_m'],
                ['Vc (kN)', 'Vc_kN'],
                ['φVc (kN)', 'phi_Vc_kN'],
                ['Vu (kN)', 'Vu_kN'],
                ['DCR', 'DCR'],
              ]}
            />
          </div>

          {/* Flexión */}
          <div className="grid-2">
            <FlexureCard title="Diseño Flexión – eje X" result={design.flex_x} />
            <FlexureCard title="Diseño Flexión – eje Y" result={design.flex_y} />
          </div>
        </>
      )}
    </div>
  );
}

function StatusBox({ label, ok, dcr }) {
  return (
    <div className={`result-box ${ok ? 'green' : 'orange'}`}>
      <div className="label">{label}</div>
      <div className="value" style={{ fontSize: '1rem' }}>
        <span className={ok ? 'badge-ok' : 'badge-fail'}>{ok ? '✓ CUMPLE' : '✗ FALLA'}</span>
      </div>
      {dcr !== null && <div style={{ fontSize: '0.75rem', marginTop: 4, color: ok ? '#15803d' : '#dc2626' }}>
        DCR = {parseFloat(dcr).toFixed(3)}
      </div>}
    </div>
  );
}

function DesignResultCard({ title, icon, result, fields }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${result.OK ? '#059669' : '#dc2626'}` }}>
      <div className="card-header">
        <span className="icon">{icon}</span>
        <h2>{title}</h2>
        <span className={`badge-${result.OK ? 'ok' : 'fail'}`} style={{ marginLeft: 'auto' }}>
          {result.status}
        </span>
      </div>
      <div className="card-body">
        <div className="grid-4">
          {fields.map(([label, key]) => (
            <div key={key} className="result-box">
              <div className="label">{label}</div>
              <div className="value" style={{ fontSize: '0.9rem' }}>{result[key]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FlexureCard({ title, result }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${result.OK ? '#059669' : '#dc2626'}` }}>
      <div className="card-header">
        <span className="icon">↩️</span>
        <h2>{title}</h2>
        <span className={`badge-${result.OK ? 'ok' : 'fail'}`} style={{ marginLeft: 'auto' }}>
          {result.status}
        </span>
      </div>
      <div className="card-body">
        <div className="grid-4" style={{ marginBottom: '1rem' }}>
          <div className="result-box">
            <div className="label">Mu (kN·m)</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{result.Mu_kNm}</div>
          </div>
          <div className="result-box">
            <div className="label">φMn (kN·m)</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{result.phi_Mn_kNm}</div>
          </div>
          <div className="result-box">
            <div className="label">As req (cm²/m)</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{result.As_req_cm2}</div>
          </div>
          <div className="result-box">
            <div className="label">As mín (cm²/m)</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{result.As_min_cm2}</div>
          </div>
          <div className="result-box">
            <div className="label">ρ diseño</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{(parseFloat(result.rho_design) * 100).toFixed(4)}%</div>
          </div>
          <div className="result-box">
            <div className="label">ρ mín flex</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{(parseFloat(result.rho_min_flex) * 100).toFixed(4)}%</div>
          </div>
          <div className="result-box">
            <div className="label">ρ máx</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{(parseFloat(result.rho_max) * 100).toFixed(4)}%</div>
          </div>
          <div className="result-box">
            <div className="label">β1</div>
            <div className="value" style={{ fontSize: '0.9rem' }}>{result.beta1}</div>
          </div>
        </div>

        {result.suggestions && result.suggestions.length > 0 && (
          <>
            <div className="section-title">Opciones de refuerzo sugerido</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ø (mm)</th>
                    <th>Ab (cm²)</th>
                    <th># barras</th>
                    <th>Espaciamiento (mm)</th>
                    <th>As prov (cm²)</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {result.suggestions.map((s, i) => (
                    <tr key={i} style={{ background: s.OK ? '' : '#fef2f2' }}>
                      <td>Ø{s.db_mm}</td>
                      <td>{s.Ab_cm2}</td>
                      <td>{s.n}</td>
                      <td>{s.spacing_mm}</td>
                      <td>{s.As_prov_cm2}</td>
                      <td><span className={s.OK ? 'badge-ok' : 'badge-warn'}>{s.OK ? 'OK' : 'Revisar'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
