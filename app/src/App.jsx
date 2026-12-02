import { useState, useEffect, useRef, useMemo } from 'react';

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  bg: '#0a0d14', panel: '#10141d', border: 'rgba(255,255,255,0.07)',
  text: '#e9edf3', muted: '#8b93a1', faint: '#525b6a',
  pess: 'oklch(76% 0.12 72)', base: 'oklch(70% 0.13 248)', opt: 'oklch(72% 0.14 156)',
  contrib: '#3c4452', green: 'oklch(72% 0.14 156)',
};
const FACE = 'Archivo,"Noto Sans SC",system-ui,sans-serif';
const MONO = '"JetBrains Mono",ui-monospace,monospace';
const START = 2026;
const INFL  = 0.021;

// ── Model ─────────────────────────────────────────────────────────────────────
function buildModel({ weekly, years, increase, rates }) {
  const annual = weekly * 52;
  function series(r) {
    const wk = Math.pow(1 + r, 1 / 52) - 1;
    let bal = 0;
    const out = [0];
    for (let y = 1; y <= years; y++) {
      const wkAmt = (annual * Math.pow(1 + increase, y - 1)) / 52;
      for (let w = 0; w < 52; w++) { bal += wkAmt; bal *= 1 + wk; }
      out.push(bal);
    }
    return out;
  }
  const contrib = [0]; let c = 0;
  for (let y = 1; y <= years; y++) { c += annual * Math.pow(1 + increase, y - 1); contrib.push(c); }
  const ser    = rates.map(r => series(r));
  const finals = ser.map(s => s[years]);
  const totalC = contrib[years];
  const growth = finals[1] - totalC;
  return {
    ser, contrib, finals, totalC, growth,
    realBase: finals[1] / Math.pow(1 + INFL, years),
    taxSaved: growth * 0.15,
    ymax: Math.max(500000, Math.ceil(finals[2] / 200000) * 200000),
  };
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const money = v => '$' + Math.round(v).toLocaleString('en-US');
const fmt1  = v => (Math.round(v * 10) / 10).toFixed(v % 1 === 0 ? 0 : 1);
const fmtAx = g => g === 0 ? '$0' : g >= 1e6 ? '$' + (g / 1e6).toFixed(1) + 'M' : '$' + Math.round(g / 1000) + 'K';

// ── Chart ─────────────────────────────────────────────────────────────────────
function Chart({ model, years, colors }) {
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const W = 900, H = 340, PL = 68, PR = 16, PT = 16, PB = 40;
  const cw = W - PL - PR, ch = H - PT - PB;
  const xOf = i => PL + (i / years) * cw;
  const yOf = v => PT + ch - (v / model.ymax) * ch;
  const grid = [0, 1, 2, 3, 4, 5].map(i => (i * model.ymax) / 5);
  const xticks = [...new Set([0, Math.round(years/4), Math.round(years/2), Math.round(3*years/4), years])];
  const pts = ser => ser.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ');

  function onMove(e) {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width) - PL;
    const idx = Math.round((x / cw) * years);
    if (idx >= 0 && idx <= years) setHover(idx);
    else setHover(null);
  }

  const tipLeft = hover != null && hover > years * 0.65;

  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setHover(null)}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        onMouseMove={onMove}>
        {/* grid */}
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={PL} y1={yOf(g)} x2={W - PR} y2={yOf(g)} stroke={C.border} strokeWidth="1" />
            <text x={PL - 8} y={yOf(g) + 4} textAnchor="end" fill={C.faint} fontFamily={MONO} fontSize="11">{fmtAx(g)}</text>
          </g>
        ))}
        {/* x-axis labels */}
        {xticks.map(i => (
          <text key={i} x={xOf(i)} y={H - 8} textAnchor="middle" fill={C.faint} fontFamily={MONO} fontSize="11">{START + i}</text>
        ))}
        {/* contributions fill */}
        <polygon
          points={`${xOf(0)},${yOf(0)} ${model.contrib.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ')} ${xOf(years)},${yOf(0)}`}
          fill="rgba(60,68,82,0.25)"
        />
        <polyline points={pts(model.contrib)} fill="none" stroke={C.contrib} strokeWidth="1.5" strokeDasharray="5 7" />
        {/* scenario lines */}
        {model.ser.map((ser, i) => (
          <polyline key={i} points={pts(ser)} fill="none" stroke={colors[i]}
            strokeWidth={i === 1 ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {/* hover */}
        {hover != null && <>
          <line x1={xOf(hover)} y1={PT} x2={xOf(hover)} y2={H - PB} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          {model.ser.map((ser, i) => (
            <circle key={i} cx={xOf(hover)} cy={yOf(ser[hover])} r="5" fill={colors[i]} stroke={C.bg} strokeWidth="2" />
          ))}
          <circle cx={xOf(hover)} cy={yOf(model.contrib[hover])} r="4" fill={C.contrib} stroke={C.bg} strokeWidth="2" />
        </>}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 20, padding: '0 0 4px 68px', flexWrap: 'wrap' }}>
        {['保守', '中性', '乐观'].map((cn, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: FACE, fontSize: 12, color: colors[i] }}>
            <div style={{ width: 20, height: i === 1 ? 3 : 2, borderRadius: 2, background: colors[i] }} />
            {cn}
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: FACE, fontSize: 12, color: C.contrib }}>
          <div style={{ width: 20, height: 2, borderRadius: 2, background: C.contrib, opacity: 0.7 }} />
          累计投入
        </div>
      </div>

      {/* Tooltip */}
      {hover != null && (
        <div style={{
          position: 'absolute', top: 20, zIndex: 5, pointerEvents: 'none',
          left: tipLeft ? undefined : `calc(${(xOf(hover) / W * 100)}% + 10px)`,
          right: tipLeft ? `calc(${100 - xOf(hover) / W * 100}% + 10px)` : undefined,
          background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: '12px 16px', minWidth: 170,
        }}>
          <div style={{ fontFamily: FACE, fontSize: 12, color: C.muted, marginBottom: 8 }}>
            {START + hover} · 第 {hover} 年
          </div>
          {model.ser.map((ser, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: MONO, fontSize: 12, marginBottom: 3 }}>
              <span style={{ color: C.faint }}>{['保守', '中性', '乐观'][i]}</span>
              <span style={{ color: colors[i], fontWeight: 600 }}>{money(ser[hover])}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 12,
            borderTop: `1px solid ${C.border}`, marginTop: 6, paddingTop: 6, color: C.faint }}>
            <span>已投入</span><span>{money(model.contrib[hover])}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Summary cards ─────────────────────────────────────────────────────────────
function SummaryCards({ model, years, rates, colors, liveData }) {
  const scenarios = ['保守', '中性', '乐观'];
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <StatCard label="累计投入" value={money(model.totalC)} sub={`${years} 年定投`} color={C.faint} />
      {model.finals.map((f, i) => (
        <StatCard key={i} label={`${scenarios[i]} · ${fmt1(rates[i] * 100)}%/yr`}
          value={money(f)} sub={`增值 ${money(f - model.totalC)}`}
          color={colors[i]} highlight={i === 1} />
      ))}
      <StatCard label="2026 年购买力" value={money(model.realBase)}
        sub={`按 ${fmt1(INFL * 100)}% 通胀折算`} color={C.muted} />
      {liveData?.currentPrice && (
        <StatCard label="VEQT 现价" value={`$${liveData.currentPrice}`} sub="CAD · 实时" color={C.green} />
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color, highlight }) {
  return (
    <div style={{ flex: '1 1 160px', background: C.panel,
      border: `1px solid ${highlight ? color : C.border}`,
      borderTop: `3px solid ${highlight ? color : C.border}`,
      borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ fontFamily: FACE, fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: color || C.faint, marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em' }}>{value}</div>
      {sub && <div style={{ fontFamily: FACE, fontSize: 12, color: C.muted, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ── Inputs ─────────────────────────────────────────────────────────────────────
function InputSlider({ label, value, onChange, min, max, step, fmt, prefix = '', suffix = '' }) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState('');
  function commit(v) {
    const n = parseFloat(String(v).replace(/[^0-9.]/g, ''));
    if (!isNaN(n)) onChange(Math.max(min, Math.min(max, n)));
    setEditing(false);
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FACE, fontSize: 12, color: C.muted }}>
        <span>{label}</span>
        {editing ? (
          <input autoFocus value={raw} onChange={e => setRaw(e.target.value)}
            onBlur={() => commit(raw)}
            onKeyDown={e => { if (e.key === 'Enter') commit(raw); if (e.key === 'Escape') setEditing(false); }}
            style={{ fontFamily: MONO, fontSize: 13, fontWeight: 600, color: C.text, background: 'transparent',
              border: 'none', borderBottom: `1px solid ${C.base}`, outline: 'none', width: 80, textAlign: 'right', padding: '0 0 1px' }} />
        ) : (
          <span onClick={() => { setRaw(String(value)); setEditing(true); }}
            title="点击输入"
            style={{ fontFamily: MONO, fontSize: 13, fontWeight: 600, color: C.text, cursor: 'text' }}>
            {prefix}{fmt ? fmt(value) : value}{suffix}
          </span>
        )}
      </div>
      <input type="range" min={min} max={max} step={step} value={Math.min(value, max)}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: C.base, margin: 0 }} />
    </div>
  );
}

// ── Year-by-year table ────────────────────────────────────────────────────────
function YearTable({ model, years, colors }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 20px', cursor: 'pointer', userSelect: 'none' }}>
        <span style={{ fontFamily: FACE, fontSize: 13, color: C.muted }}>逐年明细 Year-by-year</span>
        <span style={{ fontFamily: MONO, fontSize: 12, color: C.faint }}>{open ? '▲ 收起' : '▼ 展开'}</span>
      </div>
      {open && (
        <div style={{ overflowX: 'auto', borderTop: `1px solid ${C.border}` }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: MONO, fontSize: 12 }}>
            <thead>
              <tr>
                {['年份', '已投入', '保守', '中性', '乐观'].map((h, i) => (
                  <th key={i} style={{ padding: '8px 16px', textAlign: i === 0 ? 'left' : 'right', fontWeight: 600,
                    color: [C.faint, C.faint, C.pess, C.base, C.opt][i], background: C.panel, position: 'sticky', top: 0 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: years + 1 }, (_, i) => i).map(i => (
                <tr key={i} style={{ background: i % 2 ? 'rgba(255,255,255,0.015)' : 'transparent' }}>
                  <td style={{ padding: '5px 16px', color: C.muted }}>{START + i}</td>
                  <td style={{ padding: '5px 16px', textAlign: 'right', color: C.faint }}>{money(model.contrib[i])}</td>
                  {model.ser.map((ser, j) => (
                    <td key={j} style={{ padding: '5px 16px', textAlign: 'right', color: colors[j] }}>{money(ser[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── News panel ────────────────────────────────────────────────────────────────
function NewsPanel({ news }) {
  const [open, setOpen] = useState(false);
  if (!news?.length) return null;
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 20px', cursor: 'pointer', userSelect: 'none' }}>
        <span style={{ fontFamily: FACE, fontSize: 13, color: C.muted }}>VEQT 最新资讯</span>
        <span style={{ fontFamily: MONO, fontSize: 12, color: C.faint }}>{open ? '▲ 收起' : '▼ 展开'}</span>
      </div>
      {open && (
        <div style={{ padding: '0 20px 16px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
          {news.map((item, i) => (
            <a key={i} href={item.url} target="_blank" rel="noopener noreferrer"
              style={{ textDecoration: 'none', display: 'block' }}>
              <div style={{ fontFamily: FACE, fontSize: 13, color: C.text, lineHeight: 1.5, marginBottom: 2 }}>{item.title}</div>
              <div style={{ fontFamily: MONO, fontSize: 11, color: C.faint }}>{item.source}{item.date ? ' · ' + item.date : ''}</div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Live data badge ───────────────────────────────────────────────────────────
function LiveBadge({ data, onApplyRates }) {
  if (!data?.updatedAt) return null;
  const rows = [
    { label: '1年', key: 'return1yr' }, { label: '3年', key: 'return3yr' },
    { label: '5年', key: 'return5yr' }, { label: '自成立', key: 'returnInception' },
  ].filter(r => data[r.key] != null);
  if (!rows.length) return null;
  const col = v => v >= 7 ? C.opt : v >= 4 ? C.base : C.pess;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      {rows.map(r => (
        <div key={r.key} style={{ fontFamily: MONO, fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ color: C.faint }}>{r.label}</span>
          <span style={{ color: col(data[r.key]), fontWeight: 700 }}>{data[r.key] > 0 ? '+' : ''}{data[r.key]}%</span>
        </div>
      ))}
      {onApplyRates && (
        <button onClick={onApplyRates}
          style={{ fontFamily: FACE, fontSize: 11, color: C.base, border: `1px solid ${C.base}`,
            borderRadius: 20, padding: '3px 10px', background: 'transparent', cursor: 'pointer', letterSpacing: '0.08em' }}>
          套用实际数据
        </button>
      )}
      <span style={{ fontFamily: MONO, fontSize: 10, color: C.faint }}>更新 {data.updatedAt}</span>
    </div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
const COLORS = [C.pess, C.base, C.opt];
const DEFAULT_RATES = [0.04, 0.07, 0.095];

export default function App() {
  const [weekly,   setWeekly]   = useState(150);
  const [years,    setYears]    = useState(27);
  const [increase, setIncrease] = useState(0.03);
  const [rates,    setRates]    = useState(DEFAULT_RATES);
  const [liveData, setLiveData] = useState(null);

  useEffect(() => {
    fetch('/veqt-data.json').then(r => r.json())
      .then(d => { if (d.updatedAt) setLiveData(d); })
      .catch(() => {});
  }, []);

  function applyLiveRates() {
    const r5  = liveData?.return5yr       != null ? liveData.return5yr / 100       : null;
    const rIn = liveData?.returnInception != null ? liveData.returnInception / 100 : null;
    const base = Math.min(...[r5, rIn].filter(Boolean));
    if (!base || base <= 0) return;
    setRates([
      Math.round(base * 0.75 * 1000) / 1000,
      Math.round(base * 1000) / 1000,
      Math.round(base * 1.25 * 1000) / 1000,
    ]);
  }

  const model = useMemo(() => buildModel({ weekly, years, increase, rates }), [weekly, years, increase, rates]);

  const labels = ['保守 Conservative', '中性 Base case', '乐观 Optimistic'];

  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text, fontFamily: FACE }}>
      {/* Header */}
      <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.border}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: C.faint, marginBottom: 2 }}>
            VEQT · TFSA · {START}→{START + years}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em' }}>27年定投预测</div>
        </div>
        <LiveBadge data={liveData}
          onApplyRates={liveData?.return5yr ? applyLiveRates : null} />
      </div>

      {/* Body */}
      <div style={{ display: 'flex', gap: 0, minHeight: 'calc(100vh - 65px)' }}>
        {/* Sidebar */}
        <div style={{ width: 260, flexShrink: 0, padding: '24px 20px', borderRight: `1px solid ${C.border}`,
          display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Section title="投入参数">
            <InputSlider label="每周定投 Weekly" value={weekly} onChange={setWeekly}
              min={25} max={2000} step={25} prefix="$" />
            <InputSlider label="投资年限 Years" value={years} onChange={v => setYears(Math.round(v))}
              min={5} max={40} step={1} suffix=" 年" />
            <InputSlider label="年递增 Annual increase" value={increase * 100} onChange={v => setIncrease(v / 100)}
              min={0} max={10} step={0.5} fmt={v => fmt1(v)} prefix={increase > 0 ? '+' : ''} suffix="%" />
          </Section>

          <Section title="收益率假设">
            {rates.map((r, i) => (
              <InputSlider key={i} label={labels[i]} value={r * 100} onChange={v => {
                const next = [...rates]; next[i] = Math.round(v / 100 * 1000) / 1000; setRates(next);
              }} min={0} max={20} step={0.5} fmt={v => fmt1(v)} suffix="% / yr" />
            ))}
            <button onClick={() => setRates(DEFAULT_RATES)}
              style={{ fontFamily: FACE, fontSize: 11, color: C.faint, border: `1px solid ${C.border}`,
                borderRadius: 6, padding: '5px 10px', background: 'transparent', cursor: 'pointer', marginTop: 2 }}>
              恢复默认 Reset
            </button>
          </Section>

          <Section title="结果摘要">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {model.finals.map((f, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 12 }}>
                  <span style={{ color: COLORS[i] }}>{['保守', '中性', '乐观'][i]}</span>
                  <span style={{ color: C.text, fontWeight: 600 }}>{money(f)}</span>
                </div>
              ))}
              <div style={{ height: 1, background: C.border, margin: '4px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 12 }}>
                <span style={{ color: C.faint }}>累计投入</span>
                <span style={{ color: C.faint }}>{money(model.totalC)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 12 }}>
                <span style={{ color: C.faint }}>TFSA 免税增值</span>
                <span style={{ color: C.opt }}>+{money(model.growth)}</span>
              </div>
            </div>
          </Section>

          <div style={{ marginTop: 'auto', fontFamily: MONO, fontSize: 10, color: C.faint, lineHeight: 1.6 }}>
            预测模型 · 非投资建议<br />
            通胀按 {fmt1(INFL * 100)}% 折算购买力
          </div>
        </div>

        {/* Main */}
        <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: 20, overflowX: 'hidden' }}>
          <SummaryCards model={model} years={years} rates={rates} colors={COLORS} liveData={liveData} />
          <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: '20px 20px 12px' }}>
            <div style={{ fontFamily: FACE, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.faint, marginBottom: 16 }}>
              账户增长曲线 · {START} → {START + years}
            </div>
            <Chart model={model} years={years} colors={COLORS} />
          </div>
          <YearTable model={model} years={years} colors={COLORS} />
          <NewsPanel news={liveData?.news} />
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontFamily: FACE, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: C.faint }}>{title}</div>
      {children}
    </div>
  );
}
