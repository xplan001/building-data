#!/usr/bin/env python3
"""
YJKS 型钢截面数据聚合脚本
读取 D:/YJKS/YJKS_8_1_0/XSteel/Section/ 下各分类目录的独立 JSON，
聚合为 building-data 标准格式（meta + data），输出到 ../sections/

用法：
  python aggregate_sections.py
"""

import json
import os
import sys
from pathlib import Path

SRC = Path("D:/YJKS/YJKS_8_1_0/XSteel/Section")
DST = Path(__file__).resolve().parent.parent / "sections"

# 分类 → (输出文件名, 规范号, 条文号/表号, 单位)
CATEGORIES = [
    ("国标H型钢",            "h-beam-gb.json",            "GB/T 11263-2017",     "表1~表4",     "mm/cm²/cm⁴/cm³/kg/m"),
    ("日本标准宽翼缘H型钢",    "h-beam-jis.json",           "JIS G 3192",          "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("欧洲标准宽翼缘H型钢",    "h-beam-en.json",            "EN 10365 / EN 10034", "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("美国标准宽翼缘H型钢",    "h-beam-astm.json",          "ASTM A6/A6M",         "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧等边角钢",          "angle-equal.json",          "GB/T 706-2016",       "表A.1",       "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧不等边角钢",         "angle-unequal.json",        "GB/T 706-2016",       "表A.2",       "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧普通槽钢",          "channel-gb.json",           "GB/T 706-2016",       "表A.3",       "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧轻型槽钢",          "channel-light.json",        "GB/T 706-2016",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧轻型工字钢",         "i-beam-light.json",         "GB/T 706-2016",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("热轧无缝钢管",          "pipe-hot.json",             "GB/T 8162-2018",      "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("焊接薄壁钢管-国标GB50018", "pipe-welded-gb50018.json", "GB 50018-2002",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("薄壁矩形钢管",          "rect-tube-thin.json",       "JG/T 178-2005",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("薄壁槽钢-国标GB50018",   "channel-thin-gb50018.json", "GB 50018-2002",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("薄壁卷边槽钢-国标GB50018", "channel-lip-gb50018.json", "GB 50018-2002",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
    ("高频焊接轻型H型钢",       "h-beam-hf-welded.json",    "JG/T 137-2007",       "—",           "mm/cm²/cm⁴/cm³/kg/m"),
]


def clean_value(v):
    """清洗浮点数，保留4位有效精度"""
    if isinstance(v, float):
        return round(v, 4)
    return v


def clean_item(obj):
    """清洗单个截面数据条目"""
    item = {}
    for k, v in obj.items():
        item[k] = clean_value(v)
    return item


def safe_identifier(name):
    """生成安全的英文标识，保持唯一性"""
    return name.replace(" ", "_").replace("/", "_")


def aggregate(category_name, output_file, standard, table_ref, unit):
    """聚合一个分类目录的所有 JSON 文件"""
    src_dir = SRC / category_name
    if not src_dir.exists():
        print(f"  SKIP {category_name} — 目录不存在")
        return None

    json_files = sorted(src_dir.glob("*.json"))
    if not json_files:
        print(f"  SKIP {category_name} — 无 JSON 文件")
        return None

    items = []
    for f in json_files:
        try:
            obj = json.loads(f.read_text(encoding="utf-8"))
            items.append(clean_item(obj))
        except Exception as e:
            print(f"  WARN: {f.name} — {e}")

    if not items:
        print(f"  SKIP {category_name} — 读取到 0 条有效数据")
        return None

    doc = {
        "meta": {
            "category": f"sections.{output_file.replace('.json','')}",
            "standard": standard,
            "standard_section": "—",
            "table_reference": table_ref,
            "page": None,
            "unit": unit,
            "recurrence_period": None,
            "updated": "2026-07-18",
            "schema_version": "1.0.0",
            "source_note": f"截面数据来源于 YJKS 型钢截面库（{category_name}），字段名沿用工程惯例。仅作为计算截面属性参考，工程设计应核对规范原文。"
        },
        "data": items
    }

    dst_path = DST / output_file
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    dst_path.write_text(
        json.dumps(doc, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )
    return len(items)


def main():
    DST.mkdir(parents=True, exist_ok=True)

    total = 0
    for cat_name, out_file, std, tbl, unit in CATEGORIES:
        n = aggregate(cat_name, out_file, std, tbl, unit)
        if n is not None:
            print(f"  OK   {cat_name:20s} → {out_file:30s} ({n} entries)")
            total += 1
        elif (SRC / cat_name).exists():
            print(f"  SKIP {cat_name:20s} → {out_file:30s} (empty)")

    print(f"\n完成: {total} 个分类聚合")


if __name__ == "__main__":
    main()
