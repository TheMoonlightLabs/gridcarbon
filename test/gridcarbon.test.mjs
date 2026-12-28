import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRenewablePotential, evaluateGridCarbon, GRID_EMISSION_FACTORS } from '../src/index.mjs';

test('calculateRenewablePotential returns 0 factors under calm night conditions', () => {
  const result = calculateRenewablePotential({
    directRadiation: 0,
    windSpeed10m: 0,
    cloudCoverPct: 0,
  });
  assert.equal(result.solarCapacityFactor, 0);
  assert.equal(result.windCapacityFactor, 0);
  assert.equal(result.estimatedOffsetPct, 0);
});

test('calculateRenewablePotential scales solar and wind factors correctly', () => {
  const sunnyWindy = calculateRenewablePotential({
    directRadiation: 1000,
    windSpeed10m: 12,
    cloudCoverPct: 0,
  });
  assert.equal(sunnyWindy.solarCapacityFactor, 1.0);
  assert.equal(sunnyWindy.windCapacityFactor, 1.0);
  assert.equal(sunnyWindy.estimatedOffsetPct, 100);

  const cloudyBreeze = calculateRenewablePotential({
    directRadiation: 500,
    windSpeed10m: 7.5,
    cloudCoverPct: 50,
  });
  // Effective radiation: 500 * 0.5 = 250 -> solarFactor 0.25
  assert.equal(cloudyBreeze.solarCapacityFactor, 0.25);
  // Wind factor: (7.5 - 3) / (12 - 3) = 4.5 / 9 = 0.5
  assert.equal(cloudyBreeze.windCapacityFactor, 0.5);
  // Average: (0.25 + 0.5) / 2 = 0.375 -> 37.5%
  assert.equal(cloudyBreeze.estimatedOffsetPct, 37.5);
});

test('evaluateGridCarbon calculates displaced carbon intensity and stress levels', () => {
  const base = evaluateGridCarbon({
    baselineIntensity: GRID_EMISSION_FACTORS.US_AVERAGE,
    directRadiation: 0,
    windSpeed10m: 0,
    temperatureC: 22,
  });
  assert.equal(base.baseline_gco2_kwh, 380);
  assert.equal(base.effective_gco2_kwh, 380);
  assert.equal(base.carbonReductionPct, 0);
  assert.equal(base.gridStress, 'LOW');

  const heatwave = evaluateGridCarbon({
    baselineIntensity: GRID_EMISSION_FACTORS.US_TEXAS,
    directRadiation: 800,
    windSpeed10m: 12,
    temperatureC: 40,
  });
  assert.equal(heatwave.baseline_gco2_kwh, 395);
  assert.ok(heatwave.effective_gco2_kwh < heatwave.baseline_gco2_kwh);
  assert.equal(heatwave.gridStress, 'CRITICAL');
});
