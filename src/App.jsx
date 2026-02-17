import { useEffect, useRef, useState, useCallback } from "react";
import Globe from "react-globe.gl";
import {
  AFRICAN_COUNTRIES,
  GLOBAL_STATS,
  generateArcs,
  generatePoints,
  generateHubPoints,
} from "./data";
import "./App.css";

const ARCS = generateArcs();
const POINTS = generatePoints();
const HUB_POINTS = generateHubPoints();

// Normalize arc weight to stroke width
const maxWeight = Math.max(...ARCS.map((a) => a.weight));
const strokeForArc = (w) => Math.max(0.4, (w / maxWeight) * 2.5);

export default function App() {
  const globeRef = useRef(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [dimensions, setDimensions] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [globeReady, setGlobeReady] = useState(false);
  const [animFrame, setAnimFrame] = useState(0);

  // Responsive size
  useEffect(() => {
    const onResize = () =>
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isMobile = dimensions.width < 768;

  // Globe height: full on desktop, top 55% on mobile when panel open
  const globeHeight =
    isMobile && selectedCountry
      ? Math.floor(dimensions.height * 0.5)
      : dimensions.height;

  // Initial camera setup + auto-rotate
  useEffect(() => {
    if (!globeRef.current || !globeReady) return;
    const globe = globeRef.current;
    globe.pointOfView({ lat: 0, lng: 20, altitude: 2.2 }, 1000);
    globe.controls().autoRotate = !selectedCountry;
    globe.controls().autoRotateSpeed = 0.35;
    globe.controls().enableZoom = true;
    globe.controls().minDistance = 150;
    globe.controls().maxDistance = 800;
  }, [globeReady, selectedCountry]);

  // When a country is selected, fly camera toward it
  useEffect(() => {
    if (!globeRef.current || !globeReady) return;
    if (selectedCountry) {
      globeRef.current.pointOfView(
        { lat: selectedCountry.lat, lng: selectedCountry.lng, altitude: 1.8 },
        900
      );
      globeRef.current.controls().autoRotate = false;
    } else {
      globeRef.current.pointOfView({ lat: 0, lng: 20, altitude: 2.2 }, 800);
      globeRef.current.controls().autoRotate = true;
    }
  }, [selectedCountry, globeReady]);

  // Click handler for country points
  const handlePointClick = useCallback((point) => {
    const country = AFRICAN_COUNTRIES.find((c) => c.id === point.id);
    if (country) setSelectedCountry(country);
  }, []);

  // Close panel
  const closePanel = useCallback(() => setSelectedCountry(null), []);

  // Arc animation tick (continuous loop via CSS animations — no JS loop needed)
  // We still pulse the arcs color slightly
  const arcColor = useCallback(
    (arc) => [
      arc.color + "cc",
      arc.color + "ff",
    ],
    []
  );

  return (
    <div className="app-root">
      {/* ── Top Stats Bar ── */}
      <div className="stats-bar">
        <div className="stats-inner">
          <span className="stat-item">
            <span className="stat-label">African Import Market</span>
            <span className="stat-value">{GLOBAL_STATS.africanImportMarket}/year</span>
          </span>
          <span className="stat-divider">|</span>
          <span className="stat-item">
            <span className="stat-label">Avg FX savings w/ fintech</span>
            <span className="stat-value gold">{GLOBAL_STATS.fxSavings}</span>
          </span>
          <span className="stat-divider">|</span>
          <span className="stat-item">
            <span className="stat-label">Countries tracked</span>
            <span className="stat-value">{GLOBAL_STATS.countriesTracked}</span>
          </span>
        </div>
      </div>

      {/* ── Globe Container ── */}
      <div
        className="globe-wrap"
        style={{ height: globeHeight }}
        onClick={(e) => {
          // Click on blank space closes panel
          if (e.target === e.currentTarget) closePanel();
        }}
      >
        <Globe
          ref={globeRef}
          width={dimensions.width}
          height={globeHeight}
          backgroundColor="#0a0e1a"
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
          atmosphereColor="#1a4a6e"
          atmosphereAltitude={0.18}
          onGlobeReady={() => setGlobeReady(true)}
          // ── Arcs (trade routes) ──
          arcsData={ARCS}
          arcStartLat="startLat"
          arcStartLng="startLng"
          arcEndLat="endLat"
          arcEndLng="endLng"
          arcColor={arcColor}
          arcStroke={(arc) => strokeForArc(arc.weight)}
          arcDashLength={0.4}
          arcDashGap={0.3}
          arcDashAnimateTime={2200}
          arcAltitudeAutoScale={0.4}
          arcLabel={(arc) => arc.label}
          // ── Country dots ──
          pointsData={POINTS}
          pointLat="lat"
          pointLng="lng"
          pointColor={(p) =>
            selectedCountry && selectedCountry.id === p.id ? "#ffd700" : p.color
          }
          pointAltitude={0.015}
          pointRadius={(p) =>
            selectedCountry && selectedCountry.id === p.id ? 0.65 : 0.45
          }
          pointLabel={(p) => `${p.flag} ${p.name}`}
          onPointClick={handlePointClick}
          // ── Hub dots (trading partners) ──
          customLayerData={HUB_POINTS}
          customThreeObject={() => null}
        />

        {/* Country dots overlay labels on mobile */}
        {!isMobile && (
          <div className="globe-hint">
            Click a country dot to explore trade routes
          </div>
        )}
        {isMobile && !selectedCountry && (
          <div className="globe-hint">Tap a country dot to explore</div>
        )}
      </div>

      {/* ── Side / Bottom Panel ── */}
      {selectedCountry && (
        <div className={`info-panel ${isMobile ? "panel-bottom" : "panel-right"} panel-open`}>
          <div className="panel-header">
            <div className="panel-title-row">
              <span className="country-flag">{selectedCountry.flag}</span>
              <div>
                <h2 className="country-name">{selectedCountry.name}</h2>
                <p className="country-capital">Capital: {selectedCountry.capital}</p>
              </div>
            </div>
            <button className="close-btn" onClick={closePanel} aria-label="Close">
              ✕
            </button>
          </div>

          <div className="panel-body">
            {/* Trade overview */}
            <div className="trade-overview">
              <div className="trade-card">
                <div className="trade-card-label">Total Imports</div>
                <div className="trade-card-value cyan">{selectedCountry.totalImports}</div>
              </div>
              <div className="trade-card">
                <div className="trade-card-label">Total Exports</div>
                <div className="trade-card-value gold">{selectedCountry.totalExports}</div>
              </div>
            </div>

            {/* Top imports */}
            <div className="section">
              <h3 className="section-title">📦 Top Import Categories</h3>
              <div className="import-list">
                {selectedCountry.topImports.map((imp, i) => (
                  <div key={i} className="import-item">
                    <div className="import-bar-wrap">
                      <div
                        className="import-bar"
                        style={{ width: imp.share }}
                      />
                    </div>
                    <div className="import-info">
                      <span className="import-category">{imp.category}</span>
                      <span className="import-value">{imp.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trading partners */}
            <div className="section">
              <h3 className="section-title">🌐 Top Trading Partners</h3>
              <div className="partners-list">
                {selectedCountry.tradingPartners.map((p, i) => (
                  <div key={i} className="partner-item">
                    <span className="partner-rank">#{i + 1}</span>
                    <span className="partner-flag">{p.flag}</span>
                    <span className="partner-name">{p.name}</span>
                    <span className="partner-trend">{p.trend}</span>
                    <span className="partner-volume">{p.tradeVolume}</span>
                    <span className="partner-share">({p.share})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* FX pain & gain */}
            <div className="section fx-section">
              <h3 className="section-title">💸 FX Reality Check</h3>
              <div className="fx-box pain">
                <div className="fx-icon">⚠️</div>
                <p className="fx-text">{selectedCountry.fxChallenges}</p>
              </div>
              <div className="fx-box gain">
                <div className="fx-icon">✅</div>
                <p className="fx-text">{selectedCountry.fxSaving}</p>
              </div>
              <div className="fx-stat-banner">
                <span className="fx-stat-text">{GLOBAL_STATS.fxPainStat}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Watermark ── */}
      <div className="watermark">Powered by Koda 🐾</div>
    </div>
  );
}
