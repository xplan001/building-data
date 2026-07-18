'use strict';

/**
 * 跨文件一致性测试
 *
 * 验证同一领域不同文件间的数据集合一致：
 * - 混凝土 compressive 与 elastic-modulus 的等级集合一致
 * - 荷载 wind/snow 与抗震 city-seismic-params 的城市代码集合一致
 * - 地理索引 city-index 与原始数据城市集合一致（索引存在时）
 */

const fs = require('fs');
const path = require('path');
const { test, assert } = require('./lib/harness');

const ROOT = path.resolve(__dirname, '..');

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function exists(p) {
  return fs.existsSync(p);
}

// 混凝土：两个文件的强度等级集合应一致
test('一致性: 混凝土 compressive 与 elastic-modulus 等级集合一致', () => {
  const comp = readJson(path.join(ROOT, 'concrete/compressive.json'));
  const ec = readJson(path.join(ROOT, 'concrete/elastic-modulus.json'));
  const g1 = new Set(comp.data.map(r => r.grade));
  const g2 = new Set(ec.data.map(r => r.grade));
  const missing1 = [...g2].filter(g => !g1.has(g));
  const missing2 = [...g1].filter(g => !g2.has(g));
  assert.strictEqual(missing1.length, 0, `elastic-modulus 多出: ${missing1.join(', ')}`);
  assert.strictEqual(missing2.length, 0, `compressive 多出: ${missing2.join(', ')}`);
});

// 城市：风压、雪压、抗震参数的城市代码集合应一致
test('一致性: 风压/雪压/抗震城市代码集合一致', () => {
  const wind = readJson(path.join(ROOT, 'loads/wind-pressure.json'));
  const snow = readJson(path.join(ROOT, 'loads/snow-pressure.json'));
  const seismic = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));
  const s1 = new Set(wind.data.map(r => r.city_code));
  const s2 = new Set(snow.data.map(r => r.city_code));
  const s3 = new Set(seismic.data.map(r => r.city_code));

  const diff12 = [...s1].filter(c => !s2.has(c)).concat([...s2].filter(c => !s1.has(c)));
  assert.strictEqual(diff12.length, 0, `风压/雪压城市不一致: ${diff12.join(', ')}`);

  const diff13 = [...s1].filter(c => !s3.has(c)).concat([...s3].filter(c => !s1.has(c)));
  assert.strictEqual(diff13.length, 0, `风压/抗震城市不一致: ${diff13.join(', ')}`);
});

// 城市：同城市代码在不同文件中城市名一致
test('一致性: 相同城市代码的城市名称一致', () => {
  const wind = readJson(path.join(ROOT, 'loads/wind-pressure.json'));
  const snow = readJson(path.join(ROOT, 'loads/snow-pressure.json'));
  const seismic = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));

  const nameByCode = new Map();
  for (const r of [...wind.data, ...snow.data, ...seismic.data]) {
    if (nameByCode.has(r.city_code)) {
      if (nameByCode.get(r.city_code) !== r.city) {
        assert.fail(`city_code=${r.city_code} 名称不一致: ${nameByCode.get(r.city_code)} vs ${r.city}`);
      }
    } else {
      nameByCode.set(r.city_code, r.city);
    }
  }
});

// 地理索引：若 city-index.json 已生成，城市集合应与原始数据一致
test('一致性: 地理索引 city-index 与原始数据城市集合一致', () => {
  const idxPath = path.join(ROOT, 'geography/city-index.json');
  if (!exists(idxPath)) {
    // 索引未生成时跳过（不视为失败）
    return;
  }
  const idx = readJson(idxPath);
  const wind = readJson(path.join(ROOT, 'loads/wind-pressure.json'));
  const seismic = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));

  const orig = new Set([...wind.data, ...seismic.data].map(r => r.city_code));
  const indexed = new Set(idx.data.map(r => r.city_code));

  const missing = [...orig].filter(c => !indexed.has(c));
  const extra = [...indexed].filter(c => !orig.has(c));
  assert.strictEqual(missing.length, 0, `索引缺少城市: ${missing.join(', ')}`);
  assert.strictEqual(extra.length, 0, `索引多余城市: ${extra.join(', ')}`);
});

// 地理索引：province-summary 的省份数与 city-index 的省份数一致
test('一致性: 地理索引省份数与城市索引省份集合一致', () => {
  const idxPath = path.join(ROOT, 'geography/city-index.json');
  const provPath = path.join(ROOT, 'geography/province-summary.json');
  if (!exists(idxPath) || !exists(provPath)) return;

  const idx = readJson(idxPath);
  const prov = readJson(provPath);
  const p1 = new Set(idx.data.map(r => r.province));
  const p2 = new Set(prov.data.map(r => r.province));
  const diff = [...p1].filter(p => !p2.has(p)).concat([...p2].filter(p => !p1.has(p)));
  assert.strictEqual(diff.length, 0, `省份集合不一致: ${diff.join(', ')}`);
});
