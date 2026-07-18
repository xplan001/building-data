# 使用说明

## 安装

```bash
git clone https://github.com/<your-account>/building-data.git
cd building-data
```

无需安装即可直接读取 JSON 数据。如需本地校验：

```bash
cd tools
npm install
```

## 读取数据

### JavaScript (Node.js)

```js
const concrete = require('../concrete/compressive.json');
const c30 = concrete.data.find(d => d.grade === 'C30');
console.log(`C30 抗压强度设计值 fc = ${c30.fc} ${concrete.meta.unit}`);
// C30 抗压强度设计值 fc = 14.3 MPa
```

### Python

```python
import json

with open('concrete/compressive.json', encoding='utf-8') as f:
    data = json.load(f)

unit = data['meta']['unit']
for row in data['data']:
    if row['grade'] == 'C30':
        print(f"C30 fc = {row['fc']} {unit}")
        # C30 fc = 14.3 MPa
```

## 查询城市数据

```js
const seismic = require('../seismic/city-seismic-params.json');
const chongqing = seismic.data.find(d => d.city_code === '500100');
// { city: '重庆', intensity: 6, design_group: 1, Tg: 0.35, alpha_max: 0.04, ... }
```

## 命令行查询

仓库提供 `tools/query.js` 命令行查询工具，无需手写代码即可查询常用数据：

```bash
# 按城市查询荷载与抗震参数（支持城市名或 6 位行政区划代码）
node tools/query.js city 重庆
node tools/query.js city 500100

# 查询混凝土强度（合并抗压强度与弹性模量）
node tools/query.js concrete C30

# 查询钢材/钢筋/焊缝/螺栓强度（按牌号或标识符）
node tools/query.js steel HRB400
node tools/query.js steel Q345

# 查询型钢截面（遍历 sections/，按 NAME 匹配，大小写不敏感）
node tools/query.js section HW300X300

# 查询 AISC 截面（遍历 aisc-sections/，按 Shape 匹配）
node tools/query.js aisc W14X90

# 列出所有数据文件及条目数
node tools/query.js list
```

未找到精确匹配时，截面查询会给出包含关键字的相似型号建议。

## 数据统计

`tools/stats.js` 输出数据概览，便于快速掌握仓库数据现状：

```bash
node tools/stats.js             # 完整统计：各文件条目数、status 分布、覆盖度
node tools/stats.js --status    # 仅输出状态分布详情
```

统计内容包括：
- 每个数据文件的条目数与 status 分布（draft / reviewed / verified / 未标注）
- 各领域小计与总计
- 数据覆盖度提示（已验证/已复核/草稿占比）

> 注：型钢截面库（sections/、aisc-sections/）按整体来源录入，条目级无 status 字段，统计中归为"未标注"。

## 地理索引

`tools/build-geography.js` 基于 `loads/` 与 `seismic/` 自动生成地理索引：

```bash
node tools/build-geography.js
```

生成两个文件：
- `geography/city-index.json` — 全国城市行政区划代码索引，标注各专项数据有无
- `geography/province-summary.json` — 按省汇总城市数、抗震烈度范围、风压/雪压取值范围

当 `loads/` 或 `seismic/` 数据更新后，重新运行即可刷新索引。CI 会校验索引是否与原始数据一致。

## 本地校验

```bash
node tools/validate.js                   # 校验全部
node tools/validate.js --only concrete   # 仅混凝土
node tools/validate.js --only seismic    # 仅抗震
```

校验包含：
1. JSON 语法正确性
2. 符合对应 JSON Schema（字段类型、范围、必填）
3. 业务一致性（如抗震 Tg 与设计地震分组对应、αmax 与设防烈度对应）

## 测试套件

`tests/` 目录提供数据校验测试套件，覆盖 schema 校验、数据完整性、业务规则与跨文件一致性：

```bash
node tests/run.js               # 运行全部测试（详细输出）
node tests/run.js --quiet       # 仅输出失败用例
```

测试用例分布：
- **schema 校验**（test-schema.js）— 每个数据文件符合对应 JSON Schema
- **数据完整性**（test-data-integrity.js）— meta 块字段完整、日期/版本格式、必填标识字段
- **业务规则**（test-business-rules.js）— Tg↔地震分组、αmax↔烈度、设计值≤标准值、荷载区间
- **跨文件一致性**（test-consistency.js）— 混凝土等级集合一致、城市代码集合一致、地理索引同步

## 数据状态判断

```js
const data = require('../concrete/compressive.json');
const verified = data.data.filter(d => d.status === 'verified');
const draft = data.data.filter(d => d.status === 'draft');
console.log(`已验证 ${verified.length} 条，待核对 ${draft.length} 条`);
```

| status | 含义 | 可信度 |
|---|---|---|
| `draft` | 单人录入未校 | 低，使用前应核对规范 |
| `reviewed` | 一人录入一人复核 | 中 |
| `verified` | 领域专家确认 | 高 |

## 注意事项

- 数据**不替代规范原文**，关键设计请以现行规范正式出版物为准
- 关注 `meta.updated` 字段，过旧数据可能滞后于规范修订
- 使用前建议核对 `meta.standard` 是否为现行版本
- 城市数据用国标行政区划代码索引，6位数字
