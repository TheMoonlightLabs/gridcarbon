#!/usr/bin/env node
import { evaluateGridCarbon, calculateRenewablePotential, GRID_EMISSION_FACTORS } from '../src/index.mjs';

function printHelp() {
  console.log(`gridcarbon - Climate & Grid Carbon Intensity Calculator

Usage:
  gridcarbon [--baseline <number>] [--radiation <W/m2>] [--wind <m/s>] [--temp <C>] [--json]

Options:
  --baseline    Grid baseline intensity in gCO2/kWh (default: 440)
  --radiation   Direct solar radiation in W/m2 (default: 0)
  --wind        Wind speed at 10m in m/s (default: 0)
  --temp        Ambient temperature in Celsius (default: 20)
  --json        Output as raw JSON
  -h, --help    Show help message`);
}

const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  printHelp();
  process.exit(0);
}

let baseline = GRID_EMISSION_FACTORS.GLOBAL_AVERAGE;
let directRadiation = 0;
let windSpeed10m = 0;
let temperatureC = 20;
let isJson = false;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--baseline') baseline = Number(args[++i]);
  else if (arg === '--radiation') directRadiation = Number(args[++i]);
  else if (arg === '--wind') windSpeed10m = Number(args[++i]);
  else if (arg === '--temp') temperatureC = Number(args[++i]);
  else if (arg === '--json') isJson = true;
}

const result = evaluateGridCarbon({
  baselineIntensity: baseline,
  directRadiation,
  windSpeed10m,
  temperatureC,
});

if (isJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`--- Grid Carbon Evaluation ---`);
  console.log(`Baseline Intensity:   ${result.baseline_gco2_kwh} gCO2/kWh`);
  console.log(`Effective Intensity:  ${result.effective_gco2_kwh} gCO2/kWh (-${result.carbonReductionPct}%)`);
  console.log(`Grid Temperature Stress: ${result.gridStress}`);
}
