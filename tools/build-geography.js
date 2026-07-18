'use strict';

/**
 * building-data 地理索引生成工具
 *
 * 基于 loads/ 与 seismic/ 目录中的城市数据，自动生成两个地理索引文件：
 *   - geography/city-index.json        全国城市行政区划代码与名称索引
 *   - geography/province-summary.json  按省汇总的抗震/风压/雪压参数
 *
 * 索引文件遵循仓库统一的 meta + data 结构。城市代码采用 GB/T 2260
 * 国标行政区划代码（6位）。索引不重复存储原始数据，仅做汇总。
 *
 * 用法：
 *   node build-geography.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'geography');

function readJson(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function today() {
  // 输出 ISO 8601 日期 YYYY-MM-DD
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---- 收集城市数据 ----------------------------------------------------------
// 从 loads/wind-pressure、loads/snow-pressure、seismic/city-seismic-params
// 汇总每个城市的元信息与各专项数据有无标记。
function collectCities() {
  const wind = readJson('loads/wind-pressure.json');
  const snow = readJson('loads/snow-pressure.json');
  const seismic = readJson('seismic/city-seismic-params.json');

  const cityMap = new Map(); // city_code → 聚合记录

  function upsert(code, city, province, patch) {
    if (!cityMap.has(code)) {
      cityMap.set(code, {
        city_code: code,
        city,
        province,
        has_wind: false,
        has_snow: false,
        has_seismic: false,
      });
    }
    Object.assign(cityMap.get(code), patch);
  }

  if (wind) {
    for (const r of wind.data) {
      upsert(r.city_code, r.city, r.province, { has_wind: true });
    }
  }
  if (snow) {
    for (const r of snow.data) {
      upsert(r.city_code, r.city, r.province, { has_snow: true });
    }
  }
  if (seismic) {
    for (const r of seismic.data) {
      upsert(r.city_code, r.city, r.province, { has_seismic: true });
    }
  }

  // 按城市代码排序
  return [...cityMap.values()].sort((a, b) => a.city_code.localeCompare(b.city_code));
}

// ---- 生成 city-index.json -------------------------------------------------
function buildCityIndex(cities) {
  return {
    meta: {
      category: 'geography.city-index',
      standard: 'GB/T 2260',
      standard_section: '—',
      table_reference: '国标行政区划代码',
      page: null,
      unit: '—',
      recurrence_period: null,
      updated: today(),
      schema_version: '1.0.0',
      source_note: '由 build-geography.js 自动生成。汇总 loads/ 与 seismic/ 中的城市，标注各专项数据的有无。城市代码为 GB/T 2260 国标行政区划代码（6位）。',
    },
    data: cities,
  };
}

// ---- 生成 province-summary.json -------------------------------------------
// 按省汇总：城市数、抗震烈度集合、风压范围、雪压范围、城市列表
function buildProvinceSummary(cities) {
  const wind = readJson('loads/wind-pressure.json');
  const snow = readJson('loads/snow-pressure.json');
  const seismic = readJson('seismic/city-seismic-params.json');

  // 按城市代码快速索引专项数据
  const windByCode = new Map();
  if (wind) for (const r of wind.data) windByCode.set(r.city_code, r);
  const snowByCode = new Map();
  if (snow) for (const r of snow.data) snowByCode.set(r.city_code, r);
  const seismicByCode = new Map();
  if (seismic) for (const r of seismic.data) seismicByCode.set(r.city_code, r);

  // 按省分组
  const provMap = new Map();
  for (const c of cities) {
    if (!provMap.has(c.province)) {
      provMap.set(c.province, {
        province: c.province,
        city_count: 0,
        intensities: new Set(),
        wind_w0_min: null,
        wind_w0_max: null,
        snow_s0_min: null,
        snow_s0_max: null,
        cities: [],
      });
    }
    const p = provMap.get(c.province);
    p.city_count++;
    p.cities.push(c.city);

    const q = seismicByCode.get(c.city_code);
    if (q && q.intensity != null) p.intensities.add(q.intensity);

    const w = windByCode.get(c.city_code);
    if (w && w.w0 != null) {
      p.wind_w0_min = p.wind_w0_min == null ? w.w0 : Math.min(p.wind_w0_min, w.w0);
      p.wind_w0_max = p.wind_w0_max == null ? w.w0 : Math.max(p.wind_w0_max, w.w0);
    }

    const s = snowByCode.get(c.city_code);
    if (s && s.s0 != null) {
      p.snow_s0_min = p.snow_s0_min == null ? s.s0 : Math.min(p.snow_s0_min, s.s0);
      p.snow_s0_max = p.snow_s0_max == null ? s.s0 : Math.max(p.snow_s0_max, s.s0);
    }
  }

  // 转为输出结构
  const data = [...provMap.values()]
    .sort((a, b) => a.province.localeCompare(b.province, 'zh-CN'))
    .map(p => {
      const intensities = [...p.intensities].sort((a, b) => a - b);
      return {
        province: p.province,
        city_count: p.city_count,
        intensity_range: intensities.length
          ? intensities.length === 1 ? `${intensities[0]}度` : `${intensities[0]}~${intensities[intensities.length - 1]}度`
          : '—',
        wind_w0_range: p.wind_w0_min == null ? '—'
          : p.wind_w0_min === p.wind_w0_max ? `${p.wind_w0_min}`
          : `${p.wind_w0_min}~${p.wind_w0_max}`,
        snow_s0_range: p.snow_s0_min == null ? '—'
          : p.snow_s0_min === p.snow_s0_max ? `${p.snow_s0_min}`
          : `${p.snow_s0_min}~${p.snow_s0_max}`,
        cities: p.cities,
      };
    });

  return {
    meta: {
      category: 'geography.province-summary',
      standard: '综合（GB 50009 + GB 50011 + GB 18306）',
      standard_section: '—',
      table_reference: '—',
      page: null,
      unit: '综合（kN/m² / 度）',
      recurrence_period: '50年',
      updated: today(),
      schema_version: '1.0.0',
      source_note: '由 build-geography.js 自动生成。按省汇总城市数、抗震设防烈度范围、基本风压 w0 范围与基本雪压 s0 范围。原始数据仍存放在 loads/ 与 seismic/ 目录，本文件仅做汇总索引。',
    },
    data,
  };
}

// ---- 写出 ------------------------------------------------------------------
function writeJson(relPath, obj) {
  const abs = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

// ---- 入口 ------------------------------------------------------------------
function main() {
  const cities = collectCities();
  if (cities.length === 0) {
    process.stdout.write('未找到任何城市数据，请确认 loads/ 与 seismic/ 目录存在数据文件。\n');
    process.exit(1);
  }

  process.stdout.write(`收集到 ${cities.length} 个城市\n`);

  const cityIndex = buildCityIndex(cities);
  const provinceSummary = buildProvinceSummary(cities);

  writeJson('geography/city-index.json', cityIndex);
  process.stdout.write(`  OK  geography/city-index.json (${cityIndex.data.length} 条)\n`);

  writeJson('geography/province-summary.json', provinceSummary);
  process.stdout.write(`  OK  geography/province-summary.json (${provinceSummary.data.length} 个省/直辖市)\n`);

  process.stdout.write('\n地理索引生成完成\n');
}

main();
