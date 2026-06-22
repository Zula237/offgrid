import assert from 'node:assert/strict';
import test from 'node:test';
import { OPERATOR_SOURCES, buildMapUrl, buildNavigationUrl, exportSourceManifest, getSourceById } from '../src/operatorSources.js';

const position = { latitude: 49.739, longitude: 13.381, accuracy: 18.4 };

test('contains the three Czech network operator coverage sources', () => {
  assert.deepEqual(OPERATOR_SOURCES.map((source) => source.id), ['o2', 'tmobile', 'vodafone']);
  assert.ok(OPERATOR_SOURCES.every((source) => source.coverageUrl.startsWith('https://')));
});

test('builds official map URLs with current coordinates', () => {
  const url = new URL(buildMapUrl(getSourceById('vodafone'), position));
  assert.equal(url.hostname, 'www.vodafone.cz');
  assert.equal(url.searchParams.get('lat'), '49.739000');
  assert.equal(url.searchParams.get('lon'), '13.381000');
});

test('builds native geo URL for current position', () => {
  assert.equal(buildNavigationUrl(position), 'geo:49.739000,13.381000?q=49.739000,13.381000(Current%20position)');
});

test('exports an operator source manifest suitable for pack ingestion', () => {
  const manifest = exportSourceManifest(position, new Date('2026-06-22T00:00:00.000Z'));
  assert.equal(manifest.schema, 'offgrid.operator-sources.v1');
  assert.equal(manifest.sources.length, 3);
  assert.equal(manifest.position.latitude, 49.739);
  assert.ok(manifest.sources.find((source) => source.id === 'o2').technologies.includes('5G'));
});
