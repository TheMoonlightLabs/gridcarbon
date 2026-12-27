import test from 'node:test';
import assert from 'node:assert/strict';
import { getGridFactor, calculateEmissions, fetchRenewablePotential } from '../src/grid_data.mjs';

test('getGridFactor resolves known country codes case-insensitively', () => {
  const no = getGridFactor('no');
  assert.equal(no.name, 'Norway');
  assert.equal(no.gco2PerKwh, 29);
  assert.equal(getGridFactor('ZZ'), null);
});

test('calculateEmissions computes accurate kgCO2 and delta vs world average', () => {
  const res = calculateEmissions({ countryCode: 'FR', kwh: 1000 });
  assert.equal(res.kgCo2, 44);
  assert.equal(res.worldAvgKg, 471);
  assert.ok(res.deltaVsWorldPct < -90);
});

test('calculateEmissions throws on invalid country or negative kWh', () => {
  assert.throws(() => calculateEmissions({ countryCode: 'INVALID', kwh: 100 }));
  assert.throws(() => calculateEmissions({ countryCode: 'US', kwh: -5 }));
});

test('fetchRenewablePotential computes solar/wind renewable index from Open-Meteo payload', async () => {
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      current: { temperature_2m: 18.5, wind_speed_10m: 21.6, shortwave_radiation: 600 }
    })
  });
  const res = await fetchRenewablePotential({ lat: 52.52, lon: 13.4, fetchImpl: mockFetch });
  assert.equal(res.ok, true);
  assert.equal(res.solarScore, 75);
  assert.equal(res.windScore, 50);
  assert.equal(res.renewableIndex, 63);
});
