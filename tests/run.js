'use strict';

/**
 * building-data 测试运行器
 *
 * 加载并执行 tests/ 下所有 test-*.js 测试文件，汇总结果。
 * 不依赖外部测试框架，使用 Node 内置 assert。
 *
 * 用法：
 *   node tests/run.js              运行全部测试
 *   node tests/run.js --quiet      仅输出失败用例
 */

const path = require('path');
const { cases } = require('./lib/harness');

// 加载所有测试文件（注册用例到 harness.cases）
require('./test-schema');
require('./test-data-integrity');
require('./test-business-rules');
require('./test-consistency');

const quiet = process.argv.slice(2).includes('--quiet') || process.argv.includes('-q');

function main() {
  const total = cases.length;
  let passed = 0;
  const failures = [];

  process.stdout.write(`\nbuilding-data 测试运行\n`);
  process.stdout.write(`====================\n`);
  process.stdout.write(`共 ${total} 个用例\n\n`);

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const tag = `[${String(i + 1).padStart(3)}/${total}]`;
    try {
      c.fn();
      passed++;
      if (!quiet) {
        process.stdout.write(`  ${tag}  ✓ ${c.name}\n`);
      }
    } catch (err) {
      failures.push({ name: c.name, error: err });
      process.stdout.write(`  ${tag}  ✗ ${c.name}\n`);
      process.stdout.write(`         ${err.message}\n`);
    }
  }

  process.stdout.write(`\n====================\n`);
  process.stdout.write(`通过 ${passed}/${total}`);
  if (failures.length === 0) {
    process.stdout.write(` — 全部通过\n`);
    process.exit(0);
  } else {
    process.stdout.write(`，失败 ${failures.length}\n\n`);
    process.stdout.write(`失败用例:\n`);
    for (const f of failures) {
      process.stdout.write(`  - ${f.name}\n    ${f.error.message}\n`);
    }
    process.exit(1);
  }
}

main();
