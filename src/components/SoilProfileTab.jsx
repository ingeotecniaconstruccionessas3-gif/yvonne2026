import React, { useState } from 'react';

const SOIL_COLORS = {
  arcilla: '#f59e0b',
  arena: '#eab308',
  limo: '#22c55e',
  grava: '#8b5cf6',
  mixto: '#64748b',
};

const defaultLayer = {
  id: Date.now(),
  name: 'Capa 1',
  soilType: 'arcilla',
  thickness: 3.0,
  gamma: 18.0,
  gammaSat: 19.5,
  Su: 50,
  phi: 0,
  c: 0,
  N_spt: 8,
  qc_cpt: 0,
  E_MPa: 10,
  nu: 0.35,
  OCR: 1.0,
  description: '',
};

export default function SoilProfileTab({ layers, setLayers, waterTable, setWaterTable }) {
  const [expandedId, setExpandedId] = useState(null);

  const addLayer = () => {
    const n = layers.length + 1;
    setLayers([...layers, { ...defaultLayer, id: Date.now(), name: `Capa ${n}` }]);
  };

  const removeLayer = (id) => setLayers(layers.filter(l => l.id !== id));

  const updateLayer = (id, field, value) => {
    setLayers(layers.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const moveLayer = (idx, dir) => {
    const arr = [...layers];
    const [item] = arr.splice(idx, 1);
    arr.splice(idx + dir, 0, item);
    setLayers(arr);
  };

  // Computar profundidades
  let depth = 0;
  const layersWithDepth = layers.map(l => {
    const top = depth;
    depth += l.thickness;
    return { ...l, topDepth: top, botDepth: depth };
  });

  const totalDepth = depth;

  return (
    <div>
      <div className="grid-2" style={{ marginBottom: '1rem' }}>
        <div className="card">
          <div className="card-header">
            <span className="icon">🌊</span>
            <h2>Nivel Freático</h2>
          </div>
          <div className="card-body">
            <div className="field">
              <label>Profundidad NF desde superficie</label>
              <input
                type="number" step="0.1" min="0"
                value={waterTable}
                onChange={e => setWaterTable(parseFloat(e.target.value) || 0)}
              />
              <span className="unit">metros desde superficie</span>
            </div>
            <div className="alert alert-info" style={{ marginTop: '0.75rem' }}>
              ℹ️ Profundidad total del perfil: <strong>{totalDepth.toFixed(1)} m</strong>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="icon">📊</span>
            <h2>Diagrama de Perfil</h2>
          </div>
          <div className="card-body">
            <SoilDiagram layers={layersWithDepth} waterTable={waterTable} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="icon">🗺️</span>
            <h2>Estratigrafía del Suelo</h2>
          </div>
          <button className="btn btn-success btn-sm" onClick={addLayer}>+ Agregar Capa</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {layers.length === 0 && (
            <div className="alert alert-warning" style={{ margin: '1rem' }}>
              No hay capas definidas. Agregue al menos una capa de suelo.
            </div>
          )}
          {layersWithDepth.map((layer, idx) => (
            <LayerRow
              key={layer.id}
              layer={layer}
              idx={idx}
              total={layers.length}
              expanded={expandedId === layer.id}
              onExpand={() => setExpandedId(expandedId === layer.id ? null : layer.id)}
              onUpdate={(f, v) => updateLayer(layer.id, f, v)}
              onRemove={() => removeLayer(layer.id)}
              onMoveUp={() => moveLayer(idx, -1)}
              onMoveDown={() => moveLayer(idx, 1)}
            />
          ))}
        </div>
      </div>

      <EsfuerzoVerticalTable layers={layersWithDepth} waterTable={waterTable} />
    </div>
  );
}

function LayerRow({ layer, idx, total, expanded, onExpand, onUpdate, onRemove, onMoveUp, onMoveDown }) {
  const color = SOIL_COLORS[layer.soilType] || '#64748b';
  const isClay = layer.soilType === 'arcilla' || layer.soilType === 'limo';
  const isSand = layer.soilType === 'arena' || layer.soilType === 'grava';

  return (
    <div style={{ borderBottom: '1px solid #e2e8f0' }}>
      {/* Header row */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          padding: '0.65rem 1rem', cursor: 'pointer',
          borderLeft: `4px solid ${color}`,
          background: expanded ? '#f8fafc' : 'white',
        }}
        onClick={onExpand}
      >
        <span style={{ fontWeight: 700, color: '#1e3a5f', minWidth: 20 }}>{idx + 1}</span>
        <span style={{
          background: color, color: '#fff', borderRadius: 4,
          padding: '1px 8px', fontSize: '0.7rem', fontWeight: 700
        }}>{layer.soilType.toUpperCase()}</span>
        <span style={{ fontWeight: 600, flex: 1 }}>{layer.name}</span>
        <span style={{ color: '#475569', fontSize: '0.8rem' }}>
          {layer.topDepth.toFixed(1)}–{layer.botDepth.toFixed(1)} m
          &nbsp;|&nbsp; {layer.thickness} m
          &nbsp;|&nbsp; γ={layer.gamma} kN/m³
          {isClay && ` | Su=${layer.Su} kPa`}
          {isSand && ` | φ=${layer.phi}°`}
          &nbsp;|&nbsp; N={layer.N_spt}
        </span>
        <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
          {idx > 0 && <button className="btn btn-outline btn-sm" onClick={onMoveUp}>↑</button>}
          {idx < total - 1 && <button className="btn btn-outline btn-sm" onClick={onMoveDown}>↓</button>}
          <button className="btn btn-danger btn-sm" onClick={onRemove}>✕</button>
        </div>
        <span style={{ color: '#94a3b8', fontSize: '1rem' }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Detail form */}
      {expanded && (
        <div style={{ padding: '1rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            <div className="field">
              <label>Nombre de capa</label>
              <input value={layer.name} onChange={e => onUpdate('name', e.target.value)} />
            </div>
            <div className="field">
              <label>Tipo de suelo</label>
              <select value={layer.soilType} onChange={e => onUpdate('soilType', e.target.value)}>
                <option value="arcilla">Arcilla</option>
                <option value="limo">Limo</option>
                <option value="arena">Arena</option>
                <option value="grava">Grava</option>
                <option value="mixto">Mixto/Otro</option>
              </select>
            </div>
            <div className="field">
              <label>Espesor (m)</label>
              <input type="number" step="0.1" min="0.1"
                value={layer.thickness}
                onChange={e => onUpdate('thickness', parseFloat(e.target.value) || 0.1)} />
            </div>
            <div className="field">
              <label>Descripción</label>
              <input value={layer.description || ''}
                onChange={e => onUpdate('description', e.target.value)}
                placeholder="Color, consistencia..." />
            </div>
          </div>

          <div className="section-title">Parámetros de peso unitario</div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            <div className="field">
              <label>γ natural (kN/m³)</label>
              <input type="number" step="0.1"
                value={layer.gamma}
                onChange={e => onUpdate('gamma', parseFloat(e.target.value) || 18)} />
            </div>
            <div className="field">
              <label>γ saturado (kN/m³)</label>
              <input type="number" step="0.1"
                value={layer.gammaSat}
                onChange={e => onUpdate('gammaSat', parseFloat(e.target.value) || 19.5)} />
            </div>
          </div>

          <div className="section-title">Parámetros de resistencia al corte</div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            {(isClay) && (
              <div className="field">
                <label>Su – Resistencia no drenada (kPa)</label>
                <input type="number" step="1" min="0"
                  value={layer.Su}
                  onChange={e => onUpdate('Su', parseFloat(e.target.value) || 0)} />
                <span className="unit">kPa (UU o VST)</span>
              </div>
            )}
            <div className="field">
              <label>φ – Ángulo de fricción (°)</label>
              <input type="number" step="0.5" min="0" max="45"
                value={layer.phi}
                onChange={e => onUpdate('phi', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>c – Cohesión (kPa)</label>
              <input type="number" step="1" min="0"
                value={layer.c}
                onChange={e => onUpdate('c', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>OCR (suelos arcillosos)</label>
              <input type="number" step="0.1" min="1"
                value={layer.OCR}
                onChange={e => onUpdate('OCR', parseFloat(e.target.value) || 1)} />
            </div>
          </div>

          <div className="section-title">Ensayos in-situ</div>
          <div className="grid-4" style={{ marginBottom: '1rem' }}>
            <div className="field">
              <label>N-SPT (golpes/30cm)</label>
              <input type="number" step="1" min="0"
                value={layer.N_spt}
                onChange={e => onUpdate('N_spt', parseInt(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>qc CPT (MPa)</label>
              <input type="number" step="0.1" min="0"
                value={layer.qc_cpt}
                onChange={e => onUpdate('qc_cpt', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>E – Módulo deformación (MPa)</label>
              <input type="number" step="1" min="0"
                value={layer.E_MPa}
                onChange={e => onUpdate('E_MPa', parseFloat(e.target.value) || 10)} />
            </div>
            <div className="field">
              <label>ν – Relación de Poisson</label>
              <input type="number" step="0.01" min="0" max="0.5"
                value={layer.nu}
                onChange={e => onUpdate('nu', parseFloat(e.target.value) || 0.35)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SoilDiagram({ layers, waterTable }) {
  const totalH = layers.reduce((s, l) => s + l.thickness, 0) || 1;
  const svgH = 280;
  const svgW = 200;
  const scale = (svgH - 30) / totalH;

  const soilColors = {
    arcilla: '#d97706', arena: '#ca8a04', limo: '#16a34a',
    grava: '#7c3aed', mixto: '#475569',
  };

  const patterns = (type) => {
    if (type === 'arcilla') return ''; // solid
    if (type === 'arena') return 'url(#dots)';
    if (type === 'limo') return 'url(#lines)';
    return '';
  };

  return (
    <svg width={svgW} height={svgH} className="pile-canvas" style={{ display: 'block', margin: '0 auto' }}>
      <defs>
        <pattern id="dots" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.5" fill="#ca8a04" opacity="0.7" />
        </pattern>
        <pattern id="lines" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
          <line x1="0" y1="3" x2="6" y2="3" stroke="#16a34a" strokeWidth="1" opacity="0.7" />
        </pattern>
      </defs>

      {/* Surface */}
      <rect x="30" y="10" width="130" height="4" fill="#92400e" />

      {/* Layers */}
      {layers.map((layer, i) => {
        const y = 14 + layer.topDepth * scale;
        const h = Math.max(layer.thickness * scale, 2);
        const color = soilColors[layer.soilType] || '#475569';
        const opacity = 0.15 + i * 0.06;
        return (
          <g key={layer.id}>
            <rect x="30" y={y} width="130" height={h}
              fill={color} fillOpacity={0.25}
              stroke={color} strokeWidth="1" />
            <text x="95" y={y + h / 2 + 4} textAnchor="middle"
              fontSize="9" fill={color} fontWeight="bold">
              {layer.name.substring(0, 10)}
            </text>
          </g>
        );
      })}

      {/* Water table */}
      {waterTable < totalH && (
        <g>
          <line x1="20" y1={14 + waterTable * scale}
            x2="170" y2={14 + waterTable * scale}
            stroke="#2563eb" strokeWidth="1.5" strokeDasharray="4,3" />
          <text x="22" y={14 + waterTable * scale - 2} fontSize="8" fill="#2563eb">NF</text>
        </g>
      )}

      {/* Depth axis */}
      {layers.map((layer, i) => (
        <text key={i} x="20" y={14 + layer.botDepth * scale + 4}
          textAnchor="end" fontSize="8" fill="#475569">
          {layer.botDepth.toFixed(1)}
        </text>
      ))}
      <text x="5" y={svgH - 5} fontSize="7" fill="#94a3b8" transform={`rotate(-90, 10, ${svgH / 2})`}>
        Prof. (m)
      </text>
    </svg>
  );
}

function EsfuerzoVerticalTable({ layers, waterTable }) {
  let sigmaV = 0;
  let depth = 0;

  const rows = [];
  for (const l of layers) {
    const topDepth = depth;
    const botDepth = depth + l.thickness;
    const gamma = l.gamma;
    const gammaSat = l.gammaSat || l.gamma;

    const u_top = Math.max(0, (topDepth - waterTable) * 9.81);
    const u_bot = Math.max(0, (botDepth - waterTable) * 9.81);
    const sigmaV_top = sigmaV;
    const sigmaV_bot = sigmaV_top + gamma * l.thickness;
    const sigmaVeff_top = Math.max(0, sigmaV_top - u_top);
    const sigmaVeff_bot = Math.max(0, sigmaV_bot - u_bot);

    rows.push({
      name: l.name,
      topDepth: topDepth.toFixed(1),
      botDepth: botDepth.toFixed(1),
      sigmaV_top: sigmaV_top.toFixed(1),
      sigmaV_bot: sigmaV_bot.toFixed(1),
      u_top: u_top.toFixed(1),
      u_bot: u_bot.toFixed(1),
      sigmaVeff_top: sigmaVeff_top.toFixed(1),
      sigmaVeff_bot: sigmaVeff_bot.toFixed(1),
    });

    sigmaV = sigmaV_bot;
    depth = botDepth;
  }

  return (
    <div className="card">
      <div className="card-header">
        <span className="icon">📈</span>
        <h2>Diagrama de Esfuerzos Verticales</h2>
      </div>
      <div className="card-body" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Capa</th>
                <th>Prof. (m)</th>
                <th>σv superior (kPa)</th>
                <th>σv inferior (kPa)</th>
                <th>u superior (kPa)</th>
                <th>u inferior (kPa)</th>
                <th>σ'v superior (kPa)</th>
                <th>σ'v inferior (kPa)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td><strong>{r.name}</strong></td>
                  <td>{r.topDepth} – {r.botDepth}</td>
                  <td>{r.sigmaV_top}</td>
                  <td>{r.sigmaV_bot}</td>
                  <td style={{ color: '#2563eb' }}>{r.u_top}</td>
                  <td style={{ color: '#2563eb' }}>{r.u_bot}</td>
                  <td style={{ color: '#059669', fontWeight: 600 }}>{r.sigmaVeff_top}</td>
                  <td style={{ color: '#059669', fontWeight: 600 }}>{r.sigmaVeff_bot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
