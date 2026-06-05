import React, { useMemo, useState } from 'react';
import {
  pileGroupCapacity, generatePilePositions, pileLoadDistribution,
  groupSettlement,
} from '../calculations/pileGroup.js';
import { computeEffectiveStress, getPileLayers } from '../calculations/soilProfile.js';
import { runAllMethods } from '../calculations/pileCapacity.js';

export default function GroupTab({ layers, pile, waterTable }) {
  const [groupConfig, setGroupConfig] = useState({
    rows: 2,
    cols: 2,
    spacing: 3 * (pile.diameter || 0.4),
    FS: 3.0,
    P_kN: 2000,
    Mx_kNm: 0,
    My_kNm: 0,
    Es_MPa: 20,
    nu: 0.35,
    soilType: 'arcilla',
  });

  const update = (k, v) => setGroupConfig(prev => ({ ...prev, [k]: v }));

  const { Qu_individual, pileLayers, groupResult, pilePositions, pileLoads } = useMemo(() => {
    if (!layers.length) return {};
    const proc = computeEffectiveStress(layers, waterTable);
    const pLayers = getPileLayers(proc, pile.length);
    const methods = runAllMethods(pLayers, pile, proc, { FS: groupConfig.FS });
    const Qu_avg = methods.length > 0
      ? methods.reduce((s, m) => s + m.Qu_kN, 0) / methods.length
      : 0;
    const Qu_min = methods.length > 0 ? Math.min(...methods.map(m => m.Qu_kN)) : 0;

    const positions = generatePilePositions(groupConfig.rows, groupConfig.cols, groupConfig.spacing);
    const loads = pileLoadDistribution(positions, groupConfig.P_kN, groupConfig.Mx_kNm, groupConfig.My_kNm);

    const grp = pileGroupCapacity({
      m: groupConfig.rows,
      n: groupConfig.cols,
      diameter: pile.diameter,
      spacing: groupConfig.spacing,
      Qu_individual: Qu_min,
      pileLength: pile.length,
      pileLayers: pLayers,
      FS: groupConfig.FS,
    });

    const settlement = groupSettlement({
      m: groupConfig.rows,
      n: groupConfig.cols,
      spacing: groupConfig.spacing,
      diameter: pile.diameter,
      pileLength: pile.length,
      Qg_kN: groupConfig.P_kN,
      Es_kPa: groupConfig.Es_MPa * 1000,
      nu: groupConfig.nu,
      Ep_kPa: 25000 * 1000,
      pileLayers: pLayers,
    });

    return {
      Qu_individual: Qu_min,
      pileLayers: pLayers,
      groupResult: { ...grp, settlement },
      pilePositions: positions,
      pileLoads: loads,
    };
  }, [layers, pile, waterTable, groupConfig]);

  const sOverD = groupConfig.spacing / (pile.diameter || 0.4);
  const nPiles = groupConfig.rows * groupConfig.cols;
  const maxLoad = pileLoads ? Math.max(...pileLoads.map(p => p.Q)) : 0;
  const minLoad = pileLoads ? Math.min(...pileLoads.map(p => p.Q)) : 0;

  return (
    <div>
      {/* Configuración */}
      <div className="card">
        <div className="card-header">
          <span className="icon">🔲</span>
          <h2>Configuración del Grupo de Pilotes</h2>
        </div>
        <div className="card-body">
          <div className="grid-4">
            <div className="field">
              <label>Filas (m) – dirección X</label>
              <input type="number" min="1" max="10" value={groupConfig.rows}
                onChange={e => update('rows', parseInt(e.target.value) || 1)} />
            </div>
            <div className="field">
              <label>Columnas (n) – dirección Y</label>
              <input type="number" min="1" max="10" value={groupConfig.cols}
                onChange={e => update('cols', parseInt(e.target.value) || 1)} />
            </div>
            <div className="field">
              <label>Espaciamiento c/c (m)</label>
              <input type="number" step="0.1" min="0.5" value={groupConfig.spacing}
                onChange={e => update('spacing', parseFloat(e.target.value) || 0.9)} />
              <span className={`unit ${sOverD < 2.5 ? 'badge-fail' : sOverD >= 3 ? 'badge-ok' : 'badge-warn'}`}
                style={{ marginTop: 2 }}>
                s/D = {sOverD.toFixed(2)} {sOverD < 2.5 ? '(< 2.5D, NO RECOMENDADO)' : sOverD >= 3 ? '(≥ 3D, OK)' : '(2.5–3D)'}
              </span>
            </div>
            <div className="field">
              <label>Factor de seguridad</label>
              <select value={groupConfig.FS} onChange={e => update('FS', parseFloat(e.target.value))}>
                <option value={2.5}>2.5</option>
                <option value={3.0}>3.0</option>
              </select>
            </div>
          </div>

          <div className="section-title">Cargas aplicadas al grupo</div>
          <div className="grid-4">
            <div className="field">
              <label>Carga axial P (kN)</label>
              <input type="number" step="100" value={groupConfig.P_kN}
                onChange={e => update('P_kN', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Momento Mx (kN·m)</label>
              <input type="number" step="10" value={groupConfig.Mx_kNm}
                onChange={e => update('Mx_kNm', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Momento My (kN·m)</label>
              <input type="number" step="10" value={groupConfig.My_kNm}
                onChange={e => update('My_kNm', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Es suelo bajo punta (MPa)</label>
              <input type="number" step="1" value={groupConfig.Es_MPa}
                onChange={e => update('Es_MPa', parseFloat(e.target.value) || 10)} />
            </div>
          </div>
        </div>
      </div>

      {/* Resultados del grupo */}
      {groupResult && (
        <>
          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <span className="icon">📐</span>
                <h2>Eficiencia del Grupo</h2>
              </div>
              <div className="card-body">
                <div className="grid-2" style={{ marginBottom: '1rem' }}>
                  <div className="result-box">
                    <div className="label">Total pilotes</div>
                    <div className="value">{nPiles}</div>
                  </div>
                  <div className="result-box">
                    <div className="label">s/D</div>
                    <div className="value">{groupResult.sOverD}</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Eg (Converse-Labarre)</div>
                    <div className="value">{(parseFloat(groupResult.Eg_CL) * 100).toFixed(1)}%</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Eg (Los Ángeles)</div>
                    <div className="value">{(parseFloat(groupResult.Eg_LA) * 100).toFixed(1)}%</div>
                  </div>
                </div>

                <div className="section-title">Capacidad del grupo (arcillas)</div>
                <div className="grid-2">
                  <div className="result-box orange">
                    <div className="label">Qg Converse-Labarre</div>
                    <div className="value">{groupResult.Qg_CL_kN} kN</div>
                  </div>
                  <div className="result-box orange">
                    <div className="label">Qg por bloque</div>
                    <div className="value">{groupResult.blockFailure.Qu_block_kN} kN</div>
                  </div>
                </div>
                <div className="alert alert-info" style={{ marginTop: '0.5rem' }}>
                  Capacidad diseño arcilla (mínimo): <strong>{groupResult.Qg_design_clay_kN} kN</strong>
                  <br />Qadm = <strong>{groupResult.Qg_adm_clay_kN} kN</strong>
                </div>

                <div className="section-title">Capacidad del grupo (arenas)</div>
                <div className="result-box green">
                  <div className="label">Qg arenas (suma individual)</div>
                  <div className="value">{groupResult.Qg_sum_kN} kN → Qadm = {groupResult.Qg_adm_sand_kN} kN</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <span className="icon">🏗️</span>
                <h2>Falla por Bloque (Block Failure)</h2>
              </div>
              <div className="card-body">
                <div className="grid-2">
                  <div className="result-box">
                    <div className="label">Lg (largo bloque)</div>
                    <div className="value">{groupResult.blockFailure.Lg} m</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Bg (ancho bloque)</div>
                    <div className="value">{groupResult.blockFailure.Bg} m</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Su promedio</div>
                    <div className="value">{groupResult.blockFailure.Su_avg} kPa</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Nc* bloque</div>
                    <div className="value">{groupResult.blockFailure.Nc_block}</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Qp bloque</div>
                    <div className="value">{groupResult.blockFailure.Qp_block_kN} kN</div>
                  </div>
                  <div className="result-box">
                    <div className="label">Qs bloque</div>
                    <div className="value">{groupResult.blockFailure.Qs_block_kN} kN</div>
                  </div>
                </div>
                <div className="result-box orange" style={{ marginTop: '0.75rem' }}>
                  <div className="label">Qu bloque total</div>
                  <div className="value">{groupResult.blockFailure.Qu_block_kN} kN</div>
                </div>
              </div>
            </div>
          </div>

          {/* Distribución de cargas */}
          <div className="card">
            <div className="card-header">
              <span className="icon">⚖️</span>
              <h2>Distribución de Cargas a Pilotes</h2>
            </div>
            <div className="card-body">
              <div className="alert alert-info">
                Fórmula: Q_i = P/n ± My·xi/Σxi² ± Mx·yi/Σyi²
                &nbsp;|&nbsp; P = {groupConfig.P_kN} kN,
                Mx = {groupConfig.Mx_kNm} kN·m,
                My = {groupConfig.My_kNm} kN·m
              </div>
              <div className="grid-2">
                <div>
                  <div className="table-wrap" style={{ marginBottom: '1rem' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Pilote</th>
                          <th>x (m)</th>
                          <th>y (m)</th>
                          <th>Q (kN)</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pileLoads?.map((p, i) => {
                          const adm = Qu_individual / groupConfig.FS;
                          const ok = p.Q <= adm;
                          return (
                            <tr key={i} style={{ background: p.Q === maxLoad ? '#fef9c3' : '' }}>
                              <td>P-{p.pile}</td>
                              <td>{p.x}</td>
                              <td>{p.y}</td>
                              <td style={{ fontWeight: p.Q === maxLoad ? 700 : 400, color: ok ? '#059669' : '#dc2626' }}>
                                {p.Q_kN}
                              </td>
                              <td>
                                <span className={ok ? 'badge-ok' : 'badge-fail'}>
                                  {ok ? 'OK' : 'EXCEDE'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={3}>Carga máxima / mínima</td>
                          <td colSpan={2}>{maxLoad.toFixed(1)} / {minLoad.toFixed(1)} kN</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
                <GroupDiagram
                  rows={groupConfig.rows}
                  cols={groupConfig.cols}
                  spacing={groupConfig.spacing}
                  diameter={pile.diameter}
                  pileLoads={pileLoads}
                  maxLoad={maxLoad}
                />
              </div>
            </div>
          </div>

          {/* Asentamiento del grupo */}
          <div className="card">
            <div className="card-header">
              <span className="icon">📉</span>
              <h2>Asentamiento del Grupo</h2>
            </div>
            <div className="card-body">
              <div className="grid-4">
                <div className="result-box">
                  <div className="label">Lg del grupo</div>
                  <div className="value">{groupResult.settlement.Lg} m</div>
                </div>
                <div className="result-box">
                  <div className="label">Bg del grupo</div>
                  <div className="value">{groupResult.settlement.Bg} m</div>
                </div>
                <div className="result-box">
                  <div className="label">q neta base</div>
                  <div className="value">{groupResult.settlement.q_net_kPa} kPa</div>
                </div>
                <div className="result-box orange">
                  <div className="label">Asentamiento estimado</div>
                  <div className="value">{groupResult.settlement.s_corrected_mm} mm</div>
                </div>
              </div>
              <div className="alert alert-warning" style={{ marginTop: '0.75rem' }}>
                ⚠️ {groupResult.settlement.note}. Para análisis detallado use consolidación (Terzaghi).
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function GroupDiagram({ rows, cols, spacing, diameter, pileLoads, maxLoad }) {
  const pad = 40;
  const scale = Math.min(300 / Math.max(rows, cols) / spacing, 60);
  const W = cols * spacing * scale + 2 * pad;
  const H = rows * spacing * scale + 2 * pad;

  return (
    <svg width={Math.min(W, 320)} height={Math.min(H, 300)} className="pile-canvas"
      viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '100%' }}>
      {pileLoads?.map((p, i) => {
        const cx = pad + (parseFloat(p.x) + (cols - 1) * spacing / 2) * scale;
        const cy = pad + (parseFloat(p.y) + (rows - 1) * spacing / 2) * scale;
        const r = Math.max(8, diameter * scale / 2);
        const intensity = maxLoad > 0 ? parseFloat(p.Q_kN) / maxLoad : 0;
        const red = Math.round(intensity * 220);
        const blue = Math.round((1 - intensity) * 180 + 30);
        const color = `rgb(${red}, 80, ${blue})`;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill={color} stroke="#1e293b" strokeWidth="1.5" />
            <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize="9" fill="#fff" fontWeight="bold">
              {parseFloat(p.Q_kN).toFixed(0)}
            </text>
          </g>
        );
      })}
      <text x={W / 2} y={H - 5} textAnchor="middle" fontSize="8" fill="#64748b">
        Vista en planta (carga en kN)
      </text>
    </svg>
  );
}
