/**
 * GridCarbon calculation engine & Open-Meteo telemetry parser.
 */

/**
 * Standard baseline grid carbon intensities (gCO2eq/kWh) by region/grid type.
 */
export const GRID_EMISSION_FACTORS = {
  US_AVERAGE: 380,
  US_CALIFORNIA: 210,
  US_TEXAS: 395,
  US_MIDWEST: 550,
  EU_AVERAGE: 250,
  EU_NORDIC: 45,
  GLOBAL_AVERAGE: 440,
};

/**
 * Compute renewable generation offset potential based on solar radiation (W/m^2) and wind speed (m/s).
 *
 * @param {{ directRadiation?: number, windSpeed10m?: number, cloudCoverPct?: number }} weather
 * @returns {{ solarCapacityFactor: number, windCapacityFactor: number, estimatedOffsetPct: number }}
 */
export function calculateRenewablePotential(weather = {}) {
  const { directRadiation = 0, windSpeed10m = 0, cloudCoverPct = 0 } = weather;

  // Normalized solar capacity factor (peak reference 1000 W/m^2)
  const effectiveRadiation = Math.max(0, directRadiation * (1 - Math.max(0, Math.min(100, cloudCoverPct)) / 100));
  const solarFactor = Math.min(1.0, Number((effectiveRadiation / 1000).toFixed(4)));

  // Wind capacity factor (cut-in ~3 m/s, rated ~12 m/s, cut-out ~25 m/s)
  let windFactor = 0;
  if (windSpeed10m >= 3 && windSpeed10m <= 25) {
    if (windSpeed10m >= 12) {
      windFactor = 1.0;
    } else {
      windFactor = Number(((windSpeed10m - 3) / (12 - 3)).toFixed(4));
    }
  }

  // Combined offset percentage contribution (equal weight baseline)
  const offsetPct = Number((((solarFactor + windFactor) / 2) * 100).toFixed(2));

  return {
    solarCapacityFactor: solarFactor,
    windCapacityFactor: windFactor,
    estimatedOffsetPct: offsetPct,
  };
}

/**
 * Calculate marginal & estimated effective carbon intensity given baseline grid and renewable weather conditions.
 *
 * @param {{ baselineIntensity?: number, directRadiation?: number, windSpeed10m?: number, temperatureC?: number }} params
 * @returns {{ baseline_gco2_kwh: number, effective_gco2_kwh: number, carbonReductionPct: number, gridStress: 'LOW'|'MODERATE'|'HIGH'|'CRITICAL' }}
 */
export function evaluateGridCarbon(params = {}) {
  const baseline = params.baselineIntensity ?? GRID_EMISSION_FACTORS.GLOBAL_AVERAGE;
  const renewables = calculateRenewablePotential({
    directRadiation: params.directRadiation,
    windSpeed10m: params.windSpeed10m,
  });

  // Effective intensity displaced by renewable share (capped at 85% displacement for grid reliability)
  const displacementRate = Math.min(0.85, renewables.estimatedOffsetPct / 100);
  const effective = Number((baseline * (1 - displacementRate)).toFixed(2));
  const reductionPct = Number((displacementRate * 100).toFixed(2));

  // Temperature-driven cooling/heating demand grid stress
  const temp = params.temperatureC ?? 20;
  let stress = 'LOW';
  if (temp >= 38 || temp <= -10) {
    stress = 'CRITICAL';
  } else if (temp >= 33 || temp <= 0) {
    stress = 'HIGH';
  } else if (temp >= 28 || temp <= 10) {
    stress = 'MODERATE';
  }

  return {
    baseline_gco2_kwh: baseline,
    effective_gco2_kwh: effective,
    carbonReductionPct: reductionPct,
    gridStress: stress,
  };
}
