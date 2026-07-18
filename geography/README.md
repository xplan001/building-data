# geography 地理索引

本目录存放按地理维度组织的汇总索引文件，便于按地区批量查询。

## 索引文件

| 文件 | 内容 | 状态 |
|---|---|---|
| `city-index.json` | 全国城市行政区划代码与名称索引 | 已生成 |
| `province-summary.json` | 按省汇总的抗震/风压/雪压参数 | 已生成 |

## 生成方式

索引文件由 `tools/build-geography.js` 自动生成，数据来源于 `loads/` 与 `seismic/` 目录：

```bash
node tools/build-geography.js
```

当 `loads/` 或 `seismic/` 中的城市数据更新后，重新运行上述命令即可刷新索引。请勿手工编辑这两个文件，以免与原始数据不一致。

## 说明

- 城市代码采用 GB/T 2260 国标行政区划代码（6位）
- 各专项数据（风压、雪压、抗震参数）仍存放在 `loads/`、`seismic/` 目录
- 本目录仅提供汇总索引，不重复存储原始数据
- `city-index.json` 标注每个城市在风压/雪压/抗震三类数据中的有无
- `province-summary.json` 按省汇总城市数、抗震烈度范围、风压/雪压取值范围
