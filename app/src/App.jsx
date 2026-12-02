import { useState, useEffect } from 'react';
import { VeqtVideo, setLiveRates } from './lib/veqt-scene.jsx';

const FACE = 'Archivo, "Noto Sans SC", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const PANEL = {
  background: '#10141d',
  border: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 12,
  padding: '14px 18px',
};

// ── Controls (top-right) ──────────────────────────────────────────────────────
function Controls({ weekly, onWeekly, increase, onIncrease }) {
  const [editingWeekly, setEditingWeekly] = useState(false);
  const [weeklyInput, setWeeklyInput] = useState('');

  function commitWeekly(raw) {
    const n = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(n) && n >= 1 && n <= 9999) onWeekly(n);
    setEditingWeekly(false);
  }

  return (
    <div style={{ position: 'absolute', top: 18, right: 18, zIndex: 10, ...PANEL, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SliderRow
        label="每周定投 · Weekly"
        value={'$' + weekly}
        color="oklch(70% 0.13 248)"
        onValueClick={() => { setWeeklyInput(String(weekly)); setEditingWeekly(true); }}
        editing={editingWeekly}
        editValue={weeklyInput}
        onEditChange={e => setWeeklyInput(e.target.value)}
        onEditBlur={() => commitWeekly(weeklyInput)}
        onEditKey={e => { if (e.key === 'Enter') commitWeekly(weeklyInput); if (e.key === 'Escape') setEditingWeekly(false); }}
      >
        <input type="range" min={25} max={2000} step={25} value={Math.min(weekly, 2000)}
          onChange={e => onWeekly(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'oklch(70% 0.13 248)' }} />
      </SliderRow>
      <SliderRow
        label="年递增 · Annual increase"
        value={(increase > 0 ? '+' : '') + fmt1(increase) + '%'}
        color="oklch(72% 0.14 156)"
      >
        <input type="range" min={0} max={6} step={0.5} value={increase}
          onChange={e => onIncrease(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'oklch(72% 0.14 156)' }} />
      </SliderRow>
    </div>
  );
}

function SliderRow({ label, value, color, children, onValueClick, editing, editValue, onEditChange, onEditBlur, onEditKey }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: FACE, fontSize: 13, color: '#8b93a1' }}>
        <span>{label}</span>
        {editing ? (
          <input
            autoFocus
            value={editValue}
            onChange={onEditChange}
            onBlur={onEditBlur}
            onKeyDown={onEditKey}
            style={{ fontFamily: MONO, fontSize: 14, fontWeight: 600, color, background: 'transparent',
              border: 'none', borderBottom: `1px solid ${color}`, outline: 'none',
              width: 72, textAlign: 'right', padding: '1px 0' }}
          />
        ) : (
          <span
            onClick={onValueClick}
            title="点击编辑"
            style={{ fontFamily: MONO, fontSize: 14, fontWeight: 600, color, cursor: 'text', borderBottom: '1px solid transparent' }}
          >{value}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function fmt1(v) { return v % 1 === 0 ? v.toFixed(0) : v.toFixed(1); }

// ── Live data badge (top-left) ────────────────────────────────────────────────
function LiveDataBadge({ data }) {
  if (!data?.updatedAt) return null;
  const rows = [
    { label: '1年', key: 'return1yr' },
    { label: '3年', key: 'return3yr' },
    { label: '5年', key: 'return5yr' },
    { label: '自成立', key: 'returnInception' },
  ].filter(r => data[r.key] != null);
  if (rows.length === 0) return null;
  const color = v => v >= 7 ? 'oklch(72% 0.14 156)' : v >= 4 ? 'oklch(70% 0.13 248)' : 'oklch(76% 0.12 72)';
  return (
    <div style={{ position: 'absolute', top: 18, left: 18, zIndex: 10, ...PANEL, minWidth: 190 }}>
      <div style={{ fontFamily: FACE, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#525b6a', marginBottom: 10 }}>
        VEQT.TO 实际年化
      </div>
      {rows.map(r => (
        <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 13, marginBottom: 5 }}>
          <span style={{ color: '#525b6a' }}>{r.label}</span>
          <span style={{ color: color(data[r.key]), fontWeight: 600 }}>{data[r.key] > 0 ? '+' : ''}{data[r.key]}%</span>
        </div>
      ))}
      {data.currentPrice && (
        <div style={{ fontFamily: MONO, fontSize: 12, color: '#8b93a1', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 8, marginTop: 8 }}>
          现价 ${data.currentPrice} CAD
        </div>
      )}
      <div style={{ fontFamily: MONO, fontSize: 10, color: '#525b6a', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: 8, marginTop: 6 }}>
        数据更新 {data.updatedAt}
      </div>
    </div>
  );
}

// ── News panel (bottom-left) ──────────────────────────────────────────────────
function NewsBadge({ news }) {
  const [open, setOpen] = useState(false);
  if (!news?.length) return null;
  return (
    <div style={{ position: 'absolute', bottom: 56, left: 18, zIndex: 10, ...PANEL, maxWidth: 420 }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
      >
        <span style={{ fontFamily: FACE, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#525b6a' }}>
          VEQT 最新资讯
        </span>
        <span style={{ fontFamily: MONO, fontSize: 13, color: '#525b6a', marginLeft: 12 }}>{open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {news.map((item, i) => (
            <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
              style={{ textDecoration: 'none', display: 'block', borderTop: i > 0 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingTop: i > 0 ? 10 : 0 }}>
              <div style={{ fontFamily: FACE, fontSize: 13, color: '#e9edf3', lineHeight: 1.4, marginBottom: 3 }}>{item.title}</div>
              <div style={{ fontFamily: MONO, fontSize: 11, color: '#525b6a' }}>{item.source} · {item.date}</div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
function App() {
  const [weekly, setWeekly] = useState(150);
  const [annualIncrease, setAnnualIncrease] = useState(3);
  const [veqtData, setVeqtData] = useState(null);

  useEffect(() => {
    fetch('/veqt-data.json')
      .then(r => r.json())
      .then(d => {
        if (d.updatedAt) {
          setLiveRates(d.return5yr, d.returnInception);
          setVeqtData(d);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', background: '#0a0d14' }}>
      <LiveDataBadge data={veqtData} />
      <Controls weekly={weekly} onWeekly={setWeekly} increase={annualIncrease} onIncrease={setAnnualIncrease} />
      <NewsBadge news={veqtData?.news} />
      <VeqtVideo annualIncrease={annualIncrease} weeklyContrib={weekly} />
    </div>
  );
}

export default App;
