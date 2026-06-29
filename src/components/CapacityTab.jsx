import React, { useMemo, useState } from 'react';
import { computeEffectiveStress, getPileLayers } from '../calculations/soilProfile.js';
import { runAllMethods } from '../calculations/pileCapacity.js';

export default function CapacityTab({ layers, pile, waterTable }) {
  const [FS, setFS] = useState(3.0);
  const [isDisplacement, setIsDisplacement] = useState(true);
  const [expandedMethod, setExpandedMethod] = useState(null);

  const { processedLayers, pileLayers, results } = useMemo(() => {
    if (!layers.length || !pile.length) return { processedLayers: [], pileLayers: [], results: [] };
    const proc = computeEffectiveStress(layers, waterTable);
    const pLayers = getPileLayers(proc, pile.length);
    const res = runAllMethods(pLayers, pile, proc, { FS, isDisplacement });
    return { processedLayers: proc, pileLayers: pLayers, results: res };
  }, [layers, pile, waterTable, FS, isDisplacement]);

  if (!layers.length) {
    return (
      <div className="alert alert-warning">
        ⚠️ Defina primero el perfil del suelo en la pestaña "Perfil del Suelo".
      </div>
    );
  }

  const bestAdm = results.length > 0
    ? Math.min(...results.map(r => r.Qadm_kN))
    : 0;

  return (
    <div>
      {/* Parámetros */}
      <div className="card">
        <div className="card-header">
          <span className="icon">⚙️</span>
          <h2>Parámetros de Cálculo</h2>
        </div>
        <div className="card-body">
          <div className="grid-4">
            <div className="field">
              <label>Factor de seguridad (FS)</label>
              <select value={FS} onChange={e => setFS(parseFloat(e.target.value))}>
                <option value={2.0}>2.0 (carga temporal, FS mínimo)</option>
                <option value={2.5}>2.5 (uso normal)</option>
                <option value={3.0}>3.0 (NSR-10 recomendado)</option>
                <option value={3.5}>3.5 (alta incertidumbre)</option>
              </select>
              <span className="unit">NSR-10 C.21.6.1: FS ≥ 2.5 a 3.0</span>
            </div>
            <div className="field">
              <label>Tipo de instalación</label>
              <select value={isDisplacement ? 'driven' : 'bored'}
                onChange={e => setIsDisplacement(e.target.value === 'driven')}>
                <option value="driven">Hincado (desplazamiento)</option>
                <option value="bored">Perforado (sin desplazamiento)</option>
              </select>
            </div>
            <div className="result-box green" style={{ gridColumn: 'span 2' }}>
              <div className="label">Capacidad admisible recomendada (mínimo de todos los métodos)</div>
              <div className="value">{bestAdm.toFixed(1)} kN = {(bestAdm / 1000).toFixed(3)} MN</div>
            </div>
          </div>
        </div>
      </div>

      {/* Resumen comparativo */}
      <div className="card">
        <div className="card-header">
          <span className="icon">📊</span>
          <h2>Comparación de Métodos de Cálculo</h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Método</th>
                  <th>Qs (fricción) kN</th>
                  <th>Qp (punta) kN</th>
                  <th>Qu (última) kN</th>
                  <th>Qu (MN)</th>
                  <th>Qadm (FS={FS}) kN</th>
                  <th>%Qs / %Qp</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <strong style={{ color: '#1e3a5f' }}>{r.method}</strong>
                    </td>
                    <td>{r.Qs_kN.toFixed(1)}</td>
                    <td>{r.Qp_kN.toFixed(1)}</td>
                    <td style={{ fontWeight: 700 }}>{r.Qu_kN.toFixed(1)}</td>
                    <td>{(r.Qu_kN / 1000).toFixed(3)}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>{r.Qadm_kN.toFixed(1)}</td>
                    <td>
                      <span className="badge-info">
                        {(r.Qs_kN / r.Qu_kN * 100).toFixed(0)}% / {(r.Qp_kN / r.Qu_kN * 100).toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5}><strong>Capacidad admisible de diseño (mínimo conservador)</strong></td>
                  <td style={{ color: '#dc2626', fontSize: '1rem' }}><strong>{bestAdm.toFixed(1)} kN</strong></td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Detalle por método */}
      <div className="card">
        <div className="card-header">
          <span className="icon">🔍</span>
          <h2>Detalle de Cálculo por Método</h2>
        </div>
        <div className="card-body" style={{ padding: '0.5rem' }}>
          {results.map((r, i) => (
            <MethodDetail
              key={i}
              result={r}
              FS={FS}
              expanded={expandedMethod === i}
              onToggle={() => setExpandedMethod(expandedMethod === i ? null : i)}
            />
          ))}
        </div>
      </div>

      {/* Diagrama de barras */}
      <CapacityChart results={results} FS={FS} />
    </div>
  );
}

function MethodDetail({ result, FS, expanded, onToggle }) {
  const { method, Qs_kN, Qp_kN, Qu_kN, Qadm_kN, layerResults, tipResult, details } = result;

  return (
    <div className="method-card">
      <div className="method-card-header" onClick={onToggle}>
        <span>{method}</span>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <span style={{ color: '#475569' }}>
            Qs = {Qs_kN.toFixed(0)} kN | Qp = {Qp_kN.toFixed(0)} kN | Qu = {Qu_kN.toFixed(0)} kN
          </span>
          <span style={{ color: '#059669', fontSize: '1rem', fontWeight: 800 }}>
            Qadm = {Qadm_kN.toFixed(0)} kN
          </span>
          <span>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {expanded && (
        <div className="method-card-body">
          {/* Fricción lateral */}
          {layerResults && layerResults.length > 0 && (
            <>
              <div className="section-title">Resistencia por fricción lateral</div>
              <div className="table-wrap" style={{ marginBottom: '1rem' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Capa</th>
                      <th>Profundidad</th>
                      {layerResults[0].alpha !== undefined && <th>α</th>}
                      {layerResults[0].Su_kPa !== undefined && <th>Su (kPa)</th>}
                      {layerResults[0].beta !== undefined && <th>β</th>}
                      {layerResults[0].phi_deg !== undefined && <th>φ (°)</th>}
                      {layerResults[0].sigmaVeff_mid !== undefined && <th>σ'v medio (kPa)</th>}
                      {layerResults[0].N_spt !== undefined && <th>N-SPT</th>}
                      {layerResults[0].qs_kPa !== undefined && <th>qs (kPa)</th>}
                      {layerResults[0].fs_kPa !== undefined && <th>fs (kPa)</th>}
                      <th>As (m²)</th>
                      <th>Qs_i (kN)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {layerResults.map((lr, i) => (
                      <tr key={i}>
                        <td>{lr.layer}</td>
                        <td>{lr.depth} m</td>
                        {lr.alpha !== undefined && <td>{lr.alpha}</td>}
                        {lr.Su_kPa !== undefined && <td>{lr.Su_kPa}</td>}
                        {lr.beta !== undefined && <td>{lr.beta}</td>}
                        {lr.phi_deg !== undefined && <td>{lr.phi_deg}</td>}
                        {lr.sigmaVeff_mid !== undefined && <td>{lr.sigmaVeff_mid}</td>}
                        {lr.N_spt !== undefined && <td>{lr.N_spt}</td>}
                        {lr.qs_kPa !== undefined && <td>{lr.qs_kPa}</td>}
                        {lr.fs_kPa !== undefined && <td>{lr.fs_kPa}</td>}
                        <td>{lr.As_m2}</td>
                        <td style={{ fontWeight: 700 }}>{lr.Qs_kN}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={Object.keys(layerResults[0]).length - 1}>
                        <strong>Total Qs (fricción)</strong>
                      </td>
                      <td><strong>{Qs_kN.toFixed(2)} kN</strong></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}

          {/* Método λ tiene detalles diferentes */}
          {details && (
            <>
              <div className="section-title">Parámetros del método</div>
              <div className="grid-4" style={{ marginBottom: '1rem' }}>
                {Object.entries(details).map(([k, v]) => (
                  <div key={k} className="result-box">
                    <div className="label">{k.replace(/_/g, ' ')}</div>
                    <div className="value" style={{ fontSize: '0.9rem' }}>{v}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Punta */}
          {tipResult && (
            <>
              <div className="section-title">Resistencia en punta</div>
              <div className="grid-4">
                {Object.entries(tipResult).map(([k, v]) => (
                  <div key={k} className="result-box">
                    <div className="label">{k.replace(/_/g, ' ')}</div>
                    <div className="value" style={{ fontSize: '0.9rem' }}>{v}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Resumen final */}
          <div className="section-title" style={{ marginTop: '1rem' }}>Resumen del método</div>
          <div className="grid-4">
            <div className="result-box">
              <div className="label">Qs – Fricción</div>
              <div className="value">{Qs_kN.toFixed(1)} kN</div>
            </div>
            <div className="result-box">
              <div className="label">Qp – Punta</div>
              <div className="value">{Qp_kN.toFixed(1)} kN</div>
            </div>
            <div className="result-box orange">
              <div className="label">Qu – Capacidad última</div>
              <div className="value">{Qu_kN.toFixed(1)} kN</div>
            </div>
            <div className="result-box green">
              <div className="label">Qadm = Qu / FS({FS})</div>
              <div className="value">{Qadm_kN.toFixed(1)} kN</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CapacityChart({ results, FS }) {
  if (!results.length) return null;
  const maxQu = Math.max(...results.map(r => r.Qu_kN));

  return (
    <div className="card">
      <div className="card-header">
        <span className="icon">📉</span>
        <h2>Gráfica Comparativa de Capacidad</h2>
      </div>
      <div className="card-body">
        {results.map((r, i) => {
          const pctQs = r.Qu_kN > 0 ? (r.Qs_kN / r.Qu_kN) * 100 : 0;
          const pctQp = 100 - pctQs;
          const barW = Math.max(10, (r.Qu_kN / maxQu) * 100);

          return (
            <div key={i} style={{ marginBottom: '0.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 3 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, minWidth: 250, color: '#1e3a5f' }}>
                  {r.method}
                </span>
                <span style={{ fontSize: '0.75rem', color: '#475569' }}>
                  Qu = {r.Qu_kN.toFixed(0)} kN | Qadm = {r.Qadm_kN.toFixed(0)} kN
                </span>
              </div>
              <div style={{ display: 'flex', height: 20, borderRadius: 4, overflow: 'hidden', width: `${barW}%`, border: '1px solid #e2e8f0' }}>
                <div style={{ width: `${pctQs}%`, background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '0.65rem', color: '#fff', fontWeight: 700 }}>Qs</span>
                </div>
                <div style={{ width: `${pctQp}%`, background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '0.65rem', color: '#fff', fontWeight: 700 }}>Qp</span>
                </div>
              </div>
            </div>
          );
        })}

        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '1rem', fontSize: '0.75rem' }}>
          <span><span style={{ background: '#3b82f6', padding: '2px 8px', borderRadius: 3, color: '#fff' }}>Qs</span> Fricción lateral</span>
          <span><span style={{ background: '#f59e0b', padding: '2px 8px', borderRadius: 3, color: '#fff' }}>Qp</span> Resistencia en punta</span>
        </div>
      </div>
    </div>
  );
}
