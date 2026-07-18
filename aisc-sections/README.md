# AISC 型钢截面数据库（AISC 13th Edition）

美国钢结构协会（AISC）第13版《Steel Construction Manual》Part 1 截面几何属性数据。

## 数据范围

| 文件 | 截面类型 | 条目数 | 字段数 | 说明 |
|---|---|---|---|---|
| `w-beam.json` | W / M / S / HP | 331 | 30 | 宽翼缘H型钢、中翼缘、标准工字钢、HP桩 |
| `channel.json` | C / MC | 70 | 27 | 标准槽钢、杂项槽钢 |
| `t-section.json` | WT / MT / ST | 316 | 27 | 从W/M/S剖分的T型钢 |
| `angle-single.json` | L (单角钢) | 127 | 29 | 等边与不等边单角钢 |
| `angle-double.json` | 2L (双角钢) | 199 | 23 | 双角钢组合（0/3/8/3/4英寸间隙） |
| `hss-rect.json` | HSS 矩形/方形 | 367 | 22 | 矩形与方形中空结构管（冷弯） |
| `hss-round.json` | HSS 圆形/管材 | 165 | 18 | 圆形中空结构管及标准管 |

**合计：7 类、1,575 条截面**

## 单位体系

全部采用**美制英制单位**（US Imperial）：

| 物理量 | 单位 | 典型字段 |
|---|---|---|
| 截面尺寸 / 回转半径 | in（英寸） | `d`, `bf`, `tw`, `tf`, `rx`, `ry` |
| 截面面积 | in² | `A`, `Wno` |
| 惯性矩 / 扭转常数 | in⁴ | `Ix`, `Iy`, `J` |
| 截面模量 | in³ | `Sx`, `Sy`, `Zx`, `Zy` |
| 翘曲常数 | in⁶ | `Cw` |
| 线密度 | lb/ft | `wt./ft.` |
| 表面积 | ft²/ft | `A(surf)` |
| 无量纲比值 / 系数 | — | `bf/(2*tf)`, `h/tw`, `Qs`, `Qf`, `Qw` |

## 主要字段说明

以下为各截面类型共有核心字段（其他截面特有字段详见各 JSON 文件数据）：

| 字段 | 含义 |
|---|---|
| `Shape` | AISC 标准型号，如 `W44X335`、`HSS20X12X5/8`、`L8X8X1-1/8` |
| `A` | 截面面积（in²） |
| `d` | 截面高度（in），H型钢/槽钢为腹板高度 |
| `tw` | 腹板厚度（in） |
| `bf` / `b` | 翼缘宽度 / 肢宽（in） |
| `tf` / `t` | 翼缘厚度 / 肢厚（in） |
| `wt./ft.` | 线密度（lb/ft） |
| `Ix`, `Iy` | 强轴/弱轴惯性矩（in⁴） |
| `Sx`, `Sy` | 强轴/弱轴弹性截面模量（in³） |
| `Zx`, `Zy` | 强轴/弱轴塑性截面模量（in³） |
| `rx`, `ry` | 强轴/弱轴回转半径（in） |
| `J` | 扭转常数（in⁴） |
| `Cw` | 翘曲常数（in⁶） |

### 各类型特有字段

- **W/M/S/HP**：`k(des)`/`k(det)`(k值)、`rts`(侧向扭转屈曲半径)、`ho`(翼缘中心距)、`Sw`(翘曲截面模量)
- **C/MC**：`eo`(剪切中心到腹板背面距离)、`x(bar)`(形心到腹板背面距离)、`xp`(塑性中性轴位置)
- **WT/MT/ST**：`y(bar)`(形心到翼缘外缘距离)、`yp`(塑性中性轴)、`Qs`(细长截面折减系数)
- **单角钢**：`Iz`/`Sz`/`rz`(弱轴)、`TAN a`(主轴倾斜角正切)、`Qs`(36ksi折减系数)
- **双角钢**：`ry(0)`/`ry(3/8)`/`ry(3/4)`(不同间隙的弱轴回转半径)、`Qs(0)`/`Qs(s)`(折减)
- **矩形HSS**：`t(nom)`/`t(des)`(名义/设计壁厚)、`h(flat)`/`b(flat)`(平板段宽度)、`b/t`/`h/t`(宽厚比)、`C`(扭转截面模量)
- **圆形HSS**：`OD`/`ID`(外径/内径)、`t(nom)`/`t(des)`(名义/设计壁厚)、`d/t`(径厚比)

## 数据来源

- 源文件：`E:\表格\AISC13thEditionMemberPropertiesDatabase.xls`
- 出处：AISC 360-05, 13th Edition Steel Construction Manual, Part 1 — Dimensions and Properties, Tables 1-1 through 1-13
- 提取脚本：`tools/aggregate_aisc.py`

## 注意事项

1. **单位**：全部为美制英制，与国标（SI 毫米/MPa）不兼容，使用时需自行转换
2. **版本**：AISC 第13版（2005），当前最新为第16版——如需最新截面数据，请核对 AISC 最新手册
3. **设计值**：本数据仅为截面几何属性，不含材料强度设计值（f/fv/fce 见 `steel/sections.json`）
4. **数据状态**：全部为 `draft`——直接读取自 XLS，未逐条与其他版本核对

## 使用示例

```python
import json

with open('aisc-sections/w-beam.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

# 查找 W14X90
w14x90 = next(r for r in data['data'] if r['Shape'] == 'W14X90')
print(f"W14X90: A={w14x90['A']}in², rx={w14x90['rx']}in, Zx={w14x90['Zx']}in³")

# 筛选所有高度≥30in的宽翼缘
heavy = [r for r in data['data'] if r['d'] >= 30]
print(f"高度≥30in的W型截面: {len(heavy)} 条")
```
