import React, { useState, useMemo } from 'react';
import { elasticSettlement, Es_from_SPT, Es_from_Su, Ep_pile } from '../calculations/settlements.js';
import { computeEffectiveStress, getPileLayers } from '../calculations/soilProfile.js';
import { runAllMethods } from '../calculations/pileCapacity.js';

export default function SettlementsTab({ layers, pile, waterTable }) {
  const [params, setParams] = useState({
    Ep_custom: 0, // 0 = auto
    Es_custom: 0, // 0 = auto de SPT
    Es_tip_custom: 0,
    nu_s: 0.35,
    Cp: 0.02,
    loadFraction: 1.0, // fracción de Qadm aplicada
    Qws_fraction: 0.65, // fracción de Qu en fricción
  });
  const update = (k, v) => setParams(prev => ({ ...prev, [k]: parseFloat(v) || 0 }));

  const result = useMemo(() => {
    if (!layers.length || !pile.length) return null;
    const proc = computeEffectiveStress(layers, waterTable);
    const pLayers = getPileLayers(proc, pile.length);
    const methods = runAllMethods(pLayers, pile, proc, { FS: 3.0 });

    const Qu_avg = methods.length > 0
      ? methods.reduce((s, m) => s + m.Qu_kN, 0) / methods.length
      : 0;
    const Qs_avg = methods.length > 0
      ? methods.reduce((s, m) => s + m.Qs_kN, 0) / methods.length
      : 0;
    const Qp_avg = Qu_avg - Qs_avg;
    const Qadm = Qu_avg / 3;

    const Qws = Qs_avg * params.Qws_fraction; // carga en fricción bajo carga admisible
    const Qwp = Qp_avg; // carga en punta

    // Módulo del pilote
    const Ep_auto = Ep_pile(pile.material, pile.fc_MPa, pile.fy_MPa);
    const Ep = params.Ep_custom > 0 ? params.Ep_custom : Ep_auto;

    // Módulo del suelo (promedio a lo largo del pilote)
    let Es_sum = 0, Es_cnt = 0;
    let Es_tip_est = 10;
    for (const l of pLayers) {
      const Es_i = params.Es_custom > 0 ? params.Es_custom
        : l.E_MPa > 0 ? l.E_MPa
        : l.N_spt > 0 ? Es_from_SPT(l.N_spt, l.soilType)
        : Es_from_Su(l.Su || 30);
      Es_sum += Es_i * l.effectiveThickness;
      Es_cnt += l.effectiveThickness;
    }
    const Es_avg = Es_cnt > 0 ? Es_sum / Es_cnt : 10;

    const lastLayer = pLayers[pLayers.length - 1];
    Es_tip_est = params.Es_tip_custom > 0 ? params.Es_tip_custom
      : lastLayer?.E_MPa > 0 ? lastLayer.E_MPa
      : lastLayer?.N_spt > 0 ? Es_from_SPT(lastLayer.N_spt, lastLayer.soilType)
      : Es_from_Su(lastLayer?.Su || 30);

    const settlement = elasticSettlement({
      Qws_kN: Qws * params.loadFraction,
      Qwp_kN: Qwp * params.loadFraction,
      pileLength: pile.length,
      diameter: pile.diameter,
      shape: pile.shape,
      Ep_MPa: Ep,
      Es_MPa: Es_avg,
      Ep_tip_MPa: Es_tip_est,
      nu_s: params.nu_s,
      Cp: params.Cp,
    });

    return {
      settlement,
      Qu_avg: Qu_avg.toFixed(1),
      Qs_avg: Qs_avg.toFixed(1),
      Qp_avg: Qp_avg.toFixed(1),
      Qadm: Qadm.toFixed(1),
      Qws: (Qws * params.loadFraction).toFixed(1),
      Qwp: (Qwp * params.loadFraction).toFixed(1),
      Ep: Ep.toFixed(0),
      Es_avg: Es_avg.toFixed(1),
      Es_tip: Es_tip_est.toFixed(1),
      layerModuli: pLayers.map(l => ({
        name: l.name,
        depth: `${l.effectiveTop.toFixed(1)}–${l.effectiveBot.toFixed(1)}`,
        N_spt: l.N_spt,
        Su: l.Su,
        E_input: l.E_MPa,
        E_used: (params.Es_custom > 0 ? params.Es_custom
          : l.E_MPa > 0 ? l.E_MPa
          : l.N_spt > 0 ? Es_from_SPT(l.N_spt, l.soilType)
          : Es_from_Su(l.Su || 30)).toFixed(1),
      })),
    };
  }, [layers, pile, waterTable, params]);

  const seLimit = 25; // mm típico para estructuras

  return (
    <div>
      <div className="grid-2">
        {/* Parámetros */}
        <div className="card">
          <div className="card-header">
            <span className="icon">⚙️</span>
            <h2>Parámetros de Asentamiento</h2>
          </div>
          <div className="card-body">
            <div className="section-title">Módulos de elasticidad</div>
            <div className="grid-2" style={{ marginBottom: '1rem' }}>
              <div className="field">
                <label>Es suelo a lo largo (MPa)</label>
                <input type="number" step="1" min="0"
                  value={params.Es_custom}
                  onChange={e => update('Es_custom', e.target.value)} />
                <span className="unit">0 = automático desde SPT/Su</span>
              </div>
              <div className="field">
                <label>Es suelo en punta (MPa)</label>
                <input type="number" step="1" min="0"
                  value={params.Es_tip_custom}
                  onChange={e => update('Es_tip_custom', e.target.value)} />
                <span className="unit">0 = capa inferior del pilote</span>
              </div>
              <div className="field">
                <label>Ep pilote (MPa)</label>
                <input type="number" step="100" min="0"
                  value={params.Ep_custom}
                  onChange={e => update('Ep_custom', e.target.value)} />
                <span className="unit">0 = calculado del material</span>
              </div>
              <div className="field">
                <label>ν Poisson del suelo</label>
                <input type="number" step="0.01" min="0.2" max="0.5"
                  value={params.nu_s}
                  onChange={e => update('nu_s', e.target.value)} />
              </div>
            </div>

            <div className="section-title">Cargas de trabajo</div>
            <div className="grid-2">
              <div className="field">
                <label>Fracción de Qadm aplicada</label>
                <input type="number" step="0.1" min="0" max="1"
                  value={params.loadFraction}
                  onChange={e => update('loadFraction', e.target.value)} />
                <span className="unit">1.0 = carga admisible total</span>
              </div>
              <div className="field">
                <label>Fracción Qs en trabajo (ξ)</label>
                <input type="number" step="0.05" min="0" max="1"
                  value={params.Qws_fraction}
                  onChange={e => update('Qws_fraction', e.target.value)} />
                <span className="unit">0.5=parabólico, 0.67=uniforme (Vesic)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Resultados */}
        {result && (
          <div className="card">
            <div className="card-header">
              <span className="icon">📉</span>
              <h2>Resultados de Asentamiento</h2>
            </div>
            <div className="card-body">
              <div className="grid-2" style={{ marginBottom: '1rem' }}>
                <div className="result-box">
                  <div className="label">Qws (fricción trabajo)</div>
                  <div className="value">{result.Qws} kN</div>
                </div>
                <div className="result-box">
                  <div className="label">Qwp (punta trabajo)</div>
                  <div className="value">{result.Qwp} kN</div>
                </div>
                <div className="result-box">
                  <div className="label">Ep pilote</div>
                  <div className="value">{result.Ep} MPa</div>
                </div>
                <div className="result-box">
                  <div className="label">Es suelo (prom)</div>
                  <div className="value">{result.Es_avg} MPa</div>
                </div>
              </div>

              <div className="section-title">Componentes de asentamiento elástico (Vesic 1977)</div>
              <div className="grid-3" style={{ marginBottom: '1rem' }}>
                <div className="result-box">
                  <div className="label">se(1) – Compresión fuste</div>
                  <div className="value">{result.settlement.se1_mm} mm</div>
                </div>
                <div className="result-box">
                  <div className="label">se(2) – Asent. punta (Qp)</div>
                  <div className="value">{result.settlement.se2_mm} mm</div>
                </div>
                <div className="result-box">
                  <div className="label">se(3) – Asent. punta (Qs)</div>
                  <div className="value">{result.settlement.se3_mm} mm</div>
                </div>
              </div>

              <div className={`result-box ${parseFloat(result.settlement.se_total_mm) <= seLimit ? 'green' : 'orange'}`}>
                <div className="label">ASENTAMIENTO TOTAL = se(1) + se(2) + se(3)</div>
                <div className="value">{result.settlement.se_total_mm} mm</div>
              </div>

              <div className="alert alert-info" style={{ marginTop: '0.75rem' }}>
                Límite típico estructuras: <strong>{seLimit} mm</strong>
                &nbsp;|&nbsp;
                {parseFloat(result.settlement.se_total_mm) <= seLimit
                  ? <span className="badge-ok">CUMPLE</span>
                  : <span className="badge-fail">EXCEDE LÍMITE</span>
                }
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Módulos por capa */}
      {result && (
        <div className="card">
          <div className="card-header">
            <span className="icon">🗂️</span>
            <h2>Módulos de Elasticidad por Capa</h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Capa</th>
                    <th>Prof. (m)</th>
                    <th>N-SPT</th>
                    <th>Su (kPa)</th>
                    <th>E ingresado (MPa)</th>
                    <th>E usado en cálculo (MPa)</th>
                    <th>Fuente</th>
                  </tr>
                </thead>
                <tbody>
                  {result.layerModuli.map((l, i) => (
                    <tr key={i}>
                      <td>{l.name}</td>
                      <td>{l.depth}</td>
                      <td>{l.N_spt}</td>
                      <td>{l.Su}</td>
                      <td>{l.E_input}</td>
                      <td style={{ fontWeight: 700 }}>{l.E_used}</td>
                      <td>
                        <span className="badge-info" style={{ fontSize: '0.65rem' }}>
                          {l.E_input > 0 ? 'Ingresado' : l.N_spt > 0 ? 'Correlación SPT' : 'Correlación Su'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Referencias */}
      <div className="card">
        <div className="card-header">
          <span className="icon">📚</span>
          <h2>Referencias y Fórmulas</h2>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <div>
              <strong>Método de Vesic (1977) – Das Cap. 11.17</strong><br />
              se(total) = se(1) + se(2) + se(3)<br /><br />
              se(1) = (Qwp + ξ·Qws) × L / (Ap × Ep) → Compresión elástica del fuste<br />
              se(2) = (Qwp) / (D × Es_tip) × Iwp → Asentamiento por carga en punta (Iwp = 0.85)<br />
              se(3) = (Qws) / (L × Es) × D × Iws → Por transferencia fricción (Iws = 2 + 0.35√(L/D))<br /><br />
              Correlaciones:<br />
              • Arena: Es ≈ 0.5 × N-SPT (MPa)<br />
              • Arcilla NC: Es ≈ 350 × Su (kPa) → MPa<br />
              • Concreto: Ep = 4700√f'c (MPa) – NSR-10 C.8.5.1
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
