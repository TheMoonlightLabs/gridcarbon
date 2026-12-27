/**
 * GridCarbon Live Public JSON API (Cloudflare Worker, Zero Dependencies)
 * Endpoints: /health, /v1/grids, /v1/calculate?country=US&kwh=1000, /v1/live?country=DE
 */
import { GRID_FACTORS_GCO2_KWH, calculateEmissions, fetchRenewablePotential } from './src/grid_data.mjs';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8'
};
const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), { status, headers: CORS });

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/health') return json({ ok: true, service: 'gridcarbon-api', version: '0.1.0', grids: Object.keys(GRID_FACTORS_GCO2_KWH).length });
    if (path === '/' || path === '/v1/grids') return json({ service: 'GridCarbon Open Climate API', grids: GRID_FACTORS_GCO2_KWH });
    if (path === '/v1/calculate') {
      try {
        return json({ ok: true, ...calculateEmissions({ countryCode: url.searchParams.get('country') || 'US', kwh: Number(url.searchParams.get('kwh') ?? 1000) }) });
      } catch (e) {
        return json({ ok: false, error: e.message }, 400);
      }
    }
    if (path === '/v1/live') {
      const code = (url.searchParams.get('country') || 'DE').toUpperCase().trim();
      const grid = GRID_FACTORS_GCO2_KWH[code];
      if (!grid || code === 'WORLD') return json({ ok: false, error: 'Specify a valid country code (e.g. DE, US, FR)' }, 400);
      const live = await fetchRenewablePotential({ lat: grid.lat, lon: grid.lon });
      return json({ ok: live.ok, countryCode: code, countryName: grid.name, gco2PerKwh: grid.gco2PerKwh, live }, live.ok ? 200 : 502);
    }
    return json({ ok: false, error: 'Not found' }, 404);
  }
};
