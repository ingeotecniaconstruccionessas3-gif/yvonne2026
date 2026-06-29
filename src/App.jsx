import React, { useState, useEffect, useRef } from 'react';
import SoilProfileTab from './components/SoilProfileTab.jsx';
import PileGeometryTab from './components/PileGeometryTab.jsx';
import CapacityTab from './components/CapacityTab.jsx';
import GroupTab from './components/GroupTab.jsx';
import SlabTab from './components/SlabTab.jsx';
import SettlementsTab from './components/SettlementsTab.jsx';
import ReportTab from './components/ReportTab.jsx';

const TABS = [
  { id: 'soil',       label: 'Perfil Suelo',       icon: '🗺️',  short: 'Suelo' },
  { id: 'pile',       label: 'Geometría Pilote',    icon: '📐',  short: 'Pilote' },
  { id: 'capacity',   label: 'Capacidad Carga',     icon: '⚡',  short: 'Carga' },
  { id: 'group',      label: 'Grupo Pilotes',       icon: '🔲',  short: 'Grupo' },
  { id: 'slab',       label: 'Diseño Losa',         icon: '🏗️',  short: 'Losa' },
  { id: 'settlement', label: 'Asentamientos',       icon: '📉',  short: 'Asent.' },
  { id: 'report',     label: 'Reporte',             icon: '📄',  short: 'Reporte' },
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

const STORAGE_KEY = 'losas_pilotes_proyecto';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('soil');
  const [menuOpen, setMenuOpen] = useState(false);

  const saved = loadFromStorage();
  const [layers, setLayers] = useState(saved?.layers || DEFAULT_LAYERS);
  const [waterTable, setWaterTable] = useState(saved?.waterTable ?? 2.0);
  const [pile, setPile] = useState(saved?.pile || DEFAULT_PILE);
  const [projectInfo, setProjectInfo] = useState(saved?.projectInfo || {
    name: 'Proyecto INGEOTECNIA',
    engineer: 'Ing. Responsable',
    date: new Date().toISOString().split('T')[0],
  });
  const [showProjectInfo, setShowProjectInfo] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const fileInputRef = useRef();

  // Auto-save al localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ layers, waterTable, pile, projectInfo }));
    } catch {}
  }, [layers, waterTable, pile, projectInfo]);

  // ── Guardar como JSON ──────────────────────────────────
  const saveToFile = () => {
    const data = JSON.stringify({ layers, waterTable, pile, projectInfo }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const fname = `${projectInfo.name.replace(/\s+/g, '_')}_pilotes.json`;
    a.href = url; a.download = fname; a.click();
    URL.revokeObjectURL(url);
    setSaveMsg('✓ Archivo guardado');
    setTimeout(() => setSaveMsg(''), 2500);
  };

  // ── Cargar desde JSON ──────────────────────────────────
  const loadFromFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.layers) setLayers(data.layers);
        if (data.waterTable !== undefined) setWaterTable(data.waterTable);
        if (data.pile) setPile(data.pile);
        if (data.projectInfo) setProjectInfo(data.projectInfo);
        setSaveMsg('✓ Proyecto cargado');
        setTimeout(() => setSaveMsg(''), 2500);
      } catch {
        alert('Archivo inválido');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const goTab = (id) => {
    setActiveTab(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell">
      {/* ── TOP BAR ───────────────────────────── */}
      <header className="top-bar">
        <button className="hamburger no-print" onClick={() => setMenuOpen(v => !v)} aria-label="Menú">
          {menuOpen ? '✕' : '☰'}
        </button>
        <span style={{ fontSize: '1.2rem' }}>🏗️</span>
        <h1>Losas sobre Pilotes · NSR-10</h1>
        <div className="top-bar-actions no-print">
          {saveMsg && <span style={{ fontSize: '0.75rem', color: '#86efac' }}>{saveMsg}</span>}
          <button className="btn-icon" title="Guardar JSON" onClick={saveToFile}>💾</button>
          <button className="btn-icon" title="Cargar JSON" onClick={() => fileInputRef.current?.click()}>📂</button>
          <button className="btn-icon" title="Información del proyecto" onClick={() => setShowProjectInfo(v => !v)}>⚙️</button>
          <input ref={fileInputRef} type="file" accept=".json" style={{ display: 'none' }} onChange={loadFromFile} />
        </div>
      </header>

      {/* ── MOBILE DROPDOWN MENU ──────────────── */}
      {menuOpen && (
        <nav className="mobile-nav no-print">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`mobile-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => goTab(tab.id)}
            >
              <span className="mobile-nav-icon">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
          <div className="mobile-nav-divider" />
          <button className="mobile-nav-item" onClick={saveToFile}>💾 Guardar como JSON</button>
          <button className="mobile-nav-item" onClick={() => { fileInputRef.current?.click(); setMenuOpen(false); }}>
            📂 Cargar desde archivo
          </button>
          <button className="mobile-nav-item" onClick={() => { setShowProjectInfo(true); setMenuOpen(false); }}>
            ⚙️ Información del proyecto
          </button>
        </nav>
      )}

      {/* ── DESKTOP TABS ──────────────────────── */}
      <nav className="nav-tabs desktop-nav no-print">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => goTab(tab.id)}
          >
            <span>{tab.icon}</span>
            <span className="tab-label-full">&nbsp;{tab.label}</span>
            <span className="tab-label-short">&nbsp;{tab.short}</span>
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
          {saveMsg && <span style={{ fontSize: '0.72rem', color: '#86efac' }}>{saveMsg}</span>}
        </div>
      </nav>

      {/* ── PROJECT INFO MODAL ────────────────── */}
      {showProjectInfo && (
        <div className="modal-overlay" onClick={() => setShowProjectInfo(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1rem', color: '#1e3a5f' }}>📋 Información del Proyecto</h2>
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
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <button className="btn btn-primary" onClick={() => setShowProjectInfo(false)}>
                ✓ Guardar
              </button>
              <button className="btn btn-outline" onClick={saveToFile}>
                💾 Exportar JSON
              </button>
            </div>
            <div className="alert alert-info" style={{ marginTop: '0.75rem', fontSize: '0.75rem' }}>
              💡 Guarda en la carpeta <strong>INGEOTECNIA_PRO</strong> de tu Drive o en <strong>D:\INGEOTECNIA_PRO\</strong> usando el botón 💾.
              El proyecto se guarda automáticamente en el navegador.
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ──────────────────────── */}
      <main className="main-content">
        {activeTab === 'soil' && (
          <SoilProfileTab layers={layers} setLayers={setLayers}
            waterTable={waterTable} setWaterTable={setWaterTable} />
        )}
        {activeTab === 'pile' && <PileGeometryTab pile={pile} setPile={setPile} />}
        {activeTab === 'capacity' && <CapacityTab layers={layers} pile={pile} waterTable={waterTable} />}
        {activeTab === 'group' && <GroupTab layers={layers} pile={pile} waterTable={waterTable} />}
        {activeTab === 'slab' && <SlabTab pile={pile} />}
        {activeTab === 'settlement' && <SettlementsTab layers={layers} pile={pile} waterTable={waterTable} />}
        {activeTab === 'report' && <ReportTab layers={layers} pile={pile} waterTable={waterTable} projectInfo={projectInfo} />}
      </main>

      {/* ── BOTTOM NAV (móvil) ────────────────── */}
      <nav className="bottom-nav no-print">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`bottom-nav-item ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => goTab(tab.id)}
          >
            <span>{tab.icon}</span>
            <span>{tab.short}</span>
          </button>
        ))}
      </nav>

      {/* ── FOOTER ────────────────────────────── */}
      <footer className="app-footer no-print">
        <span>α · β · λ · Meyerhof · Vesic · SPT · CPT · NSR-10 B.2 · C.21</span>
        <span>💾 {projectInfo.name}</span>
      </footer>
    </div>
  );
}
