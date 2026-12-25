// Offline inventory only. No HTTP requests or publication decisions.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const origins = ['https://c4sino.ca', 'https://www.c4sino.ca'];
const assetNames = ['apple-touch-icon.png', 'favicon-32.png', 'favicon-64.png', 'favicon.ico', 'logo-mark.png'];
const root = new URL('../', import.meta.url);

function routeHashes() {
  const file = new URL('dist/c4sino-restored-overlay.sha256sums.txt', root);
  const routes = new Map();
  for (const line of readFileSync(file, 'utf8').trimEnd().split(/\r?\n/)) {
    const match = /^([0-9a-f]{64})  ([a-z0-9-]+(?:\/[a-z0-9-]+)?\.(?:html|css))$/.exec(line);
    if (!match || routes.has('/' + match[2])) throw Error('invalid manifest');
    routes.set('/' + match[2], match[1]);
  }
  if (routes.size !== 18) throw Error('manifest route count');
  for (const alias of ['/', '/fr/', '/es/', '/en/']) {
    const digest = routes.get(alias + 'index.html');
    if (!digest) throw Error('missing alias target');
    routes.set(alias, digest);
  }
  return routes;
}

function assetHashes() {
  return new Map(assetNames.map(name => {
    const file = new URL('assets/' + name, root);
    return ['/assets/' + name, createHash('sha256').update(readFileSync(file)).digest('hex')];
  }));
}

function verify(rows, hashes) {
  const expected = new Map(origins.flatMap(origin =>
    Array.from(hashes, ([path, hash]) => [origin + path, hash])));
  if (!Array.isArray(rows) || rows.length !== expected.size) throw Error('count');
  for (const row of rows) {
    const digest = expected.get(row?.url);
    if (!digest || row.status !== 200 || row.expectedSha256 !== digest || row.actualSha256 !== digest) {
      throw Error('identity or digest');
    }
    expected.delete(row.url);
  }
  if (expected.size) throw Error('missing');
}

try {
  const receipt = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  verify(receipt.routes, routeHashes());
  verify(receipt.assets, assetHashes());
  for (const id of ['D1', 'D2', 'D3', 'D4', 'D5']) {
    const ref = receipt.decisions?.[id];
    if (typeof ref !== 'string' || !ref.trim()) throw Error('missing decision reference');
  }
  console.log('PASS inventory 44 routes / 10 assets. Decision references present. Live status and approvals remain unverified.');
} catch {
  console.error('HOLD: invalid or incomplete offline evidence');
  process.exitCode = 1;
}
