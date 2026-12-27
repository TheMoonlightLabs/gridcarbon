/**
 * GridCarbon — Open Grid Carbon Intensity (OWID / Ember 2024 reference factors)
 * + Live Open-Meteo Solar/Wind Renewable Potential Calculator
 */

export const GRID_FACTORS_GCO2_KWH = {
  NO: { name: 'Norway', gco2PerKwh: 29, lat: 59.91, lon: 10.75, region: 'Europe' },
  SE: { name: 'Sweden', gco2PerKwh: 36, lat: 59.33, lon: 18.07, region: 'Europe' },
  FR: { name: 'France', gco2PerKwh: 44, lat: 48.86, lon: 2.35, region: 'Europe' },
  CH: { name: 'Switzerland', gco2PerKwh: 48, lat: 46.95, lon: 7.45, region: 'Europe' },
  BR: { name: 'Brazil', gco2PerKwh: 98, lat: -15.79, lon: -47.88, region: 'Americas' },
  CA: { name: 'Canada', gco2PerKwh: 125, lat: 45.42, lon: -75.70, region: 'Americas' },
  ES: { name: 'Spain', gco2PerKwh: 158, lat: 40.42, lon: -3.70, region: 'Europe' },
  GB: { name: 'United Kingdom', gco2PerKwh: 182, lat: 51.51, lon: -0.13, region: 'Europe' },
  DE: { name: 'Germany', gco2PerKwh: 329, lat: 52.52, lon: 13.40, region: 'Europe' },
  US: { name: 'United States', gco2PerKwh: 369, lat: 38.90, lon: -77.04, region: 'Americas' },
  JP: { name: 'Japan', gco2PerKwh: 457, lat: 35.68, lon: 139.65, region: 'Asia-Pacific' },
  WORLD: { name: 'World Average (2024)', gco2PerKwh: 471, lat: 0, lon: 0, region: 'Global' },
  CN: { name: 'China', gco2PerKwh: 560, lat: 39.90, lon: 116.41, region: 'Asia-Pacific' },
  AU: { name: 'Australia', gco2PerKwh: 534, lat: -35.28, lon: 149.13, region: 'Asia-Pacific' },
  IN: { name: 'India', gco2PerKwh: 697, lat: 28.61, lon: 77.21, region: 'Asia-Pacific' },
  ZA: { name: 'South Africa', gco2PerKwh: 709, lat: -25.75, lon: 28.23, region: 'Africa' }
};

export function getGridFactor(code) {
  const key = String(code || '').toUpperCase().trim();
  return GRID_FACTORS_GCO2_KWH[key] ? { code: key, ...GRID_FACTORS_GCO2_KWH[key] } : null;
}

export function calculateEmissions({ countryCode, kwh }) {
  const grid = getGridFactor(countryCode);
  if (!grid) throw new Error(`Unknown country code: ${countryCode}`);
  const energyKwh = Number(kwh);
  if (!Number.isFinite(energyKwh) || energyKwh < 0) {
    throw new Error(`Invalid kWh value: ${kwh}`);
  }
  const gramsCo2 = energyKwh * grid.gco2PerKwh;
  const kgCo2 = Number((gramsCo2 / 1000).toFixed(4));
  const worldAvgKg = Number(((energyKwh * GRID_FACTORS_GCO2_KWH.WORLD.gco2PerKwh) / 1000).toFixed(4));
  const deltaVsWorldPct = Number(
    (((grid.gco2PerKwh - GRID_FACTORS_GCO2_KWH.WORLD.gco2PerKwh) / GRID_FACTORS_GCO2_KWH.WORLD.gco2PerKwh) * 100).toFixed(1)
  );
  return {
    countryCode: grid.code,
    countryName: grid.name,
    kwh: energyKwh,
    gco2PerKwh: grid.gco2PerKwh,
    kgCo2,
    worldAvgKg,
    deltaVsWorldPct
  };
}

export async function fetchRenewablePotential({ lat, lon, fetchImpl = fetch, timeoutMs = 8000 }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,wind_speed_10m,shortwave_radiation&timezone=UTC`;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    const cur = data.current || {};
    const solarWm2 = Number(cur.shortwave_radiation || 0);
    const windMs = Number(cur.wind_speed_10m || 0) / 3.6;
    const solarScore = Math.min(100, Math.round((solarWm2 / 800) * 100));
    const windScore = Math.min(100, Math.round((windMs / 12) * 100));
    const renewableIndex = Math.round(solarScore * 0.5 + windScore * 0.5);
    return {
      ok: true,
      temperatureC: cur.temperature_2m ?? null,
      solarWm2,
      windSpeedKmh: cur.wind_speed_10m ?? null,
      solarScore,
      windScore,
      renewableIndex
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'network_error' };
  }
}
