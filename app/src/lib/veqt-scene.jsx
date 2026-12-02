// VEQT 27-year TFSA projection — animated scene.
// Ported from the Claude Design prototype: imports from the local animations
// engine instead of reading globals off window.

import { Stage, Sprite, useSprite, Easing, clamp } from './animations.jsx';

// ── Palette ──────────────────────────────────────────────────────────────────
const COL = {
  bg:    '#0a0d14',
  panel: '#10141d',
  line:  'rgba(255,255,255,0.07)',
  grid:  'rgba(255,255,255,0.05)',
  text:  '#e9edf3',
  muted: '#8b93a1',
  faint: '#525b6a',
  pess:  'oklch(76% 0.12 72)',
  base:  'oklch(70% 0.13 248)',
  opt:   'oklch(72% 0.14 156)',
  contrib:'#3c4452',
};
const FACE = 'Archivo, "Noto Sans SC", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

// ── Model inputs ─────────────────────────────────────────────────────────────
const ANNUAL = 7800, N = 27, START = 2026;
const INFL = 0.021;
let SCN = [
  { key:'pess', cn:'保守',  en:'Conservative', rate:0.04,  color:COL.pess },
  { key:'base', cn:'中性',  en:'Base case',    rate:0.07,  color:COL.base },
  { key:'opt',  cn:'乐观',  en:'Optimistic',   rate:0.095, color:COL.opt  },
];

function series(r, incr) {
  const wk = Math.pow(1 + r, 1/52) - 1;
  let bal = 0; const out = [0];
  for (let y = 1; y <= N; y++) {
    const wkAmt = (ANNUAL * Math.pow(1 + incr, y - 1)) / 52;
    for (let w = 0; w < 52; w++) { bal += wkAmt; bal *= (1 + wk); }
    out.push(bal);
  }
  return out;
}

const INFL_FACTOR = Math.pow(1 + INFL, N);
let INCREASE = 0;
let SER, CONTRIB, FINAL, TOTAL_CONTRIB, GROWTH, REAL_BASE, TAX_SAVED, YMAX, GRID;

function buildModel(incr) {
  INCREASE = incr;
  SER = { pess: series(0.04, incr), base: series(0.07, incr), opt: series(0.095, incr) };
  CONTRIB = [0];
  let c = 0;
  for (let y = 1; y <= N; y++) { c += ANNUAL * Math.pow(1 + incr, y - 1); CONTRIB.push(c); }
  FINAL = { pess: SER.pess[N], base: SER.base[N], opt: SER.opt[N] };
  TOTAL_CONTRIB = CONTRIB[N];
  GROWTH = FINAL.base - TOTAL_CONTRIB;
  REAL_BASE = FINAL.base / INFL_FACTOR;
  TAX_SAVED = GROWTH * 0.15;
  YMAX = Math.max(1000000, Math.ceil(FINAL.opt / 250000) * 250000);
  const step = YMAX / 5;
  GRID = [0,1,2,3,4,5].map(i => i * step);
}
buildModel(0);

// ── Formatting ───────────────────────────────────────────────────────────────
const money   = (v) => '$' + Math.round(v).toLocaleString('en-US');
const ratePct = (r) => { const p = Math.round(r*1000)/10; return (p%1===0?p.toFixed(0):p.toFixed(1))+'%'; };
const fmtAxis = (g) => g===0?'$0': g>=1000000?'$'+(g/1000000).toFixed(2).replace(/\.?0+$/,'')+'M':'$'+Math.round(g/1000)+'K';

// ── Helpers ──────────────────────────────────────────────────────────────────
function panelFade(t, dur, entry=0.55, exit=0.55) {
  const ex = Math.max(0, dur - exit);
  if (t < entry)  return { o: Easing.easeOutCubic(clamp(t/entry,0,1)),          y: (1-Easing.easeOutCubic(clamp(t/entry,0,1)))*18 };
  if (t > ex)   { const q = Easing.easeInCubic(clamp((t-ex)/exit,0,1)); return { o: 1-q, y: -q*12 }; }
  return { o:1, y:0 };
}
function reveal(t, start, dur, ease=Easing.easeOutCubic) {
  return ease(clamp((t-start)/dur, 0, 1));
}

function Num({ to, start=0.3, dur=1.3, fmt=money, style }) {
  const { localTime } = useSprite();
  const p = reveal(localTime, start, dur);
  return <span style={{ fontFamily:MONO, fontVariantNumeric:'tabular-nums', letterSpacing:'-0.02em', ...style }}>{fmt(to*p)}</span>;
}

function Kicker({ children, x, y, color=COL.muted, align='left' }) {
  return <div style={{ position:'absolute', left:x, top:y, transform:align==='center'?'translateX(-50%)':'none',
    fontFamily:FACE, fontSize:19, fontWeight:600, letterSpacing:'0.32em', textTransform:'uppercase', color }}>{children}</div>;
}

// ── Backdrop ─────────────────────────────────────────────────────────────────
function Backdrop() {
  return (
    <div style={{ position:'absolute', inset:0, background:`radial-gradient(120% 90% at 50% -10%, #121826 0%, ${COL.bg} 55%)` }}>
      <svg width="1920" height="1080" style={{ position:'absolute', inset:0 }}>
        <defs>
          <pattern id="dots" width="46" height="46" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.035)" />
          </pattern>
        </defs>
        <rect width="1920" height="1080" fill="url(#dots)" />
      </svg>
      <div style={{ position:'absolute', left:64, bottom:40, fontFamily:MONO, fontSize:14, letterSpacing:'0.18em', color:COL.faint }}>VEQT · TFSA · 27-YEAR MODEL</div>
      <div style={{ position:'absolute', right:64, bottom:40, fontFamily:MONO, fontSize:14, letterSpacing:'0.18em', color:COL.faint }}>预测示意 · NOT INVESTMENT ADVICE</div>
      {INCREASE > 0 && (
        <div style={{ position:'absolute', left:'50%', top:32, transform:'translateX(-50%)', fontFamily:MONO, fontSize:15, letterSpacing:'0.14em',
          color:COL.opt, border:`1px solid ${COL.opt}`, borderRadius:20, padding:'7px 18px', background:'rgba(0,0,0,0.2)' }}>
          定投每年 +{ratePct(INCREASE)} · 从 2027 起
        </div>
      )}
    </div>
  );
}

// ── Scene 1 · Opening ────────────────────────────────────────────────────────
function Chip({ cn, en, value, color, delay }) {
  const { localTime } = useSprite();
  const p = reveal(localTime, delay, 0.5, Easing.easeOutBack);
  return (
    <div style={{ opacity:clamp(p,0,1), transform:`translateY(${(1-clamp(p,0,1))*20}px)`,
      background:COL.panel, border:`1px solid ${COL.line}`, borderRadius:14,
      padding:'22px 26px', minWidth:248, display:'flex', flexDirection:'column', gap:8 }}>
      <div style={{ fontFamily:FACE, fontSize:16, fontWeight:600, letterSpacing:'0.16em', textTransform:'uppercase', color:color||COL.muted }}>{en}</div>
      <div style={{ fontFamily:MONO, fontSize:34, fontWeight:600, color:COL.text, letterSpacing:'-0.02em' }}>{value}</div>
      <div style={{ fontFamily:FACE, fontSize:18, color:COL.muted }}>{cn}</div>
    </div>
  );
}
function SceneOpen() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={960} y={232} align="center" color={COL.base}>27-Year Projection · 27年定投预测</Kicker>
      <div style={{ position:'absolute', left:960, top:300, transform:'translateX(-50%)', textAlign:'center', width:1500 }}>
        <div style={{ fontFamily:FACE, fontSize:92, fontWeight:700, color:COL.text, letterSpacing:'-0.02em', lineHeight:1.08,
          opacity:reveal(localTime,0.35,0.6), transform:`translateY(${(1-reveal(localTime,0.35,0.6))*22}px)` }}>
          每周 $150 投入 VEQT
        </div>
        <div style={{ fontFamily:FACE, fontSize:52, fontWeight:500, color:COL.muted, marginTop:14, letterSpacing:'-0.01em',
          opacity:reveal(localTime,0.7,0.6), transform:`translateY(${(1-reveal(localTime,0.7,0.6))*22}px)` }}>
          存入 TFSA 免税账户，坚持 27 年
        </div>
      </div>
      <div style={{ position:'absolute', left:960, top:620, transform:'translateX(-50%)', display:'flex', gap:22 }}>
        <Chip en="Weekly" value={"$"+WEEKLY_AMT} cn="每周投入" delay={1.15} />
        <Chip en="Per year" value={INCREASE>0?'$7,800+':'$7,800'} cn={INCREASE>0?`首年，之后每年 +${ratePct(INCREASE)}`:'每年合计'} delay={1.32} />
        <Chip en="Holding" value="VEQT" cn="全球股票 ETF" color={COL.opt} delay={1.49} />
        <Chip en="Horizon" value="2026→52" cn="共 27 年" delay={1.66} />
      </div>
    </div>
  );
}

// ── Scene 2 · Growth chart ────────────────────────────────────────────────────
const CX=150, CR=1790, CTOP=360, CBOT=905;
const X = (i) => CX + (i/N)*(CR-CX);
const Y = (v) => CBOT - (v/YMAX)*(CBOT-CTOP);
function valueAt(ser,rv){ const f=Math.floor(rv); if(f>=N)return ser[N]; return ser[f]+(ser[f+1]-ser[f])*(rv-f); }
function linePoints(ser,rv){
  const pts=[]; const full=Math.min(Math.floor(rv),N);
  for(let i=0;i<=full;i++) pts.push(X(i)+','+Y(ser[i]));
  if(rv>full&&full<N){ const fr=rv-full; pts.push((X(full)+(X(full+1)-X(full))*fr)+','+(Y(ser[full]+(ser[full+1]-ser[full])*fr))); }
  return pts.join(' ');
}
function headPos(ser,rv){
  const full=Math.min(Math.floor(rv),N); const fr=Math.min(rv,N)-full;
  if(full>=N)return[X(N),Y(ser[N])];
  return[X(full)+(X(full+1)-X(full))*fr, Y(ser[full]+(ser[full+1]-ser[full])*fr)];
}
function SceneGrowth() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration, 0.6, 0.6);
  const axis = reveal(localTime, 0, 1.2);
  const rv = reveal(localTime, 1.6, 12.5, Easing.easeInOutCubic) * N;
  const yr = clamp(Math.round(START-1+rv), START, START+N-1);
  const baseV = valueAt(SER.base, rv);
  const xticks = [1,7,13,19,27];
  const [hx,hy] = headPos(SER.base, rv);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={CX} y={92}>账户总值 · Account value (CAD)</Kicker>
      <div style={{ position:'absolute', right:130, top:84, display:'flex', gap:26 }}>
        {SCN.map(s => (
          <div key={s.key} style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:26, height:4, borderRadius:2, background:s.color }} />
            <div style={{ fontFamily:FACE, fontSize:18, color:COL.muted }}>
              <span style={{ color:s.color, fontWeight:600 }}>{s.cn}</span> {ratePct(s.rate)}/yr
            </div>
          </div>
        ))}
      </div>
      <div style={{ position:'absolute', left:CX, top:150, display:'flex', alignItems:'baseline', gap:28 }}>
        <div style={{ fontFamily:MONO, fontSize:120, fontWeight:700, color:COL.text, letterSpacing:'-0.03em', lineHeight:1 }}>{yr}</div>
        <div style={{ display:'flex', flexDirection:'column' }}>
          <div style={{ fontFamily:FACE, fontSize:18, fontWeight:600, letterSpacing:'0.14em', textTransform:'uppercase', color:COL.base }}>中性预测 · Base case · 7%/yr</div>
          <div style={{ fontFamily:MONO, fontSize:74, fontWeight:700, color:COL.text, letterSpacing:'-0.03em', fontVariantNumeric:'tabular-nums' }}>{money(baseV)}</div>
        </div>
      </div>
      <svg width="1920" height="1080" style={{ position:'absolute', inset:0 }}>
        <defs>
          <linearGradient id="baseFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COL.base} stopOpacity="0.28" />
            <stop offset="100%" stopColor={COL.base} stopOpacity="0" />
          </linearGradient>
        </defs>
        {GRID.map((g,i) => { const yy=Y(g); return (
          <g key={i} opacity={axis}>
            <line x1={CX} y1={yy} x2={CR} y2={yy} stroke={COL.grid} strokeWidth="1" />
            <text x={CX-18} y={yy+6} textAnchor="end" fill={COL.faint} fontFamily={MONO} fontSize="20">{fmtAxis(g)}</text>
          </g>
        ); })}
        {xticks.map((i,k) => (
          <text key={k} x={X(i)} y={CBOT+44} textAnchor="middle" fill={COL.faint} fontFamily={MONO} fontSize="20" opacity={axis}>{START-1+i}</text>
        ))}
        <polyline points={linePoints(CONTRIB,rv)} fill="none" stroke={COL.contrib} strokeWidth="2.5" strokeDasharray="3 7" strokeLinecap="round" />
        {rv>0.05 && <polygon points={`${X(0)},${CBOT} ${linePoints(SER.base,rv)} ${headPos(SER.base,rv)[0]},${CBOT}`} fill="url(#baseFill)" opacity="0.9" />}
        <polyline points={linePoints(SER.pess,rv)} fill="none" stroke={COL.pess} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={linePoints(SER.opt,rv)}  fill="none" stroke={COL.opt}  strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={linePoints(SER.base,rv)} fill="none" stroke={COL.base} strokeWidth="5"   strokeLinecap="round" strokeLinejoin="round" />
        {rv>0.05 && <circle cx={hx} cy={hy} r="9" fill={COL.base} stroke={COL.bg} strokeWidth="3" />}
        {rv>24 && <text x={X(N)-12} y={Y(CONTRIB[N])-14} textAnchor="end" fill={COL.contrib} fontFamily={FACE} fontSize="22" fontWeight="600">累计投入 {money(CONTRIB[N])}</text>}
      </svg>
    </div>
  );
}

// ── Scene 3 · Final reveal ────────────────────────────────────────────────────
function ScenarioCard({ s, final, idx }) {
  const { localTime } = useSprite();
  const p = reveal(localTime, 0.4+idx*0.18, 0.55, Easing.easeOutBack);
  const grow = final - TOTAL_CONTRIB;
  return (
    <div style={{ width:432, opacity:clamp(p,0,1), transform:`translateY(${(1-clamp(p,0,1))*28}px)`,
      background:COL.panel, border:`1px solid ${COL.line}`, borderTop:`3px solid ${s.color}`, borderRadius:18,
      padding:'40px 40px 36px', display:'flex', flexDirection:'column', gap:6 }}>
      <div style={{ fontFamily:FACE, fontSize:24, fontWeight:600, color:s.color }}>{s.cn} · {s.en}</div>
      <div style={{ fontFamily:MONO, fontSize:18, color:COL.muted, marginBottom:18 }}>{ratePct(s.rate)} / 年 annual return</div>
      <Num to={final} start={0.4+idx*0.18} dur={1.6} style={{ fontSize:72, fontWeight:700, color:COL.text }} />
      <div style={{ height:1, background:COL.line, margin:'22px 0 18px' }} />
      <div style={{ display:'flex', justifyContent:'space-between', fontFamily:FACE, fontSize:19, color:COL.muted }}>
        <span>投入 Contributed</span><span style={{ fontFamily:MONO, color:COL.faint }}>{money(TOTAL_CONTRIB)}</span>
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', fontFamily:FACE, fontSize:19, color:COL.muted, marginTop:8 }}>
        <span>市场收益 Growth</span><span style={{ fontFamily:MONO, color:s.color, fontWeight:600 }}>+{money(grow)}</span>
      </div>
    </div>
  );
}
function SceneReveal() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={960} y={150} align="center" color={COL.muted}>27 年后 · After 27 years · 2052</Kicker>
      <div style={{ position:'absolute', left:960, top:212, transform:'translateX(-50%)', fontFamily:FACE, fontSize:58, fontWeight:700, color:COL.text, letterSpacing:'-0.02em',
        opacity:reveal(localTime,0.2,0.5) }}>三种情景下的账户总值</div>
      <div style={{ position:'absolute', left:960, top:380, transform:'translateX(-50%)', display:'flex', gap:30 }}>
        {SCN.map((s,i) => <ScenarioCard key={s.key} s={s} final={FINAL[s.key]} idx={i} />)}
      </div>
    </div>
  );
}

// ── Scene 4 · Contributions vs growth ────────────────────────────────────────
function SceneSplit() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration);
  const barW=1500, barH=130, bx=210, by=560;
  const grow = reveal(localTime, 0.9, 1.6, Easing.easeInOutCubic);
  const total = FINAL.base;
  const wC = barW*(TOTAL_CONTRIB/total), wG = barW*(GROWTH/total)*grow;
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={210} y={170} color={COL.muted}>钱从哪来 · Where the money comes from</Kicker>
      <div style={{ position:'absolute', left:210, top:222, fontFamily:FACE, fontSize:60, fontWeight:700, color:COL.text, letterSpacing:'-0.02em', opacity:reveal(localTime,0.2,0.5), width:1500 }}>
        你投入 <span style={{ color:COL.faint }}>{money(TOTAL_CONTRIB)}</span>，市场再添 <span style={{ color:COL.opt }}>+{money(GROWTH)}</span>
      </div>
      <div style={{ position:'absolute', left:210, top:344, fontFamily:FACE, fontSize:26, color:COL.muted, opacity:reveal(localTime,0.45,0.5) }}>
        中性 7% 情景 · 复利让收益超过本金的 {(GROWTH/TOTAL_CONTRIB).toFixed(1)} 倍
      </div>
      <svg width="1920" height="1080" style={{ position:'absolute', inset:0 }}>
        <rect x={bx} y={by} width={wC} height={barH} rx="8" fill={COL.contrib} />
        <rect x={bx+wC} y={by} width={wG} height={barH} rx="8" fill={COL.opt} opacity="0.92" />
        <text x={bx} y={by-26} fill={COL.text} fontFamily={FACE} fontSize="26" fontWeight="600">本金 Contributions</text>
        <text x={bx} y={by+barH+44} fill={COL.contrib} fontFamily={MONO} fontSize="26" fontWeight="600">{money(TOTAL_CONTRIB)}</text>
        {grow>0.15 && <>
          <text x={bx+wC+18} y={by-26} fill={COL.opt} fontFamily={FACE} fontSize="26" fontWeight="600">投资收益 Market growth</text>
          <text x={bx+wC+18} y={by+barH+44} fill={COL.opt} fontFamily={MONO} fontSize="26" fontWeight="600">+{money(GROWTH)}</text>
        </>}
      </svg>
      <div style={{ position:'absolute', left:210, top:760, fontFamily:MONO, fontSize:30, color:COL.muted, opacity:reveal(localTime,2.4,0.6) }}>
        总计 Total ≈ <span style={{ color:COL.text, fontWeight:700 }}>{money(total)}</span>
      </div>
    </div>
  );
}

// ── Scene 5 · TFSA tax-free ───────────────────────────────────────────────────
function SceneTax() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={960} y={150} align="center" color={COL.opt}>TFSA 优势 · The tax-free advantage</Kicker>
      <div style={{ position:'absolute', left:960, top:226, transform:'translateX(-50%)', textAlign:'center', width:1500 }}>
        <div style={{ fontFamily:FACE, fontSize:40, color:COL.muted, opacity:reveal(localTime,0.2,0.5) }}>这 <span style={{ color:COL.opt, fontWeight:600 }}>{money(GROWTH)}</span> 投资收益的应缴税款是</div>
        <Num to={0} fmt={()=>'$0'} start={0.5} dur={0.1} style={{ display:'block', fontSize:200, fontWeight:700, color:COL.opt, marginTop:6, lineHeight:1 }} />
        <div style={{ fontFamily:FACE, fontSize:34, color:COL.text, marginTop:4, opacity:reveal(localTime,0.6,0.5) }}>在 TFSA 账户里，增长与提取 <b style={{ color:COL.opt }}>完全免税</b></div>
      </div>
      <div style={{ position:'absolute', left:960, top:760, transform:'translateX(-50%)', display:'flex', gap:24,
        opacity:reveal(localTime,1.4,0.6) }}>
        <div style={{ background:COL.panel, border:`1px solid ${COL.line}`, borderRadius:14, padding:'24px 34px', display:'flex', alignItems:'center', gap:18 }}>
          <div style={{ width:10, height:10, borderRadius:6, background:COL.opt }} />
          <span style={{ fontFamily:FACE, fontSize:26, color:COL.text }}>TFSA 账户：</span>
          <span style={{ fontFamily:MONO, fontSize:26, color:COL.opt, fontWeight:700 }}>$0 税</span>
        </div>
        <div style={{ background:COL.panel, border:`1px solid ${COL.line}`, borderRadius:14, padding:'24px 34px', display:'flex', alignItems:'center', gap:18 }}>
          <div style={{ width:10, height:10, borderRadius:6, background:COL.pess }} />
          <span style={{ fontFamily:FACE, fontSize:26, color:COL.text }}>普通账户(示意)：约</span>
          <span style={{ fontFamily:MONO, fontSize:26, color:COL.pess, fontWeight:700 }}>−{money(TAX_SAVED)} 给 CRA</span>
        </div>
      </div>
    </div>
  );
}

// ── Scene 6 · Inflation ───────────────────────────────────────────────────────
function SceneInfl() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <Kicker x={960} y={188} align="center" color={COL.muted}>实际购买力 · Real purchasing power</Kicker>
      <div style={{ position:'absolute', left:960, top:430, transform:'translate(-50%,-50%)', display:'flex', alignItems:'center', gap:70 }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontFamily:FACE, fontSize:24, color:COL.muted, letterSpacing:'0.1em' }}>名义 · 2052</div>
          <Num to={FINAL.base} start={0.3} dur={1.3} style={{ display:'block', fontSize:104, fontWeight:700, color:COL.text, marginTop:6 }} />
        </div>
        <div style={{ fontFamily:FACE, fontSize:80, color:COL.faint, opacity:reveal(localTime,0.9,0.5) }}>→</div>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontFamily:FACE, fontSize:24, color:COL.base, letterSpacing:'0.1em' }}>2026 年购买力</div>
          <Num to={REAL_BASE} start={1.1} dur={1.4} style={{ display:'block', fontSize:104, fontWeight:700, color:COL.base, marginTop:6 }} />
        </div>
      </div>
      <div style={{ position:'absolute', left:960, top:600, transform:'translateX(-50%)', textAlign:'center', fontFamily:FACE, fontSize:30, color:COL.muted, opacity:reveal(localTime,1.8,0.6) }}>
        按 <b style={{ color:COL.text }}>2.1%</b> 年通胀折算 · 27 年后的 {money(FINAL.base)} 相当于今天的约 {money(REAL_BASE)}
      </div>
    </div>
  );
}

// ── Scene 7 · Closing ─────────────────────────────────────────────────────────
function SceneClose() {
  const { localTime, duration } = useSprite();
  const f = panelFade(localTime, duration, 0.6, 0.4);
  return (
    <div style={{ position:'absolute', inset:0, opacity:f.o, transform:`translateY(${f.y}px)` }}>
      <div style={{ position:'absolute', left:960, top:360, transform:'translateX(-50%)', textAlign:'center', width:1500 }}>
        <div style={{ fontFamily:FACE, fontSize:34, color:COL.muted, opacity:reveal(localTime,0.2,0.5) }}>每周 ${WEEKLY_AMT}{INCREASE>0?' 起':''} · 坚持 27 年 · 投入 {money(TOTAL_CONTRIB)}</div>
        <div style={{ fontFamily:FACE, fontSize:30, color:COL.muted, marginTop:24, opacity:reveal(localTime,0.5,0.5) }}>中性预测 · Base case</div>
        <Num to={FINAL.base} start={0.6} dur={1.8} style={{ display:'block', fontSize:160, fontWeight:700, color:COL.text, marginTop:4, lineHeight:1 }} />
        <div style={{ fontFamily:FACE, fontSize:24, color:COL.faint, marginTop:40, opacity:reveal(localTime,1.6,0.6) }}>
          假设年化 4% / 7% / 9.5%、通胀 2.1%{INCREASE>0?`、定投每年 +${ratePct(INCREASE)}`:''} · 仅为预测模型，不构成投资建议
        </div>
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export function VeqtVideo(props) {
  const incr = (Number(props?.annualIncrease) || 0) / 100;
  buildModel(incr);
  return (
    <Stage width={1920} height={1080} duration={58} background={COL.bg} persistKey="veqt27">
      <Backdrop />
      <Sprite start={0}    end={6}>   <SceneOpen /></Sprite>
      <Sprite start={6}    end={22.5}><SceneGrowth /></Sprite>
      <Sprite start={22.5} end={31}>  <SceneReveal /></Sprite>
      <Sprite start={31}   end={39}>  <SceneSplit /></Sprite>
      <Sprite start={39}   end={47}>  <SceneTax /></Sprite>
      <Sprite start={47}   end={53.5}><SceneInfl /></Sprite>
      <Sprite start={53.5} end={58}>  <SceneClose /></Sprite>
    </Stage>
  );
}

// (appended) allow App.jsx to update rates from live data
export function setLiveRates(return5yr, returnInception) {
  const ref = Math.min(
    return5yr       != null ? return5yr / 100       : 0.07,
    returnInception != null ? returnInception / 100 : 0.07,
  );
  if (ref <= 0) return;
  SCN = [
    { key:'pess', cn:'保守',  en:'Conservative', rate:Math.round(ref * 0.75 * 1000) / 1000, color:COL.pess },
    { key:'base', cn:'中性',  en:'Base case',    rate:Math.round(ref       * 1000) / 1000, color:COL.base },
    { key:'opt',  cn:'乐观',  en:'Optimistic',   rate:Math.round(ref * 1.25 * 1000) / 1000, color:COL.opt  },
  ];
}
