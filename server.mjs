import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveGame } from '../../lib/server.mjs';
import { buildDef } from './build-def.mjs';

export const server = serveGame({
  definition: buildDef(),
  dir: dirname(fileURLToPath(import.meta.url)),
  startBalance: 10_000,
  bets: [20, 40, 60, 100, 200, 500, 1000, 2000, 5000, 10000]
});