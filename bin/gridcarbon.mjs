#!/usr/bin/env node
import { GRID_FACTORS_GCO2_KWH, calculateEmissions } from '../src/grid_data.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.length === 0) {
  console.log(`GridCarbon v0.1.0 — Open Grid Carbon Intensity Calculator

Usage:
  gridcarbon <COUNTRY_CODE> <KWH> [--json]
  gridcarbon --list

Example:
  gridcarbon US 1000 --json`);
  process.exit(0);
}

if (args.includes('--list')) {
  for (const [code, info] of Object.entries(GRID_FACTORS_GCO2_KWH)) {
    console.log(`${code.padEnd(6)} ${info.name.padEnd(22)} ${info.gco2PerKwh} gCO2/kWh`);
  }
  process.exit(0);
}

const [code, kwhArg] = args.filter((a) => !a.startsWith('-'));
const result = calculateEmissions({ countryCode: code, kwh: Number(kwhArg || 100) });
if (args.includes('--json')) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`${result.countryName} (${result.countryCode}): ${result.kwh} kWh = ${result.kgCo2} kg CO2 (${result.gco2PerKwh} gCO2/kWh, ${result.deltaVsWorldPct > 0 ? '+' : ''}${result.deltaVsWorldPct}% vs world avg)`);
}
