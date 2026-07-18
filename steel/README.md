# steel 钢材数据

## 文件清单

| 文件 | 内容 | 规范出处 | 条目 |
|---|---|---|---|
| `rebar.json` | 普通钢筋强度标准值与设计值 | GB 50010-2010 表4.2.2-1 / 表4.2.3-1 | 6 |
| `sections.json` | 型钢强度设计值（按牌号+厚度分组） | GB 50017-2017 表4.4.1 | 20 |
| `steel-physical.json` | 钢材物理性能常数（E/G/α/ρ/ν） | GB 50017-2017 表3.4.3 | 5 |
| `weld.json` | 焊缝强度设计值（对接+角焊缝） | GB 50017-2017 表4.4.5 | 15 |
| `bolts.json` | 螺栓连接强度设计值（普通/锚栓/高强） | GB 50017-2017 表4.4.6 | 8 |

## 字段说明

### 通用字段
- `designation` — 牌号/标识符（HPB300 / Q345 / 4.6级 / 角焊缝Q235 等）
- `type` — 钢材类型（rebar=钢筋 / section=型钢 / physical=物理常数 / weld=焊缝 / bolt=螺栓 / anchor=锚栓）
- `status` — 数据状态（draft / reviewed / verified）

### 钢筋（rebar.json）
- `fyk` — 屈服强度标准值 (MPa)
- `fy` — 抗拉强度设计值 (MPa)
- `fy_prime` — 抗压强度设计值 f'y (MPa)
- `fst` — 极限抗拉强度标准值 (MPa)
- `Es` — 弹性模量 (MPa)

### 型钢（sections.json）
- `fyk` — 屈服强度标准值 (MPa)
- `thickness_group` — 厚度分组描述（≤16 / >16,≤40 等）
- `t_max` — 厚度分组上限 (mm)
- `f` — 抗拉/抗压/抗弯强度设计值 (MPa)
- `fv` — 抗剪强度设计值 (MPa)
- `fce` — 端面承压强度设计值（刨平顶紧）(MPa)

### 物理性能（steel-physical.json）
- `property` — 性能名称（弹性模量 / 剪切模量 / 线膨胀系数 / 质量密度 / 泊松比）
- `symbol` — 物理量符号（E / G / α / ρ / ν）
- `value` — 数值

### 焊缝（weld.json）
- `weld_type` — 焊缝类型（对接焊缝 / 角焊缝）
- `weld_method` — 焊接方法（对接焊缝适用）
- `quality_grade` — 质量等级（一级/二级 / 三级，对接焊缝适用）
- `fw` — 对接焊缝抗拉/抗压强度设计值 (MPa)
- `fv` — 对接焊缝抗剪强度设计值 (MPa)
- `ffw` — 角焊缝强度设计值 (MPa)

### 螺栓（bolts.json）
- `bolt_class` — 螺栓类别（C级 / A级/B级 / 锚栓 / 承压型高强）
- `bolt_grade` — 性能等级（4.6 / 8.8 / 10.9 / Q235 / Q345）
- `fvb` — 抗剪强度设计值 (MPa)
- `fcb` — 承压强度设计值 (MPa)
- `fta` — 锚栓抗拉强度设计值 (MPa)
- `ftb` — 高强螺栓抗拉强度设计值 (MPa)

## 数据状态

| 文件 | 状态 | 说明 |
|---|---|---|
| rebar.json | reviewed | HPB300/HRB335/HRB400/HRB500 已核对；HRBF 系列待确认 |
| sections.json | draft | 需对照 GB 50017-2017 原文逐条复核厚度分组对应值 |
| steel-physical.json | draft | 物理常数基本不变，但仍需对照规范确认页码 |
| weld.json | draft | 对接焊缝一二级与母材等强，三级降低；角焊缝值待复核 |
| bolts.json | draft | fcb 与构件钢材牌号相关，表中仅列基准值；需标注承压强度与构件材质对应关系 |
