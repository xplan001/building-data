'use strict';

/**
 * 业务规则测试
 *
 * 验证数据间的工程一致性规则，与 validate.js 中的 crossCheck 逻辑对应，
 * 但更细化：Tg↔设计地震分组、αmax↔设防烈度、设计值≤标准值等。
 */

const fs = require('fs');
const path = require('path');
const { test, assert } = require('./lib/harness');

const ROOT = path.resolve(__dirname, '..');

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// 抗震：设计地震分组 ↔ II类场地特征周期 Tg
test('业务规则: 抗震 Tg 与设计地震分组一致', () => {
  const groupToTg = { 1: 0.35, 2: 0.40, 3: 0.45 };
  const doc = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));
  const bad = [];
  doc.data.forEach((row, i) => {
    if (row.Tg != null && row.design_group != null) {
      const expected = groupToTg[row.design_group];
      if (expected != null && Math.abs(row.Tg - expected) > 1e-6) {
        bad.push(`[${i}] ${row.city} Tg=${row.Tg} 应为 ${expected}（第${row.design_group}组）`);
      }
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 抗震：αmax 与设防烈度一致（0.15g/0.30g 细分场景单独放行）
test('业务规则: 抗震 alpha_max 与设防烈度一致', () => {
  const intensityToAlphaMax = { 6: 0.04, 7: 0.08, 8: 0.16, 9: 0.32 };
  const doc = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));
  const bad = [];
  doc.data.forEach((row, i) => {
    if (row.alpha_max != null && row.intensity != null && row.peak_acceleration) {
      const expected = intensityToAlphaMax[row.intensity];
      const isSubcase = ['0.15g', '0.30g'].includes(row.peak_acceleration);
      if (expected != null && !isSubcase && Math.abs(row.alpha_max - expected) > 1e-6) {
        bad.push(`[${i}] ${row.city} alpha_max=${row.alpha_max} 应为 ${expected}（${row.intensity}度）`);
      }
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 抗震：7度0.15g → αmax=0.12，8度0.30g → αmax=0.24
test('业务规则: 抗震 0.15g/0.30g 细分加速度的 alpha_max 正确', () => {
  const doc = readJson(path.join(ROOT, 'seismic/city-seismic-params.json'));
  const bad = [];
  doc.data.forEach((row, i) => {
    if (row.peak_acceleration === '0.15g' && Math.abs(row.alpha_max - 0.12) > 1e-6) {
      bad.push(`[${i}] ${row.city} 0.15g 应 alpha_max=0.12，实际 ${row.alpha_max}`);
    }
    if (row.peak_acceleration === '0.30g' && Math.abs(row.alpha_max - 0.24) > 1e-6) {
      bad.push(`[${i}] ${row.city} 0.30g 应 alpha_max=0.24，实际 ${row.alpha_max}`);
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 混凝土：设计值 ≤ 标准值（fc ≤ fck，ft ≤ ftk）
test('业务规则: 混凝土强度设计值不大于标准值', () => {
  const doc = readJson(path.join(ROOT, 'concrete/compressive.json'));
  const bad = [];
  doc.data.forEach(row => {
    if (row.fc != null && row.fck != null && row.fc > row.fck + 1e-6) {
      bad.push(`${row.grade} fc=${row.fc} > fck=${row.fck}`);
    }
    if (row.ft != null && row.ftk != null && row.ft > row.ftk + 1e-6) {
      bad.push(`${row.grade} ft=${row.ft} > ftk=${row.ftk}`);
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 钢材：钢筋抗拉强度设计值 fy ≤ 屈服强度标准值 fyk
test('业务规则: 钢筋 fy 不大于 fyk', () => {
  const doc = readJson(path.join(ROOT, 'steel/rebar.json'));
  const bad = [];
  doc.data.forEach(row => {
    if (row.type === 'rebar' && row.fy != null && row.fyk != null && row.fy > row.fyk + 1e-6) {
      bad.push(`${row.designation} fy=${row.fy} > fyk=${row.fyk}`);
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 钢材：型钢强度设计值 f ≤ fyk
test('业务规则: 型钢 f 不大于 fyk', () => {
  const doc = readJson(path.join(ROOT, 'steel/sections.json'));
  const bad = [];
  doc.data.forEach(row => {
    if (row.f != null && row.fyk != null && row.f > row.fyk + 1e-6) {
      bad.push(`${row.designation} ${row.thickness_group} f=${row.f} > fyk=${row.fyk}`);
    }
  });
  assert.strictEqual(bad.length, 0, bad.join('; '));
});

// 荷载：风压/雪压在合理区间（0 ~ 2 kN/m²）
test('业务规则: 风压 w0 在 0~2 kN/m² 区间', () => {
  const doc = readJson(path.join(ROOT, 'loads/wind-pressure.json'));
  const bad = doc.data.filter(r => r.w0 < 0 || r.w0 > 2);
  assert.strictEqual(bad.length, 0, `风压越界: ${bad.map(r => r.city).join(', ')}`);
});

test('业务规则: 雪压 s0 在 0~2 kN/m² 区间', () => {
  const doc = readJson(path.join(ROOT, 'loads/snow-pressure.json'));
  const bad = doc.data.filter(r => r.s0 < 0 || r.s0 > 2);
  assert.strictEqual(bad.length, 0, `雪压越界: ${bad.map(r => r.city).join(', ')}`);
});
