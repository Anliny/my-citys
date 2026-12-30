import type { FirstCityConfig } from 'city-core';
import input from './raw-config.js';
import { validateConfig } from './validate.js';

function freezeTree(value: unknown): void {
  if (value === null || typeof value !== 'object') return;
  for (const child of Object.values(value)) freezeTree(child);
  Object.freeze(value);
}

const result = validateConfig(input);
if (!result.ok) throw new Error(JSON.stringify(result.errors));
freezeTree(result.config);

export const firstCityConfig: FirstCityConfig = result.config;
