'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildSyntheticXptBuffer,
  decodeIbmFloat64,
  encodeIbmFloat64,
  lintClinicalDataset,
  parseDatasetJson,
  parseSasXptBuffer,
} = require('../src/parser');

test('encodes and decodes IBM System/360 float64 values accurately', () => {
  for (const val of [0, 13.4, 9.6, -42.125, 1000.25]) {
    const bytes = encodeIbmFloat64(val);
    const decoded = decodeIbmFloat64(new DataView(bytes.buffer), 0, 8);
    assert.ok(Math.abs(decoded - val) < 1e-6, `Expected ${val}, got ${decoded}`);
  }
  const missing = encodeIbmFloat64(null);
  assert.equal(decodeIbmFloat64(new DataView(missing.buffer), 0, 8), null);
});

test('parses synthetic SAS V5 XPT binary buffer cleanly and passes lint', () => {
  const buf = buildSyntheticXptBuffer();
  const ds = parseSasXptBuffer(buf);
  assert.equal(ds.format, 'SAS V5 XPT');
  assert.equal(ds.datasetName, 'LB');
  assert.equal(ds.recordCount, 3);
  assert.equal(ds.columns.length, 3);
  assert.equal(ds.rows[0][0], 'ALV-001-004');
  assert.equal(ds.rows[0][1], 'HGB');
  assert.ok(Math.abs(ds.rows[0][2] - 13.4) < 1e-6);

  const report = lintClinicalDataset(ds);
  assert.equal(report.overallStatus, 'PASS');
  assert.equal(report.findings.length, 0);
});

test('flags 8-byte variable names, 40-byte labels, and 200-byte strings in Dataset-JSON', () => {
  const sampleJson = JSON.stringify({
    studyOID: 'ALV-TEST-01',
    itemGroupData: {
      IG_AE: {
        name: 'AETOOLONGNAME',
        label: 'Adverse Events',
        records: 1,
        items: [
          {
            name: 'LONGVARNAME_99',
            label: 'This variable label easily exceeds forty ASCII bytes limit',
            dataType: 'string',
            length: 250,
          },
        ],
        itemData: [['X'.repeat(210)]],
      },
    },
  });

  const ds = parseDatasetJson(sampleJson);
  const report = lintClinicalDataset(ds);
  assert.equal(report.overallStatus, 'ERROR');
  const ruleIds = new Set(report.findings.map((f) => f.ruleId));
  assert.ok(ruleIds.has('XPT-DS-01'));
  assert.ok(ruleIds.has('XPT-VAR-01'));
  assert.ok(ruleIds.has('XPT-LBL-01'));
  assert.ok(ruleIds.has('XPT-STR-01'));
  assert.ok(ruleIds.has('XPT-STR-02'));
});
