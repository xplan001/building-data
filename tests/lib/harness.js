'use strict';

/**
 * 轻量测试 harness
 *
 * 不引入额外依赖，提供 test() 注册用例与 assert 断言。
 * run.js 在 require 所有 test-*.js 后，从本模块读取 cases 统一执行。
 */

const assert = require('assert');

// 全局用例集合（单例）
const cases = [];

/**
 * 注册一个测试用例
 * @param {string} name 用例名称
 * @param {Function} fn 用例函数，抛出 Error 表示失败
 */
function test(name, fn) {
  cases.push({ name, fn });
}

module.exports = { test, cases, assert };
