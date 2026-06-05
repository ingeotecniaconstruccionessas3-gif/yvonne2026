import React, { useState } from 'react';
import SoilProfileTab from './components/SoilProfileTab.jsx';
import PileGeometryTab from './components/PileGeometryTab.jsx';
import CapacityTab from './components/CapacityTab.jsx';
import GroupTab from './components/GroupTab.jsx';
import SlabTab from './components/SlabTab.jsx';
import SettlementsTab from './components/SettlementsTab.jsx';
import ReportTab from './components/ReportTab.jsx';

const TABS = [
  { id: 'soil',       label: '1. Perfil Suelo',       icon: '🗺️' },
  { id: 'pile',       label: '2. Geometría Pilote',    icon: '📐' },
  { id: 'capacity',   label: '3. Capacidad Carga',     icon: '⚡' },
  { id: 'group',      label: '4. Grupo Pilotes',       icon: '🔲' },
  { id: 'slab',       label: '5. Diseño Losa',         icon: '🏗️' },
  { id: 'settlement', label: '6. Asentamientos',       icon: '📉' },
  { id: 'report',     label: '7. Reporte',             icon: '📄' },
];

const DEFAULT_LAYERS = [
  {
    id: 1,
    name: 'Capa 1 – Arcilla blanda',
    soilType: 'arcilla',
    thickness: 4.0,
    gamma: 17.5,
    gammaSat: 18.5,
    Su: 30,
    phi: 0,
    c: 0,
    N_spt: 5,
    qc_cpt: 0.3,
    E_MPa: 8,
    nu: 0.45,
    OCR: 1.0,
    description: 'Arcilla blanda café',
  },
  {
    id: 2,
    name: 'Capa 2 – Arcilla media',
    soilType: 'arcilla',
    thickness: 5.0,
    gamma: 18.5,
    gammaSat: 19.5,
    Su: 65,
    phi: 0,
    c: 0,
    N_spt: 12,
    qc_cpt: 0.8,
    E_MPa: 18,
    nu: 0.40,
    OCR: 1.2,
    description: 'Arcilla media gris',
  },
  {
    id: 3,
    name: 'Capa 3 – Arena densa',
    soilType: 'arena',
    thickness: 8.0,
    gamma: 20.0,
    gammaSat: 21.0,
    Su: 0,
    phi: 35,
    c: 0,
    N_spt: 30,
    qc_cpt: 8.0,
    E_MPa: 35,
    nu: 0.30,
    OCR: 1.0,
    description: 'Arena fina a media densa',
  },
  {
    id: 4,
    name: 'Capa 4 – Grava compacta',
    soilType: 'grava',
    thickness: 6.0,
    gamma: 21.0,
    gammaSat: 22.0,
    Su: 0,
    phi: 40,
    c: 0,
    N_spt: 50,
    qc_cpt: 20.0,
    E_MPa: 80,
    nu: 0.25,
    OCR: 1.0,
    description: 'Grava angular compacta',
  },
];

const DEFAULT_PILE = {
  shape: 'circular',
  diameter: 0.60,
  length: 15.0,
  material: 'concrete',
  fc_MPa: 28,
  fy_MPa: 420,
  rho_long: 2.0,
  installationType: 'bored',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('soil');
  const [layers, setLayers] = useState(DEFAULT_LAYERS);
  const [waterTable, setWaterTable] = useState(2.0);
  const [pile, setPile] = useState(DEFAULT_PILE);
  const [projectInfo, setProjectInfo] = useState({
    name: 'Proyecto de ejemplo',
    engineer: 'Ingeniero(a) de diseño',
    date: new Date().toISOString().split('T')[0],
  });
  const [showProjectInfo, setShowProjectInfo] = useState(false);

  return (
    <div className="app-shell">
      {/* Top bar */}
      <header className="top-bar">
        <span style={{ fontSize: '1.4rem' }}>🏗️</span>
        <h1>Calculadora Losas sobre Pilotes – NSR-10 / Braja Das</h1>
        <span className="badge">v1.0 · Suelos Estratificados · Colombia</span>
        <button
          className="btn btn-outline btn-sm no-print"
          style={{ marginLeft: '0.5rem', color: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.4)' }}
          onClick={() => setShowProjectInfo(v => !v)}
        >
          ⚙️ Proyecto
        </button>
      </header>

      {/* Project info modal */}
      {showProjectInfo && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999
        }} onClick={() => setShowProjectInfo(false)}>
          <div style={{
            background: '#fff', borderRadius: 12, padding: '1.5rem',
            width: 360, boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }} onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1rem', color: '#1e3a5f' }}>Información del Proyecto</h2>
            {[
              ['name', 'Nombre del proyecto'],
              ['engineer', 'Ingeniero responsable'],
            ].map(([k, label]) => (
              <div key={k} className="field" style={{ marginBottom: '0.75rem' }}>
                <label>{label}</label>
                <input value={projectInfo[k]}
                  onChange={e => setProjectInfo(p => ({ ...p, [k]: e.target.value }))} />
              </div>
            ))}
            <button className="btn btn-primary" onClick={() => setShowProjectInfo(false)}>
              Guardar
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="nav-tabs no-print">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </nav>

      {/* Main content */}
      <main className="main-content">
        {activeTab === 'soil' && (
          <SoilProfileTab
            layers={layers}
            setLayers={setLayers}
            waterTable={waterTable}
            setWaterTable={setWaterTable}
          />
        )}
        {activeTab === 'pile' && (
          <PileGeometryTab pile={pile} setPile={setPile} />
        )}
        {activeTab === 'capacity' && (
          <CapacityTab layers={layers} pile={pile} waterTable={waterTable} />
        )}
        {activeTab === 'group' && (
          <GroupTab layers={layers} pile={pile} waterTable={waterTable} />
        )}
        {activeTab === 'slab' && (
          <SlabTab pile={pile} />
        )}
        {activeTab === 'settlement' && (
          <SettlementsTab layers={layers} pile={pile} waterTable={waterTable} />
        )}
        {activeTab === 'report' && (
          <ReportTab
            layers={layers}
            pile={pile}
            waterTable={waterTable}
            projectInfo={projectInfo}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        background: '#1e293b', color: 'rgba(255,255,255,0.5)',
        padding: '0.6rem 1.5rem', fontSize: '0.72rem',
        display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap',
      }} className="no-print">
        <span>
          Métodos: α (Tomlinson) · β (Burland) · λ (Vijayvergiya-Focht) · Meyerhof · Vesic · SPT · CPT
        </span>
        <span>NSR-10 Cap. C.21 · Braja Das 8va ed. · Colombia 2026</span>
      </footer>
    </div>
  );
}
