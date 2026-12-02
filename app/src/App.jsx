import { useState, useEffect } from 'react';
import { VeqtVideo } from './lib/veqt-scene.jsx';

const FACE = 'Archivo, "Noto Sans SC", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

function fmtIncrease(v) {
  return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)) + '%';
}

// ── Slider: contribution escalation ──────────────────────────────────────────
function IncreaseControl({ value, onChange }) {
  return (
    <div style={{
      position: 'absolute', top: 18, right: 18, zIndex: 10,
      background: '#10141d', border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 12, padding: '14px 18px',
      display: 'flex', flexDirection: 'column', gap: 8,
      minWidth: 240,
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
        fontFamily: FACE, fontSize: 13, color: '#8b93a1',
      }}>
        <span>定投每年递增 · Annual increase</span>
        <span style={{ fontFamily: MONO, fontSize: 14, fontWeight: 600, color: 'oklch(72% 0.14 156)' }}>
          {value > 0 ? '+' : ''}{fmtIncrease(value)}
        </span>
      </div>
      <input
        type="range"
        min={0} max={6} step={0.5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'oklch(72% 0.14 156)' }}
      />
    </div>
  );
}

// ── Live data: actual VEQT annualized returns (fetched from /veqt-data.json) ─
function LiveDataBadge({ data }) {
  if (!data?.updatedAt) return null;

  const rows = [
    { label: '1年', key: 'return1yr' },
    { label: '3年', key: 'return3yr' },
    { label: '5年', key: 'return5yr' },
    { label: '自成立', key: 'returnInception' },
  ].filter(r => data[r.key] != null);

  if (rows.length === 0) return null;

  const color = (v) =>
    v >= 7 ? 'oklch(72% 0.14 156)'   // green — optimistic range
    : v >= 4 ? 'oklch(70% 0.13 248)' // blue  — base range
    : 'oklch(76% 0.12 72)';          // amber — conservative range

  return (
    <div style={{
      position: 'absolute', top: 18, left: 18, zIndex: 10,
      background: '#10141d', border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 12, padding: '14px 18px', minWidth: 190,
    }}>
      <div style={{
        fontFamily: FACE, fontSize: 11, letterSpacing: '0.18em',
        textTransform: 'uppercase', color: '#525b6a', marginBottom: 10,
      }}>
        VEQT.TO 实际年化
      </div>

      {rows.map(r => (
        <div key={r.key} style={{
          display: 'flex', justifyContent: 'space-between',
          fontFamily: MONO, fontSize: 13, marginBottom: 5,
        }}>
          <span style={{ color: '#525b6a' }}>{r.label}</span>
          <span style={{ color: color(data[r.key]), fontWeight: 600 }}>
            {data[r.key] > 0 ? '+' : ''}{data[r.key]}%
          </span>
        </div>
      ))}

      {data.currentPrice && (
        <div style={{
          fontFamily: MONO, fontSize: 12, color: '#8b93a1',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          paddingTop: 8, marginTop: 8,
        }}>
          现价 ${data.currentPrice} CAD
        </div>
      )}

      <div style={{
        fontFamily: MONO, fontSize: 10, color: '#525b6a',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        paddingTop: 8, marginTop: 6,
      }}>
        数据更新 {data.updatedAt}
      </div>
    </div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
function App() {
  const [annualIncrease, setAnnualIncrease] = useState(3);
  const [veqtData, setVeqtData] = useState(null);

  useEffect(() => {
    fetch('/veqt-data.json')
      .then(r => r.json())
      .then(d => { if (d.updatedAt) setVeqtData(d); })
      .catch(() => {}); // silent fail — data panel simply stays hidden
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', background: '#0a0d14' }}>
      <LiveDataBadge data={veqtData} />
      <IncreaseControl value={annualIncrease} onChange={setAnnualIncrease} />
      <VeqtVideo annualIncrease={annualIncrease} />
    </div>
  );
}

export default App;
