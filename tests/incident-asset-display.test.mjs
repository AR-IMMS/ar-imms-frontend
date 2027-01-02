import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractAssetUuid,
  replaceAssetRefsInText,
  resolveAssetDisplayName,
} from '../src/features/web-dashboard/incidents/lib/incident-asset-display.ts';

const SAMPLE_UUID = '3766e707-1235-42f1-ac15-0903ab9654b6';
const UNKNOWN_UUID = '99999999-1235-42f1-ac15-0903ab9654b6';

const NAME_MAP = {
  [SAMPLE_UUID]: {
    id: SAMPLE_UUID,
    name: 'LENOVO CHENIEE 01',
    rackId: 'rack-a1',
    hostname: 'cheniee-01',
  },
  [`asset:${SAMPLE_UUID}`]: {
    id: SAMPLE_UUID,
    name: 'LENOVO CHENIEE 01',
    rackId: 'rack-a1',
    hostname: 'cheniee-01',
  },
};

test('extractAssetUuid extracts UUID from asset:<uuid> and bare UUID', () => {
  assert.equal(extractAssetUuid(`asset:${SAMPLE_UUID}`), SAMPLE_UUID);
  assert.equal(extractAssetUuid(SAMPLE_UUID), SAMPLE_UUID);
  assert.equal(extractAssetUuid('MSI'), null);
  assert.equal(extractAssetUuid(null), null);
});

test('resolveAssetDisplayName maps known UUID, shortens unknown UUID, keeps plain names', () => {
  const known = resolveAssetDisplayName(`asset:${SAMPLE_UUID}`, NAME_MAP);
  assert.equal(known.label, 'LENOVO CHENIEE 01');
  assert.equal(known.isResolved, true);
  assert.equal(known.rawRef, `asset:${SAMPLE_UUID}`);

  const unknown = resolveAssetDisplayName(`asset:${UNKNOWN_UUID}`, NAME_MAP);
  assert.equal(unknown.label, 'Asset 99999999…');
  assert.equal(unknown.isResolved, false);
  assert.equal(unknown.rawRef, `asset:${UNKNOWN_UUID}`);

  const plain = resolveAssetDisplayName('msi.tailfd1840.ts.net', NAME_MAP);
  assert.equal(plain.label, 'msi.tailfd1840.ts.net');

  const empty = resolveAssetDisplayName(null, NAME_MAP);
  assert.equal(empty.label, 'Unassigned');
});

test('replaceAssetRefsInText substitutes asset:<uuid> tokens inline', () => {
  assert.equal(
    replaceAssetRefsInText(
      `Host CPU Utilization High on asset:${SAMPLE_UUID}`,
      NAME_MAP
    ),
    'Host CPU Utilization High on LENOVO CHENIEE 01'
  );
  assert.equal(
    replaceAssetRefsInText(`Alert on asset:${UNKNOWN_UUID}`, NAME_MAP),
    'Alert on Asset 99999999…'
  );
});
