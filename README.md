# building-data

> 建筑结构设计常用数据开源 JSON 数据库 · 参考 [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry) 的组织方式

## ⚠️ 免责声明（必读）

本仓库数据**仅供工程设计参考、教学演示与软件开发使用**，**不替代现行国家规范原文**。

- 任何结构设计必须以现行有效的国家与地方规范正式出版物为准。
- 本仓库对数据准确性不作保证，对因使用本数据产生的任何工程后果**不承担责任**。
- 数据可能滞后于规范修订，使用前请核对最新规范。

## 版权处理策略

建筑国家规范受版权保护。本仓库遵循以下原则：

- ✅ 仅收录规范**数据表格中的数值**（事实数据，版权较弱）
- ✅ 每条数据标注精确出处（规范号、条文号、表号、页码）
- ✅ 衍生计算数据（如基于地形类别计算的系数）版权风险低
- ❌ 不抄录条文文字、条文说明、注释
- ❌ 不复制规范的编排版式
- ⚠️ 参考 OpenStreetMap 模式：数据以"事实"形式重新录入，而非扫描或搬运

## 目录结构

```
building-data/
├── README.md
├── LICENSE                  双许可证（数据 CC BY 4.0 / 代码 MIT）
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .github/workflows/       CI 自动校验 + 测试
├── schema/                  JSON Schema 定义
│   ├── common.schema.json
│   ├── concrete.schema.json
│   ├── steel.schema.json
│   ├── masonry.schema.json
│   ├── timber.schema.json
│   ├── loads.schema.json
│   ├── seismic.schema.json
│   ├── sections.schema.json
│   └── aisc-sections.schema.json
├── concrete/                混凝土（GB/T 50010）
├── steel/                   钢材材料（GB 50017 / GB 50010）
├── masonry/                 砌体（GB 50003，待录入）
├── timber/                  木结构（GB 50005，待录入）
├── loads/                   荷载（GB 50009）
├── seismic/                 地震（GB 50011 + GB 18306）
├── sections/                型钢截面（GB/T 11263 / 706 / JIS / EN / ASTM）
├── aisc-sections/           型钢截面（AISC 13th Ed., 美制英制）
├── geography/               地理索引（自动生成）
├── docs/                    数据来源与使用说明
├── tools/                   校验、查询、统计与索引工具
└── tests/                   数据校验测试套件
```

## 数据范围

| 类别 | 数据文件 | 规范出处 |
|---|---|---|
| 混凝土抗压强度 | `concrete/compressive.json` | GB/T 50010-2010 表4.1.3 |
| 混凝土弹性模量 | `concrete/elastic-modulus.json` | GB/T 50010-2010 表4.1.5 |
| 钢筋强度设计值 | `steel/rebar.json` | GB 50010-2010 表4.2.3 |
| 基本风压 | `loads/wind-pressure.json` | GB 50009-2012 附表E.5 |
| 基本雪压 | `loads/snow-pressure.json` | GB 50009-2012 附表E.5 |
| 城市抗震参数 | `seismic/city-seismic-params.json` | GB 50011-2010 附录A + GB 18306-2015 |
| 型钢截面库 | `sections/` (14 个文件, 1207 条) | GB/T 11263 / GB/T 706 / EN 10365 / JIS / ASTM |
| AISC 型钢截面 | `aisc-sections/` (7 个文件, 1575 条) | AISC 360-05, Tables 1-1~1-13 |

## JSON 数据结构

每个数据文件采用 `meta` + `data` 结构，自描述、可溯源：

```json
{
  "meta": {
    "category": "concrete.compressive-strength",
    "standard": "GB/T 50010-2010",
    "standard_section": "4.1.3",
    "table_reference": "表4.1.3-1",
    "unit": "MPa",
    "updated": "2026-07-18",
    "schema_version": "1.0.0",
    "source_note": "数据来源于国家规范表格，仅供工程设计参考"
  },
  "data": [
    { "grade": "C30", "fck": 20.1, "fc": 14.3, "status": "verified" }
  ]
}
```

### 字段说明

| 字段 | 含义 |
|---|---|
| `meta.standard` | 规范号及年份 |
| `meta.standard_section` | 条文号 |
| `meta.table_reference` | 表号 |
| `meta.unit` | 数据数值统一单位 |
| `meta.updated` | 数据最后核对日期（ISO 8601） |
| `meta.schema_version` | 结构版本号 |
| `status` | 数据状态：`draft` / `reviewed` / `verified` |

## 使用示例

### JavaScript

```js
const data = require('./concrete/compressive.json');
const c30 = data.data.find(d => d.grade === 'C30');
console.log(`C30 抗压强度设计值 fc = ${c30.fc} ${data.meta.unit}`);
// C30 抗压强度设计值 fc = 14.3 MPa
```

### 查询城市抗震参数

```js
const params = require('./seismic/city-seismic-params.json');
const chongqing = params.data.find(d => d.city_code === '500100');
// { city: '重庆', intensity: 6, design_group: 1, Tg: 0.35, ... }
```

## 本地校验与工具

```bash
cd tools
npm install
node validate.js            # 校验所有数据文件
node validate.js --only concrete   # 仅校验混凝土类
```

### 数据查询

```bash
node tools/query.js city 重庆          # 查询城市荷载与抗震参数（支持城市名或6位代码）
node tools/query.js concrete C30       # 查询混凝土强度
node tools/query.js steel HRB400       # 查询钢材/钢筋强度
node tools/query.js section HW300X300  # 查询型钢截面
node tools/query.js aisc W14X90        # 查询 AISC 截面
node tools/query.js list               # 列出所有数据文件
```

### 数据统计

```bash
node tools/stats.js             # 输出各文件条目数、status 分布与覆盖度
node tools/stats.js --status    # 仅输出状态分布详情
```

### 地理索引生成

```bash
node tools/build-geography.js   # 基于 loads/ 与 seismic/ 生成地理索引
```

### 测试

```bash
node tests/run.js               # 运行数据校验测试套件
```

## 贡献

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。简单流程：

1. Fork 仓库
2. 按 schema 录入数据，标注精确出处
3. 本地运行 `node tools/validate.js` 通过校验
4. 提交 PR，填写数据来源与规范页码
5. 等待领域 reviewer 审核合并

## 许可证

- **数据内容**（`*.json`）：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) — 允许商用，需署名
- **代码与工具**（`tools/`、`schema/`、CI 配置）：MIT License

详见 [LICENSE](./LICENSE)。

## 数据来源

- 《建筑结构荷载规范》GB 50009-2012
- 《混凝土结构设计标准》GB/T 50010-2010
- 《建筑抗震设计规范》GB 50011-2010（2016年版）
- 《钢结构设计标准》GB 50017-2017
- 《中国地震动参数区划图》GB 18306-2015
- 中国地震动参数区划图在线查询平台
- 中国气象数据网

完整出处清单见 [docs/data-sources.md](./docs/data-sources.md)。
