// Fetches VEQT.TO price data + recent news from Yahoo Finance and writes
// to app/public/veqt-data.json. Runs in GitHub Actions weekly.

import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TICKER = 'VEQT.TO';
const INCEPTION = new Date('2019-01-29');
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; veqt-data-bot/1.0)' };

async function fetchChart() {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${TICKER}?interval=1mo&range=10y`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Yahoo Finance chart returned HTTP ${res.status}`);
  return res.json();
}

async function fetchNews() {
  const feeds = [
    `https://finance.yahoo.com/rss/headline?s=${TICKER}`,
    `https://news.google.com/rss/search?q=VEQT+ETF+Canada&hl=en-CA&gl=CA&ceid=CA:en`,
  ];
  for (const url of feeds) {
    try {
      const res = await fetch(url, { headers: HEADERS });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);
      if (items.length === 0) continue;
      return items.map(m => {
        const block = m[1];
        const get = (tag) => { const r = block.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\/${tag}>|<${tag}[^>]*>([^<]*)<\/${tag}>`)); return r ? (r[1] ?? r[2] ?? '').trim() : ''; };
        const title = get('title');
        const link  = get('link') || block.match(/<link\s*\/>?\s*([^\s<]+)/)?.[1] || '';
        const src   = get('source') || get('dc:creator') || 'Yahoo Finance';
        const pub   = get('pubDate');
        const date  = pub ? new Date(pub).toISOString().split('T')[0] : null;
        return { title, url: link, source: src, date };
      }).filter(n => n.title && n.url);
    } catch { continue; }
  }
  return [];
}

function annualized(startP, endP, years) {
  if (!startP || !endP || years <= 0) return null;
  return Math.round((Math.pow(endP / startP, 1 / years) - 1) * 1000) / 10;
}

function priceAt(timestamps, prices, date) {
  const ts = date.getTime() / 1000;
  let best = null;
  for (let i = 0; i < timestamps.length; i++) {
    if (timestamps[i] <= ts && prices[i] != null) best = prices[i];
  }
  return best;
}

try {
  const [chartData, news] = await Promise.all([fetchChart(), fetchNews()]);

  const result = chartData.chart?.result?.[0];
  if (!result) throw new Error('Unexpected Yahoo Finance response shape');

  const timestamps = result.timestamp;
  const prices = result.indicators.adjclose[0].adjclose;
  const latest = prices[prices.length - 1] ?? result.meta.regularMarketPrice;
  const now = new Date();
  const yr = (n) => { const d = new Date(now); d.setFullYear(d.getFullYear() - n); return d; };
  const yearsFromInception = (now - INCEPTION) / (365.25 * 24 * 3600 * 1000);

  const output = {
    ticker: TICKER,
    currentPrice: Math.round(result.meta.regularMarketPrice * 100) / 100,
    currency: 'CAD',
    return1yr:       annualized(priceAt(timestamps, prices, yr(1)),     latest, 1),
    return3yr:       annualized(priceAt(timestamps, prices, yr(3)),     latest, 3),
    return5yr:       annualized(priceAt(timestamps, prices, yr(5)),     latest, 5),
    returnInception: annualized(priceAt(timestamps, prices, INCEPTION), latest, yearsFromInception),
    inceptionDate: '2019-01-29',
    news,
    updatedAt: now.toISOString().split('T')[0],
  };

  const outPath = join(__dirname, '../app/public/veqt-data.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');
  console.log('✓ veqt-data.json updated:', output);
  console.log(`  ${news.length} news item(s) fetched`);
} catch (err) {
  console.error('✗ Failed to update VEQT data:', err.message);
  process.exit(1);
}
