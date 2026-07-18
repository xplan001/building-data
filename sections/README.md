# sections 型钢截面数据

截面几何属性数据库。数据来源于 YJKS 型钢截面库，涵盖国标、欧标、美标、日标四大体系。字段名沿用工程惯例，数值经四舍五入统一精度。

## 文件清单

| 文件 | 截面类型 | 规范出处 | 条目 |
|---|---|---|---|
| `angle-equal.json` | 热轧等边角钢 (L) | GB/T 706-2016 | 82 |
| `angle-unequal.json` | 热轧不等边角钢 (L) | GB/T 706-2016 | 65 |
| `channel-gb.json` | 热轧普通槽钢 ( [ ) | GB/T 706-2016 | 30 |
| `channel-light.json` | 热轧轻型槽钢 ( [ ) | GB/T 706-2016 | 29 |
| `channel-lip-gb50018.json` | 薄壁卷边槽钢 (C) | GB 50018-2002 | 30 |
| `channel-thin-gb50018.json` | 薄壁槽钢 ( [ ) | GB 50018-2002 | 12 |
| `h-beam-gb.json` | 国标H型钢 (HM/HN/HW/HT) | GB/T 11263-2017 | 120 |
| `h-beam-jis.json` | 日本宽翼缘H型钢 | JIS G 3192 | 62 |
| `h-beam-en.json` | 欧洲宽翼缘H型钢 (HE/IPE) | EN 10365 | 119 |
| `h-beam-astm.json` | 美国宽翼缘H型钢 (W) | ASTM A6/A6M | 267 |
| `i-beam-light.json` | 热轧轻型工字钢 (I) | GB/T 706-2016 | 27 |
| `pipe-hot.json` | 热轧无缝钢管 (D) | GB/T 8162-2018 | 274 |
| `pipe-welded-gb50018.json` | 焊接薄壁钢管 | GB 50018-2002 | 61 |
| `rect-tube-thin.json` | 薄壁矩形钢管 (B) | JG/T 178-2005 | 29 |

**合计：14 个分类，1207 条截面数据。**

## 共用字段说明

每条截面数据必含 `NAME` 字段（截面标识）。其他字段因截面类型不同而异。

### H型钢（h-beam-*）

| 字段 | 含义 | 单位 |
|---|---|---|
| H | 截面高度 | mm |
| B | 翼缘宽度 | mm |
| Tw / tw | 腹板厚度 | mm |
| Tf / tf | 翼缘厚度 | mm |
| R / r | 内圆弧半径 | mm |
| A | 截面面积 | cm² |
| Ix / Iy | 惯性矩 | cm⁴ |
| Ix1 / Iy1 / ix / iy | 回转半径 | cm |
| Wx / Wy | 截面模量 | cm³ |
| Wply / Wplz | 塑性截面模量（欧标） | cm³ |
| It / Iw | 扭转常数 / 翘曲常数 | cm⁴ / cm⁶ |
| W | 理论重量 | kg/m |

### 槽钢（channel-*）

| 字段 | 含义 | 单位 |
|---|---|---|
| H / h | 截面高度 | mm |
| B / b | 翼缘宽度 | mm |
| Tw / t | 腹板厚度 | mm |
| T | 翼缘平均厚度（热轧槽钢） | mm |
| R / R1 | 内圆弧半径 | mm |
| A | 截面面积 | cm² |
| Ix / Iy | 惯性矩 | cm⁴ |
| Wx | 截面模量 x-x | cm³ |
| Wymax / Wymin | 截面模量 y-y（最大/最小） | cm³ |
| Sx | 半截面面积矩 | cm³ |
| X0 | 重心距（形心轴到腹板外缘） | cm |
| W | 理论重量 | kg/m |

### 角钢（angle-*）

| 字段 | 含义 | 单位 |
|---|---|---|
| B | 肢宽（等边）；B/Bb（不等边，长肢/短肢） | mm |
| T | 肢厚 | mm |
| R | 内圆弧半径 | mm |
| A | 截面面积 | cm² |
| Ix / Iu / Iv | 惯性矩（x轴/u轴/v轴） | cm⁴ |
| Wxmax / Wxmin | 截面模量 x-x（最大/最小） | cm³ |
| X0 | 重心距 | cm |
| W | 理论重量 | kg/m |

### 圆管（pipe-*）

| 字段 | 含义 | 单位 |
|---|---|---|
| d | 外径 | mm |
| t | 壁厚 | mm |
| A | 截面面积 | cm² |
| I | 惯性矩 | cm⁴ |
| I1 | 回转半径 | cm |
| W | 截面模量 | cm³ |
| G | 理论重量 | kg/m |

### 矩形管（rect-tube-thin.json）

| 字段 | 含义 | 单位 |
|---|---|---|
| h / b | 截面高度 / 宽度 | mm |
| t | 壁厚 | mm |
| A | 截面面积 | cm² |
| Ix / Iy | 惯性矩 | cm⁴ |
| Wx / Wy | 截面模量 | cm³ |
| G | 理论重量 | kg/m |

### 卷边槽钢（channel-lip-*）

| 字段 | 含义 | 单位 |
|---|---|---|
| h / b / a | 截面高度 / 翼缘宽度 / 卷边高度 | mm |
| t | 壁厚 | mm |
| AA | 截面面积（含卷边） | cm² |
| Ix / Iy | 惯性矩 | cm⁴ |
| Wx | 截面模量 x-x | cm³ |
| Ww1 / Ww2 | 截面模量（弯矩作用平面外） | cm³ |
| It / Iw | 扭转常数 / 翘曲常数 | cm⁴ / cm⁶ |
| X0 | 形心距 | cm |
| G | 理论重量 | kg/m |

## 数据状态

所有分类均为 `draft`。数据来源于 YJKS 软件型钢截面库，数值已四舍五入统一精度。建议按以下步骤升级：

1. 国标截面 → 对照 GB/T 11263 / GB/T 706 原文逐条复核 → 升 `reviewed`
2. 欧标/美标/日标截面 → 对照原版规范 → 升 `reviewed`
3. 邀请结构设计师复核关键截面 → 升 `verified`

## 使用示例

```js
// 查询型号为 HW300X300 的国标H型钢
const hbeams = require('./sections/h-beam-gb.json');
const hw300 = hbeams.data.find(d => d.NAME === 'HW300X300');
console.log(hw300);
// {
//   NAME: 'HW300X300',
//   H: 300, B: 300, Tw: 10, Tf: 15, R: 13,
//   A: 118.45, Ix: 20200, Wx: 1346.67, W: 93
// }
```
