'use strict';

/**
 * 数据完整性测试
 *
 * 验证每个数据文件的 meta 块字段完整、data 非空、日期与版本格式正确，
 * 以及各类型数据的必填标识字段存在。
 */

const fs = require('fs');
const path = require('path');
const { test, assert } = require('./lib/harness');

const ROOT = path.resolve(__dirname, '..');

const DIRS = ['concrete', 'steel', 'loads', 'seismic', 'sections', 'aisc-sections'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function eachFile(callback) {
  for (const dir of DIRS) {
    const dirPath = path.join(ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.json'));
    for (const file of files) {
      callback(`${dir}/${file}`, readJson(path.join(dirPath, file)));
    }
  }
}

// 汇总所有文件做整体性测试，减少用例噪音但保留定位能力
test('完整性: 所有文件具备 meta 与 data 顶层字段', () => {
  const missing = [];
  eachFile((rel, doc) => {
    if (!doc.meta) missing.push(`${rel}.meta`);
    if (!doc.data) missing.push(`${rel}.data`);
  });
  assert.strictEqual(missing.length, 0, `缺少 meta/data: ${missing.join(', ')}`);
});

test('完整性: meta 必填字段齐全', () => {
  const required = ['category', 'standard', 'table_reference', 'unit', 'updated', 'schema_version'];
  const missing = [];
  eachFile((rel, doc) => {
    for (const f of required) {
      if (doc.meta[f] == null || doc.meta[f] === '') {
        missing.push(`${rel}.meta.${f}`);
      }
    }
  });
  assert.strictEqual(missing.length, 0, `meta 必填字段缺失: ${missing.join(', ')}`);
});

test('完整性: meta.updated 符合 ISO 8601 日期格式', () => {
  const bad = [];
  eachFile((rel, doc) => {
    if (!DATE_RE.test(doc.meta.updated)) bad.push(`${rel}=${doc.meta.updated}`);
  });
  assert.strictEqual(bad.length, 0, `updated 格式错误: ${bad.join(', ')}`);
});

test('完整性: meta.schema_version 符合语义化版本', () => {
  const bad = [];
  eachFile((rel, doc) => {
    if (!SEMVER_RE.test(doc.meta.schema_version)) bad.push(`${rel}=${doc.meta.schema_version}`);
  });
  assert.strictEqual(bad.length, 0, `schema_version 格式错误: ${bad.join(', ')}`);
});

test('完整性: data 数组非空', () => {
  const empty = [];
  eachFile((rel, doc) => {
    if (!Array.isArray(doc.data) || doc.data.length === 0) empty.push(rel);
  });
  assert.strictEqual(empty.length, 0, `data 为空: ${empty.join(', ')}`);
});

test('完整性: 城市类数据 city_code 为 6 位数字', () => {
  const bad = [];
  for (const dir of ['loads', 'seismic']) {
    const dirPath = path.join(ROOT, dir);
    if (!fs.existsSync(dirPath)) continue;
    for (const file of fs.readdirSync(dirPath).filter(f => f.endsWith('.json'))) {
      const doc = readJson(path.join(dirPath, file));
      doc.data.forEach((row, i) => {
        if (!/^\d{6}$/.test(row.city_code || '')) {
          bad.push(`${dir}/${file}[${i}] city_code=${row.city_code}`);
        }
      });
    }
  }
  assert.strictEqual(bad.length, 0, `city_code 格式错误: ${bad.join(', ')}`);
});

test('完整性: 抗震数据设防烈度与设计地震分组在合法范围', () => {
  const doc = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));
  const bad = [];
  doc.data.forEach((row, i) => {
    if (![6, 7, 8, 9].includes(row.intensity)) bad.push(`[${i}] intensity=${row.intensity}`);
    if (![1, 2, 3].includes(row.design_group)) bad.push(`[${i}] design_group=${row.design_group}`);
  });
  assert.strictEqual(bad.length, 0, `烈度/分组越界: ${bad.join(', ')}`);
});

test('完整性: 混凝土等级格式为 C+数字', () => {
  for (const file of ['compressive.json', 'elastic-modulus.json']) {
    const doc = readJson(path.join(ROOT, 'concrete', file));
    const bad = doc.data.filter(r => !/^C\d+$/.test(r.grade));
    assert.strictEqual(bad.length, 0, `${file} 存在非法 grade: ${bad.map(r => r.grade).join(', ')}`);
  }
});

test('完整性: 型钢截面数据含 NAME 标识', () => {
  const dirPath = path.join(ROOT, 'sections');
  const bad = [];
  for (const file of fs.readdirSync(dirPath).filter(f => f.endsWith('.json'))) {
    const doc = readJson(path.join(dirPath, file));
    doc.data.forEach((row, i) => {
      if (!row.NAME) bad.push(`sections/${file}[${i}]`);
    });
  }
  assert.strictEqual(bad.length, 0, `缺少 NAME: ${bad.join(', ')}`);
});

test('完整性: AISC 截面数据含 Shape 标识', () => {
  const dirPath = path.join(ROOT, 'aisc-sections');
  const bad = [];
  for (const file of fs.readdirSync(dirPath).filter(f => f.endsWith('.json'))) {
    const doc = readJson(path.join(dirPath, file));
    doc.data.forEach((row, i) => {
      if (!row.Shape) bad.push(`aisc-sections/${file}[${i}]`);
    });
  }
  assert.strictEqual(bad.length, 0, `缺少 Shape: ${bad.join(', ')}`);
});
