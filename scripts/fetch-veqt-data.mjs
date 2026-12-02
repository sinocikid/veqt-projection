// Fetches VEQT.TO historical data from Yahoo Finance and writes
// annualized return stats to app/public/veqt-data.json.
// Runs in GitHub Actions weekly; uses only Node.js built-ins.

import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const TICKER = 'VEQT.TO';
const INCEPTION = new Date('2019-01-29'); // VEQT launched on TSX

async function fetchChart() {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${TICKER}?interval=1mo&range=10y`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; veqt-data-bot/1.0)' },
  });
  if (!res.ok) throw new Error(`Yahoo Finance returned HTTP ${res.status}`);
  return res.json();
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
  const data = await fetchChart();
  const result = data.chart?.result?.[0];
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
    return1yr:        annualized(priceAt(timestamps, prices, yr(1)),       latest, 1),
    return3yr:        annualized(priceAt(timestamps, prices, yr(3)),       latest, 3),
    return5yr:        annualized(priceAt(timestamps, prices, yr(5)),       latest, 5),
    returnInception:  annualized(priceAt(timestamps, prices, INCEPTION),   latest, yearsFromInception),
    inceptionDate: '2019-01-29',
    updatedAt: now.toISOString().split('T')[0],
  };

  const outPath = join(__dirname, '../app/public/veqt-data.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');
  console.log('✓ veqt-data.json updated:', output);
} catch (err) {
  console.error('✗ Failed to update VEQT data:', err.message);
  process.exit(1);
}
