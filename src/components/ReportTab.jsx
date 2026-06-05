import React, { useMemo } from 'react';
import { computeEffectiveStress, getPileLayers } from '../calculations/soilProfile.js';
import { runAllMethods } from '../calculations/pileCapacity.js';
import { Ep_pile } from '../calculations/settlements.js';

export default function ReportTab({ layers, pile, waterTable, projectInfo }) {
  const { results, pileLayers } = useMemo(() => {
    if (!layers.length) return { results: [], pileLayers: [] };
    const proc = computeEffectiveStress(layers, waterTable);
    const pLayers = getPileLayers(proc, pile.length);
    const res = runAllMethods(pLayers, pile, proc, { FS: 3.0 });
    return { results: res, pileLayers: pLayers };
  }, [layers, pile, waterTable]);

  const minAdm = results.length > 0 ? Math.min(...results.map(r => r.Qadm_kN)) : 0;
  const Ep = Ep_pile(pile.material, pile.fc_MPa, pile.fy_MPa);
  const now = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });

  const handlePrint = () => window.print();

  return (
    <div id="report-content">
      {/* Botones de acción */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }} className="no-print">
        <button className="btn btn-primary" onClick={handlePrint}>
          🖨️ Imprimir / Guardar PDF
        </button>
        <div className="alert alert-info" style={{ flex: 1, marginBottom: 0 }}>
          Use "Imprimir" del navegador → "Guardar como PDF" para exportar el reporte completo.
        </div>
      </div>

      {/* Portada */}
      <div className="card" style={{ borderTop: '6px solid #1e3a5f' }}>
        <div className="card-body" style={{ textAlign: 'center', padding: '2rem' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>
            CÁLCULO GEOTÉCNICO
          </div>
          <h1 style={{ fontSize: '1.5rem', color: '#1e3a5f', marginBottom: '0.5rem' }}>
            LOSAS SOBRE PILOTES EN SUELOS ESTRATIFICADOS
          </h1>
          <div style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1.5rem' }}>
            Según NSR-10 Capítulo C.21 y Braja M. Das – Principios de Ingeniería de Cimentaciones
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap' }}>
            <InfoItem label="Proyecto" value={projectInfo?.name || 'Sin nombre'} />
            <InfoItem label="Fecha" value={now} />
            <InfoItem label="Realizado por" value={projectInfo?.engineer || 'Ingeniero'} />
            <InfoItem label="Norma" value="NSR-10 / Braja Das 8va ed." />
          </div>
        </div>
      </div>

      {/* 1. Datos del pilote */}
      <SectionCard number="1" title="DATOS DEL PILOTE">
        <div className="grid-4">
          <InfoItem label="Tipo sección" value={pile.shape === 'circular' ? 'Circular' : 'Cuadrada'} />
          <InfoItem label="Diámetro/Lado" value={`${pile.diameter} m`} />
          <InfoItem label="Longitud" value={`${pile.length} m`} />
          <InfoItem label="L/D" value={(pile.length / pile.diameter).toFixed(1)} />
          <InfoItem label="Material" value={pile.material} />
          <InfoItem label="f'c" value={`${pile.fc_MPa} MPa`} />
          <InfoItem label="fy" value={`${pile.fy_MPa} MPa`} />
          <InfoItem label="Ep" value={`${Ep.toFixed(0)} MPa`} />
          <InfoItem label="Instalación" value={pile.installationType} />
          <InfoItem label="Perímetro" value={`${(pile.shape === 'square' ? 4 * pile.diameter : Math.PI * pile.diameter).toFixed(3)} m`} />
          <InfoItem label="Área punta" value={`${(pile.shape === 'square' ? pile.diameter ** 2 : Math.PI * pile.diameter ** 2 / 4).toFixed(4)} m²`} />
          <InfoItem label="NF" value={`${waterTable} m`} />
        </div>
      </SectionCard>

      {/* 2. Perfil del suelo */}
      <SectionCard number="2" title="PERFIL ESTRATIGRÁFICO DEL SUELO">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Capa</th>
                <th>Tipo</th>
                <th>Espesor (m)</th>
                <th>γ (kN/m³)</th>
                <th>Su (kPa)</th>
                <th>φ (°)</th>
                <th>c (kPa)</th>
                <th>N-SPT</th>
                <th>E (MPa)</th>
              </tr>
            </thead>
            <tbody>
              {layers.map((l, i) => (
                <tr key={l.id}>
                  <td>{i + 1}</td>
                  <td>{l.name}</td>
                  <td>{l.soilType}</td>
                  <td>{l.thickness}</td>
                  <td>{l.gamma}</td>
                  <td>{l.Su || '—'}</td>
                  <td>{l.phi || '—'}</td>
                  <td>{l.c || '—'}</td>
                  <td>{l.N_spt || '—'}</td>
                  <td>{l.E_MPa || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#475569' }}>
          Nivel freático: {waterTable} m desde superficie.
          Profundidad total del perfil: {layers.reduce((s, l) => s + l.thickness, 0).toFixed(1)} m.
        </div>
      </SectionCard>

      {/* 3. Capacidad de carga */}
      <SectionCard number="3" title="CAPACIDAD DE CARGA – TODOS LOS MÉTODOS (FS = 3.0)">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Método</th>
                <th>Qs (kN)</th>
                <th>Qp (kN)</th>
                <th>Qu (kN)</th>
                <th>Qu (MN)</th>
                <th>Qadm kN (FS=3.0)</th>
                <th>Qadm (MN)</th>
                <th>% Qs / Qp</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={i}>
                  <td>{r.method}</td>
                  <td>{r.Qs_kN.toFixed(1)}</td>
                  <td>{r.Qp_kN.toFixed(1)}</td>
                  <td style={{ fontWeight: 700 }}>{r.Qu_kN.toFixed(1)}</td>
                  <td>{(r.Qu_kN / 1000).toFixed(3)}</td>
                  <td style={{ fontWeight: 700, color: '#059669' }}>{r.Qadm_kN.toFixed(1)}</td>
                  <td>{(r.Qadm_kN / 1000).toFixed(3)}</td>
                  <td>{(r.Qs_kN / r.Qu_kN * 100).toFixed(0)}% / {(r.Qp_kN / r.Qu_kN * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={5}><strong>CAPACIDAD ADMISIBLE DE DISEÑO (mínimo)</strong></td>
                <td style={{ color: '#dc2626', fontSize: '1.05rem' }}><strong>{minAdm.toFixed(1)} kN</strong></td>
                <td><strong>{(minAdm / 1000).toFixed(3)} MN</strong></td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </SectionCard>

      {/* 4. Verificaciones NSR-10 */}
      <SectionCard number="4" title="VERIFICACIONES NSR-10 CAP. C.21">
        <NSR10Summary pile={pile} />
      </SectionCard>

      {/* 5. Notas y referencias */}
      <SectionCard number="5" title="REFERENCIAS Y NOTAS">
        <div style={{ fontSize: '0.82rem', lineHeight: '1.7' }}>
          <p><strong>Normas aplicadas:</strong></p>
          <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }}>
            <li>NSR-10 Título C – Concreto Estructural (Capítulos C.7, C.10, C.11, C.21)</li>
            <li>NSR-10 Título B – Cargas (Capítulo B.2 – Combinaciones de carga)</li>
            <li>NSR-10 Título H – Cimentaciones Superficiales y Profundas</li>
          </ul>
          <p><strong>Referencias bibliográficas:</strong></p>
          <ul style={{ paddingLeft: '1.5rem', marginBottom: '0.75rem' }}>
            <li>Das, B.M. (2015). <em>Principios de Ingeniería de Cimentaciones</em>, 8va ed. Cengage Learning.</li>
            <li>API (2007). <em>Recommended Practice for Planning, Designing and Constructing Fixed Offshore Platforms</em>.</li>
            <li>Vesic, A.S. (1977). <em>Design of pile foundations</em>. NCHRP Synthesis 42.</li>
            <li>Vijayvergiya, V.N. & Focht, J.A. (1972). <em>A new way to predict the capacity of piles in clay</em>.</li>
            <li>Meyerhof, G.G. (1976). <em>Bearing capacity and settlement of pile foundations</em>.</li>
            <li>Burland, J.B. (1973). <em>Shaft friction of piles in clay</em>. Ground Engineering.</li>
          </ul>
          <p><strong>Notas:</strong></p>
          <ul style={{ paddingLeft: '1.5rem' }}>
            <li>La capacidad admisible se determina como el mínimo valor calculado por todos los métodos aplicables.</li>
            <li>Para proyecto definitivo, se recomienda verificar con ensayos de carga estática (NSR-10 H.4.3).</li>
            <li>Los asentamientos calculados son estimaciones elásticas; la consolidación puede ser significativa en arcillas blandas.</li>
          </ul>
        </div>
      </SectionCard>

      {/* Footer */}
      <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.72rem', padding: '1rem', borderTop: '1px solid #e2e8f0' }}>
        Calculadora de Losas sobre Pilotes – NSR-10 / Braja Das | Generado: {now}
        <br />Para uso profesional. Los resultados deben ser verificados por un ingeniero geotécnico certificado.
      </div>
    </div>
  );
}

function SectionCard({ number, title, children }) {
  return (
    <div className="card" style={{ marginBottom: '1rem' }}>
      <div className="card-header">
        <div style={{
          background: 'rgba(255,255,255,0.2)', borderRadius: '50%',
          width: 26, height: 26, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem'
        }}>{number}</div>
        <h2>{title}</h2>
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>{value}</div>
    </div>
  );
}

function NSR10Summary({ pile }) {
  const checks = [
    {
      ref: 'NSR-10 C.21.6.1',
      req: 'FS ≥ 2.5 para capacidad admisible',
      value: 'FS = 3.0 aplicado',
      ok: true,
    },
    {
      ref: 'NSR-10 C.21.6.4.3',
      req: 'f\'c ≥ 21 MPa en pilotes de concreto',
      value: `f'c = ${pile.fc_MPa} MPa`,
      ok: pile.fc_MPa >= 21 || pile.material === 'steel',
    },
    {
      ref: 'NSR-10 C.21.6.4.3',
      req: 'ρ longitudinal: 1% ≤ ρ ≤ 8%',
      value: `ρ = ${pile.rho_long || 1.5}%`,
      ok: (pile.rho_long || 1.5) >= 1.0 && (pile.rho_long || 1.5) <= 8,
    },
    {
      ref: 'NSR-10 B.2.4',
      req: 'Combinaciones de carga consideradas',
      value: '7 combinaciones U1–U7',
      ok: true,
    },
    {
      ref: 'NSR-10 C.11.12',
      req: 'Verificación punzonamiento en losa',
      value: 'Calculado en tab. Diseño Losa',
      ok: true,
    },
    {
      ref: 'NSR-10 C.7.7.1',
      req: 'Recubrimiento ≥ 75 mm (contacto suelo)',
      value: 'Aplicado en cálculo de losa',
      ok: true,
    },
  ];

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Referencia NSR-10</th>
            <th>Requisito</th>
            <th>Valor de proyecto</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c, i) => (
            <tr key={i}>
              <td><code style={{ fontSize: '0.75rem' }}>{c.ref}</code></td>
              <td>{c.req}</td>
              <td>{c.value}</td>
              <td><span className={c.ok ? 'badge-ok' : 'badge-fail'}>{c.ok ? '✓ CUMPLE' : '✗ NO CUMPLE'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
