# 更新日志

本仓库版本号对应规范体系快照。版本号格式：`v<年份>.<序号>`，如 `v2026.1` 表示基于 2026 年现行规范体系的第 1 次发布。

## [Unreleased]

### 新增
- 仓库骨架搭建完成
- 目录结构确立（concrete / steel / loads / seismic / geography / schema / tools / docs）
- JSON Schema 定义（common / concrete / steel / loads / seismic / sections / aisc-sections）
- 混凝土数据：抗压强度（C15-C80）、弹性模量（GB/T 50010-2010）
- 钢材数据：钢筋强度设计值（HPB300/HRB335/HRB400/HRB500）
- 荷载数据：20 个代表城市基本风压、基本雪压（GB 50009-2012）
- 抗震数据：20 个代表城市抗震参数（GB 50011-2010 + GB 18306-2015）
- 校验工具 `tools/validate.js`
- GitHub Actions CI 配置

### 新增（2026-07-18）
- 查询工具 `tools/query.js`：支持按城市、混凝土等级、钢材牌号、型钢型号、AISC 型号查询
- 统计工具 `tools/stats.js`：输出各文件条目数、status 分布与数据覆盖度
- 地理索引生成工具 `tools/build-geography.js`：自动生成 `geography/city-index.json` 与 `geography/province-summary.json`
- 测试套件 `tests/`：55 个用例，覆盖 schema 校验、数据完整性、业务规则、跨文件一致性
- 砌体结构 schema（`masonry.schema.json`）与目录骨架（`masonry/`，GB 50003-2011，待录入）
- 木结构 schema（`timber.schema.json`）与目录骨架（`timber/`，GB 50005-2017，待录入）
- validate.js 注册砌体/木结构 schema 映射
- CI 工作流加入测试步骤与地理索引一致性校验

### 待办
- [ ] 补充全国地级市完整风压雪压数据
- [ ] 补充全国县级市抗震参数
- [ ] 录入砌体数据（GB 50003-2011）— schema 与目录已就绪
- [ ] 录入木结构数据（GB 50005-2017）— schema 与目录已就绪
- [ ] 招募各领域数据管理员
- [ ] 第一位领域专家顾问背书

## 数据状态说明

当前所有数据默认 `status: "draft"`（待复核）或 `status: "reviewed"`（已录入待专家确认）。
达到 `verified` 状态需领域专家确认。
