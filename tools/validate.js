'use strict';

/**
 * building-data 数据校验工具
 *
 * 用法：
 *   node validate.js                 校验全部数据
 *   node validate.js --only concrete 仅校验混凝土类
 *   node validate.js --only seismic  仅校验抗震类
 */

const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');

const ROOT = path.resolve(__dirname, '..');
const SCHEMA_DIR = path.join(ROOT, 'schema');

// 数据目录 → schema 文件 映射
const MAPPING = [
  { dir: 'concrete', schema: 'concrete.schema.json' },
  { dir: 'steel',    schema: 'steel.schema.json' },
  { dir: 'masonry',  schema: 'masonry.schema.json' },
  { dir: 'timber',   schema: 'timber.schema.json' },
  { dir: 'loads',    schema: 'loads.schema.json' },
  { dir: 'seismic',  schema: 'seismic.schema.json' },
  { dir: 'sections',       schema: 'sections.schema.json' },
  { dir: 'aisc-sections',  schema: 'aisc-sections.schema.json' },
];

// 附加一致性规则（schema 之外的业务校验）
const RULES = {
  seismic: {
    // 设计地震分组 ↔ II类场地特征周期 Tg
    groupToTg: { 1: 0.35, 2: 0.40, 3: 0.45 },
    // 设防烈度 ↔ 多遇地震 αmax
    intensityToAlphaMax: { 6: 0.04, 7: 0.08, 8: 0.16, 9: 0.32 },
    // 注意：7度0.15g→αmax=0.12，8度0.30g→αmax=0.24 为细分情形，单独处理
  },
};

const ajv = new Ajv({ allErrors: true, strict: false });

// 预注册 common schema 供 $ref 引用
const commonSchema = JSON.parse(
  fs.readFileSync(path.join(SCHEMA_DIR, 'common.schema.json'), 'utf8')
);
ajv.addSchema(commonSchema);

function loadSchema(file) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'));
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function validateSchema(dirName, schemaFile, errors) {
  const dirPath = path.join(ROOT, dirName);
  if (!fs.existsSync(dirPath)) return 0;
  const schema = loadSchema(schemaFile);
  const validate = ajv.compile(schema);
  const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.json'));
  for (const file of files) {
    const rel = `${dirName}/${file}`;
    const data = readJson(path.join(dirPath, file));
    const ok = validate(data);
    if (!ok) {
      errors.push({
        file: rel,
        kind: 'schema',
        details: (validate.errors || []).map(e => `${e.instancePath || '/'} ${e.message}`),
      });
    } else {
      process.stdout.write(`  OK   ${rel}\n`);
    }
    // 附加业务校验
    crossCheck(dirName, rel, data, errors);
  }
  return files.length;
}

function crossCheck(dirName, rel, data, errors) {
  if (dirName === 'seismic') {
    const r = RULES.seismic;
    (data.data || []).forEach((row, i) => {
      // Tg 与分组一致性（仅校验标准对应，细分加速度情形不强制）
      if (row.Tg != null && row.design_group != null) {
        const expected = r.groupToTg[row.design_group];
        // 允许 7度0.15g/8度0.30g 等细分场景的 Tg 仍由分组决定，不另设
        if (expected != null && Math.abs(row.Tg - expected) > 1e-6) {
          errors.push({
            file: rel,
            kind: 'business',
            details: [`data[${i}] Tg=${row.Tg} 与设计地震分组 ${row.design_group} 应对应 Tg=${expected}`],
          });
        }
      }
      // αmax 与烈度一致性（标准对应；0.15g/0.30g 细分情形单独放行）
      if (row.alpha_max != null && row.intensity != null && row.peak_acceleration) {
        const expected = r.intensityToAlphaMax[row.intensity];
        const isSubcase = ['0.15g', '0.30g'].includes(row.peak_acceleration);
        if (expected != null && !isSubcase && Math.abs(row.alpha_max - expected) > 1e-6) {
          errors.push({
            file: rel,
            kind: 'business',
            details: [`data[${i}] alpha_max=${row.alpha_max} 与设防烈度 ${row.intensity}度 应对应 αmax=${expected}`],
          });
        }
      }
    });
  }
}

function main() {
  const argv = process.argv.slice(2);
  const onlyIdx = argv.indexOf('--only');
  const only = onlyIdx >= 0 ? argv[onlyIdx + 1] : null;
  const targets = only ? MAPPING.filter(m => m.dir === only) : MAPPING;

  process.stdout.write('\nbuilding-data 校验开始\n\n');

  let total = 0;
  const errors = [];
  for (const m of targets) {
    process.stdout.write(`[${m.dir}]\n`);
    total += validateSchema(m.dir, m.schema, errors);
  }

  process.stdout.write('\n================\n');
  if (errors.length === 0) {
    process.stdout.write(`全部通过（${total} 个文件）\n`);
    process.exit(0);
  } else {
    process.stdout.write(`发现 ${errors.length} 处错误：\n\n`);
    for (const e of errors) {
      process.stdout.write(`  [${e.kind}] ${e.file}\n`);
      for (const d of e.details) process.stdout.write(`      - ${d}\n`);
    }
    process.exit(1);
  }
}

main();
