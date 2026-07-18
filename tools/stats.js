'use strict';

/**
 * building-data 数据统计工具
 *
 * 扫描全部数据文件，输出数据概览：各文件条目数、status 分布、
 * 各领域汇总、整体覆盖度。便于快速掌握仓库数据现状。
 *
 * 用法：
 *   node stats.js              输出完整统计
 *   node stats.js --status     仅输出 status 分布详情
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// 数据目录清单（与 validate.js MAPPING 保持一致）
const DIRS = [
  { dir: 'concrete', label: '混凝土' },
  { dir: 'steel', label: '钢材' },
  { dir: 'loads', label: '荷载' },
  { dir: 'seismic', label: '抗震' },
  { dir: 'sections', label: '型钢截面' },
  { dir: 'aisc-sections', label: 'AISC 截面' },
];

// status 中文标签
const STATUS_LABEL = {
  draft: '草稿',
  reviewed: '已复核',
  verified: '已验证',
  none: '未标注',
};

function readJson(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function readDirFiles(dirName) {
  const abs = path.join(ROOT, dirName);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs)
    .filter(f => f.endsWith('.json'))
    .map(f => ({ name: f, rel: `${dirName}/${f}`, data: readJson(`${dirName}/${f}`) }));
}

// 统计一个文件内 status 分布
// 注：截面类数据（sections / aisc-sections）按整体来源录入，条目级无 status，
// 归入 none，表示"未逐条标注"而非异常。
function countStatus(rows) {
  const cnt = { draft: 0, reviewed: 0, verified: 0, none: 0 };
  for (const r of rows) {
    if (r.status === 'draft') cnt.draft++;
    else if (r.status === 'reviewed') cnt.reviewed++;
    else if (r.status === 'verified') cnt.verified++;
    else cnt.none++;
  }
  return cnt;
}

function pad(str, len, alignRight = false) {
  const s = String(str);
  const diff = Math.max(0, len - s.length);
  return alignRight ? ' '.repeat(diff) + s : s + ' '.repeat(diff);
}

// ---- 完整统计 --------------------------------------------------------------
function fullStats() {
  process.stdout.write('\nbuilding-data 数据统计\n');
  process.stdout.write('====================\n\n');

  let grandFiles = 0;
  let grandRows = 0;
  const grandStatus = { draft: 0, reviewed: 0, verified: 0, none: 0 };

  // 表头
  const cols = [
    { key: 'file', label: '文件', w: 42 },
    { key: 'rows', label: '条目', w: 8, right: true },
    { key: 'draft', label: '草稿', w: 8, right: true },
    { key: 'reviewed', label: '已复核', w: 8, right: true },
    { key: 'verified', label: '已验证', w: 8, right: true },
    { key: 'std', label: '规范', w: 22 },
  ];
  const header = cols.map(c => pad(c.label, c.w, c.right)).join(' ');
  process.stdout.write(header + '\n');
  process.stdout.write('-'.repeat(header.length) + '\n');

  for (const { dir, label } of DIRS) {
    const files = readDirFiles(dir);
    if (files.length === 0) continue;
    process.stdout.write(`【${label}】\n`);
    let dirRows = 0;
    for (const f of files) {
      const rows = f.data.data;
      const sc = countStatus(rows);
      const line = [
        pad(f.rel, 42),
        pad(rows.length, 8, true),
        pad(sc.draft, 8, true),
        pad(sc.reviewed, 8, true),
        pad(sc.verified, 8, true),
        pad(f.data.meta.standard, 22),
      ].join(' ');
      process.stdout.write(line + '\n');
      dirRows += rows.length;
      grandFiles++;
      grandRows += rows.length;
      grandStatus.draft += sc.draft;
      grandStatus.reviewed += sc.reviewed;
      grandStatus.verified += sc.verified;
      grandStatus.none += sc.none;
    }
    process.stdout.write(pad(`小计: ${dirRows} 条`, 50) + '\n\n');
  }

  // 总计
  process.stdout.write('====================\n');
  process.stdout.write(`总计: ${grandFiles} 个文件, ${grandRows} 条数据\n`);
  process.stdout.write('\n数据状态分布:\n');
  const total = grandRows;
  for (const [k, v] of Object.entries(grandStatus)) {
    if (k === 'none' && v === 0) continue;
    const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
    const label = STATUS_LABEL[k] || k;
    process.stdout.write(`  ${pad(label, 8)} ${pad(v, 8, true)}  (${pct}%)\n`);
  }

  // 覆盖度提示
  process.stdout.write('\n覆盖度提示:\n');
  const verifiedPct = total > 0 ? ((grandStatus.verified / total) * 100).toFixed(1) : '0.0';
  const reviewedPct = total > 0 ? ((grandStatus.reviewed / total) * 100).toFixed(1) : '0.0';
  const draftPct = total > 0 ? ((grandStatus.draft / total) * 100).toFixed(1) : '0.0';
  const nonePct = total > 0 ? ((grandStatus.none / total) * 100).toFixed(1) : '0.0';
  process.stdout.write(`  已验证(verified): ${verifiedPct}% — 可直接用于生产\n`);
  process.stdout.write(`  已复核(reviewed): ${reviewedPct}% — 建议核对规范原文\n`);
  process.stdout.write(`  草稿(draft): ${draftPct}% — 使用前必须核对规范\n`);
  if (grandStatus.none > 0) {
    process.stdout.write(`  未标注(none): ${nonePct}% — 截面库按整体来源录入，无逐条状态\n`);
  }
  process.stdout.write('\n');
}

// ---- 仅 status 分布 --------------------------------------------------------
function statusOnly() {
  process.stdout.write('\nbuilding-data 数据状态分布\n');
  process.stdout.write('==========================\n\n');

  const cols = [
    { key: 'file', label: '文件', w: 42 },
    { key: 'rows', label: '条目', w: 8, right: true },
    { key: 'verified', label: '已验证', w: 8, right: true },
    { key: 'reviewed', label: '已复核', w: 8, right: true },
    { key: 'draft', label: '草稿', w: 8, right: true },
    { key: 'verified_pct', label: '验证率', w: 10, right: true },
  ];
  const header = cols.map(c => pad(c.label, c.w, c.right)).join(' ');
  process.stdout.write(header + '\n');
  process.stdout.write('-'.repeat(header.length) + '\n');

  const grand = { draft: 0, reviewed: 0, verified: 0, none: 0, rows: 0 };
  for (const { dir } of DIRS) {
    const files = readDirFiles(dir);
    for (const f of files) {
      const rows = f.data.data;
      const sc = countStatus(rows);
      const pct = rows.length > 0 ? ((sc.verified / rows.length) * 100).toFixed(0) + '%' : '—';
      const line = [
        pad(f.rel, 42),
        pad(rows.length, 8, true),
        pad(sc.verified, 8, true),
        pad(sc.reviewed, 8, true),
        pad(sc.draft, 8, true),
        pad(pct, 10, true),
      ].join(' ');
      process.stdout.write(line + '\n');
      grand.draft += sc.draft;
      grand.reviewed += sc.reviewed;
      grand.verified += sc.verified;
      grand.none += sc.none;
      grand.rows += rows.length;
    }
  }
  process.stdout.write('-'.repeat(header.length) + '\n');
  const totalPct = grand.rows > 0 ? ((grand.verified / grand.rows) * 100).toFixed(1) + '%' : '—';
  const line = [
    pad('合计', 42),
    pad(grand.rows, 8, true),
    pad(grand.verified, 8, true),
    pad(grand.reviewed, 8, true),
    pad(grand.draft, 8, true),
    pad(totalPct, 10, true),
  ].join(' ');
  process.stdout.write(line + '\n\n');
}

// ---- 入口 ------------------------------------------------------------------
function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--status') || argv.includes('-s')) {
    statusOnly();
  } else {
    fullStats();
  }
}

main();
