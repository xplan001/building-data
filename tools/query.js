'use strict';

/**
 * building-data 数据查询工具
 *
 * 提供命令行查询能力，覆盖城市荷载/抗震参数、混凝土强度、钢材强度、
 * 型钢截面（国标/欧/美/日）、AISC 截面等数据。
 *
 * 用法：
 *   node query.js city <城市名或代码>     查询城市荷载与抗震参数
 *   node query.js concrete <等级>         查询混凝土强度（如 C30）
 *   node query.js steel <牌号>            查询钢材/钢筋/焊缝/螺栓强度
 *   node query.js section <型号>          查询型钢截面（sections/）
 *   node query.js aisc <型号>             查询 AISC 截面（aisc-sections/）
 *   node query.js list                    列出所有数据文件及条目数
 *   node query.js help                    显示帮助
 *
 * 示例：
 *   node query.js city 重庆
 *   node query.js city 500100
 *   node query.js concrete C30
 *   node query.js steel HRB400
 *   node query.js section HW300X300
 *   node query.js aisc W14X90
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// ---- 通用 IO ---------------------------------------------------------------

function readJson(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function readDir(dirName) {
  const abs = path.join(ROOT, dirName);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs)
    .filter(f => f.endsWith('.json'))
    .map(f => ({ name: f, rel: `${dirName}/${f}`, data: readJson(`${dirName}/${f}`) }));
}

// 格式化键值对输出，对齐 key 列
function printKV(obj, indent = '  ') {
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined && v !== null);
  if (entries.length === 0) {
    process.stdout.write(`${indent}(无数据)\n`);
    return;
  }
  const maxKey = Math.max(...entries.map(([k]) => k.length));
  for (const [k, v] of entries) {
    const val = typeof v === 'number' ? v : v;
    process.stdout.write(`${indent}${k.padEnd(maxKey)}  ${val}\n`);
  }
}

function printSource(meta) {
  process.stdout.write(`  来源: ${meta.standard} · ${meta.table_reference}（${meta.unit}）\n`);
  if (meta.source_note) {
    process.stdout.write(`  说明: ${meta.source_note}\n`);
  }
}

function printHeader(title) {
  process.stdout.write(`\n=== ${title} ===\n`);
}

// ---- 查询：城市 ------------------------------------------------------------
// 跨 loads/wind-pressure、loads/snow-pressure、seismic/city-seismic-params
// 按城市名称或 6 位行政区划代码匹配
function queryCity(key) {
  const wind = readJson('loads/wind-pressure.json');
  const snow = readJson('loads/snow-pressure.json');
  const seismic = readJson('seismic/city-seismic-params.json');

  const match = row =>
    row.city === key || row.city_code === key || row.city_code === String(key).padStart(6, '0');

  const w = wind && wind.data.find(match);
  const s = snow && snow.data.find(match);
  const q = seismic && seismic.data.find(match);

  if (!w && !s && !q) {
    process.stdout.write(`未找到城市: ${key}\n`);
    process.stdout.write(`提示: 输入城市名称（如 重庆）或 6 位行政区划代码（如 500100）\n`);
    return false;
  }

  const cityName = (w || s || q).city;
  printHeader(`城市参数 · ${cityName}`);

  if (q) {
    process.stdout.write('\n[抗震参数]\n');
    printSource(seismic.meta);
    printKV({
      city_code: q.city_code,
      province: q.province,
      intensity: `${q.intensity} 度`,
      design_group: `第${q.design_group}组`,
      Tg: `${q.Tg} s`,
      alpha_max: q.alpha_max,
      peak_acceleration: q.peak_acceleration,
      status: q.status,
    });
  } else {
    process.stdout.write('\n[抗震参数] 无数据\n');
  }

  if (w) {
    process.stdout.write('\n[基本风压]\n');
    printSource(wind.meta);
    printKV({
      w0: `${w.w0} kN/m²`,
      w0_10yr: w.w0_10yr != null ? `${w.w0_10yr} kN/m²` : undefined,
      w0_100yr: w.w0_100yr != null ? `${w.w0_100yr} kN/m²` : undefined,
      status: w.status,
    });
  } else {
    process.stdout.write('\n[基本风压] 无数据\n');
  }

  if (s) {
    process.stdout.write('\n[基本雪压]\n');
    printSource(snow.meta);
    printKV({
      s0: `${s.s0} kN/m²`,
      status: s.status,
    });
  } else {
    process.stdout.write('\n[基本雪压] 无数据\n');
  }

  process.stdout.write('\n');
  return true;
}

// ---- 查询：混凝土 ----------------------------------------------------------
// 合并 concrete/compressive 与 concrete/elastic-modulus，按 grade 匹配
function queryConcrete(grade) {
  const comp = readJson('concrete/compressive.json');
  const ec = readJson('concrete/elastic-modulus.json');

  const c = comp && comp.data.find(d => d.grade === grade);
  const e = ec && ec.data.find(d => d.grade === grade);

  if (!c && !e) {
    process.stdout.write(`未找到混凝土等级: ${grade}\n`);
    process.stdout.write(`提示: 等级格式如 C15、C20、... C80\n`);
    return false;
  }

  printHeader(`混凝土 · ${grade}`);
  process.stdout.write('\n[强度标准值与设计值]\n');
  printSource(comp.meta);
  printKV({
    fck: `${c.fck} MPa`,
    fc: `${c.fc} MPa`,
    ftk: `${c.ftk} MPa`,
    ft: `${c.ft} MPa`,
    status: c.status,
  });

  process.stdout.write('\n[弹性模量]\n');
  printSource(ec.meta);
  printKV({
    Ec: `${e.Ec} ×10⁴ N/mm²`,
    status: e.status,
  });
  process.stdout.write('\n');
  return true;
}

// ---- 查询：钢材 ------------------------------------------------------------
// 遍历 steel/*.json，按 designation 匹配（可能多个文件命中）
function querySteel(designation) {
  const files = readDir('steel');
  const hits = [];
  for (const f of files) {
    const matched = f.data.data.filter(d => d.designation === designation);
    if (matched.length > 0) {
      hits.push({ file: f.rel, meta: f.data.meta, rows: matched });
    }
  }

  if (hits.length === 0) {
    process.stdout.write(`未找到钢材牌号/标识: ${designation}\n`);
    process.stdout.write(`提示: 如 HRB400、Q345、4.6级、对接焊缝Q235一二、弹性模量 等\n`);
    return false;
  }

  printHeader(`钢材 · ${designation}`);
  for (const h of hits) {
    process.stdout.write(`\n[${h.file}]\n`);
    printSource(h.meta);
    for (const row of h.rows) {
      printKV(row);
      process.stdout.write('  ----\n');
    }
  }
  process.stdout.write('\n');
  return true;
}

// ---- 查询：型钢截面 --------------------------------------------------------
// 遍历 sections/*.json，按 NAME 匹配（大小写不敏感）
function querySection(name) {
  const files = readDir('sections');
  const hits = [];
  const lower = String(name).toLowerCase();
  for (const f of files) {
    const matched = f.data.data.filter(d => String(d.NAME).toLowerCase() === lower);
    if (matched.length > 0) {
      hits.push({ file: f.rel, meta: f.data.meta, rows: matched });
    }
  }

  if (hits.length === 0) {
    process.stdout.write(`未找到型钢截面: ${name}\n`);
    // 模糊建议
    const suggestions = [];
    for (const f of files) {
      for (const d of f.data.data) {
        if (String(d.NAME).toLowerCase().includes(lower)) {
          suggestions.push(`${d.NAME} (${f.rel})`);
        }
      }
    }
    if (suggestions.length > 0) {
      process.stdout.write(`\n相似型号（包含 "${name}"）：\n`);
      const uniq = [...new Set(suggestions)].slice(0, 15);
      for (const s of uniq) process.stdout.write(`  - ${s}\n`);
    }
    return false;
  }

  printHeader(`型钢截面 · ${name}`);
  for (const h of hits) {
    process.stdout.write(`\n[${h.file}]\n`);
    printSource(h.meta);
    for (const row of h.rows) {
      printKV(row);
    }
  }
  process.stdout.write('\n');
  return true;
}

// ---- 查询：AISC 截面 -------------------------------------------------------
// 遍历 aisc-sections/*.json，按 Shape 匹配（大小写不敏感）
function queryAisc(name) {
  const files = readDir('aisc-sections');
  const hits = [];
  const lower = String(name).toLowerCase();
  for (const f of files) {
    const matched = f.data.data.filter(d => String(d.Shape).toLowerCase() === lower);
    if (matched.length > 0) {
      hits.push({ file: f.rel, meta: f.data.meta, rows: matched });
    }
  }

  if (hits.length === 0) {
    process.stdout.write(`未找到 AISC 截面: ${name}\n`);
    const suggestions = [];
    for (const f of files) {
      for (const d of f.data.data) {
        if (String(d.Shape).toLowerCase().includes(lower)) {
          suggestions.push(`${d.Shape} (${f.rel})`);
        }
      }
    }
    if (suggestions.length > 0) {
      process.stdout.write(`\n相似型号（包含 "${name}"）：\n`);
      const uniq = [...new Set(suggestions)].slice(0, 15);
      for (const s of uniq) process.stdout.write(`  - ${s}\n`);
    }
    return false;
  }

  printHeader(`AISC 截面 · ${name}`);
  for (const h of hits) {
    process.stdout.write(`\n[${h.file}]\n`);
    printSource(h.meta);
    for (const row of h.rows) {
      printKV(row);
    }
  }
  process.stdout.write('\n');
  return true;
}

// ---- 列出全部数据文件 ------------------------------------------------------
function listFiles() {
  const DIRS = ['concrete', 'steel', 'loads', 'seismic', 'sections', 'aisc-sections'];
  printHeader('数据文件清单');
  let totalFiles = 0;
  let totalRows = 0;
  for (const dir of DIRS) {
    const files = readDir(dir);
    if (files.length === 0) continue;
    process.stdout.write(`\n[${dir}]\n`);
    for (const f of files) {
      const n = f.data.data.length;
      process.stdout.write(`  ${f.rel.padEnd(40)} ${String(n).padStart(6)} 条\n`);
      totalFiles++;
      totalRows += n;
    }
  }
  process.stdout.write(`\n合计: ${totalFiles} 个文件, ${totalRows} 条数据\n\n`);
}

// ---- 帮助 ------------------------------------------------------------------
function printHelp() {
  process.stdout.write(`
building-data 查询工具

用法:
  node query.js city <城市名或代码>     查询城市荷载与抗震参数
  node query.js concrete <等级>         查询混凝土强度（如 C30）
  node query.js steel <牌号>            查询钢材/钢筋/焊缝/螺栓强度
  node query.js section <型号>          查询型钢截面（sections/）
  node query.js aisc <型号>             查询 AISC 截面（aisc-sections/）
  node query.js list                    列出所有数据文件及条目数
  node query.js help                    显示本帮助

示例:
  node query.js city 重庆
  node query.js city 500100
  node query.js concrete C30
  node query.js steel HRB400
  node query.js section HW300X300
  node query.js aisc W14X90
`);
}

// ---- 入口 ------------------------------------------------------------------
function main() {
  const [cmd, ...rest] = process.argv.slice(2);

  switch (cmd) {
    case 'city':
      if (!rest[0]) { process.stdout.write('用法: node query.js city <城市名或代码>\n'); process.exit(1); }
      queryCity(rest[0]);
      break;
    case 'concrete':
      if (!rest[0]) { process.stdout.write('用法: node query.js concrete <等级>\n'); process.exit(1); }
      queryConcrete(rest[0]);
      break;
    case 'steel':
      if (!rest[0]) { process.stdout.write('用法: node query.js steel <牌号>\n'); process.exit(1); }
      querySteel(rest[0]);
      break;
    case 'section':
      if (!rest[0]) { process.stdout.write('用法: node query.js section <型号>\n'); process.exit(1); }
      querySection(rest[0]);
      break;
    case 'aisc':
      if (!rest[0]) { process.stdout.write('用法: node query.js aisc <型号>\n'); process.exit(1); }
      queryAisc(rest[0]);
      break;
    case 'list':
      listFiles();
      break;
    case 'help':
    case '--help':
    case '-h':
      printHelp();
      break;
    default:
      printHelp();
      process.exit(cmd ? 1 : 0);
  }
}

main();
