'use strict';

/**
 * Schema 校验测试
 *
 * 验证所有数据文件符合对应的 JSON Schema。
 * 复用 tools/node_modules 中的 ajv，与 validate.js 保持一致。
 */

const fs = require('fs');
const path = require('path');
const { test, assert } = require('./lib/harness');

// 复用 tools 目录已安装的 ajv，避免 tests 引入额外依赖
const Ajv = require('../tools/node_modules/ajv');

const ROOT = path.resolve(__dirname, '..');
const SCHEMA_DIR = path.join(ROOT, 'schema');

const MAPPING = [
  { dir: 'concrete', schema: 'concrete.schema.json' },
  { dir: 'steel', schema: 'steel.schema.json' },
  { dir: 'loads', schema: 'loads.schema.json' },
  { dir: 'seismic', schema: 'seismic.schema.json' },
  { dir: 'sections', schema: 'sections.schema.json' },
  { dir: 'aisc-sections', schema: 'aisc-sections.schema.json' },
];

const ajv = new Ajv({ allErrors: true, strict: false });
const commonSchema = JSON.parse(
  fs.readFileSync(path.join(SCHEMA_DIR, 'common.schema.json'), 'utf8')
);
ajv.addSchema(commonSchema);

function loadSchema(file) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'));
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// 每个数据文件单独一个测试用例，便于定位失败
for (const m of MAPPING) {
  const dirPath = path.join(ROOT, m.dir);
  if (!fs.existsSync(dirPath)) continue;

  const validate = ajv.compile(loadSchema(m.schema));
  const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const rel = `${m.dir}/${file}`;
    test(`schema: ${rel} 符合 ${m.schema}`, () => {
      const data = readJson(path.join(dirPath, file));
      const ok = validate(data);
      if (!ok) {
        const msgs = (validate.errors || [])
          .map(e => `${e.instancePath || '/'} ${e.message}`)
          .join('; ');
        assert.fail(`Schema 校验失败: ${msgs}`);
      }
    });
  }
}

// common.schema.json 自身结构校验
test('schema: common.schema.json 含 meta 与 status 定义', () => {
  const defs = commonSchema.definitions;
  assert.ok(defs.meta, 'common.schema.json 缺少 definitions.meta');
  assert.ok(defs.status, 'common.schema.json 缺少 definitions.status');
  assert.deepStrictEqual(defs.status.enum, ['draft', 'reviewed', 'verified']);
  for (const f of ['category', 'standard', 'table_reference', 'unit', 'updated', 'schema_version']) {
    assert.ok(defs.meta.required.includes(f), `meta.required 缺少 ${f}`);
  }
});
