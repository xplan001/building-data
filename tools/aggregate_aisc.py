"""Aggregate AISC 13th Edition Excel into building-data JSON format."""
import json, math, os, sys
import pandas as pd

SRC = r"E:\表格\AISC13thEditionMemberPropertiesDatabase.xls"
OUT = r"e:\其他\财经\building-data\aisc-sections"

SHEET_MAP = {
    "W, M, S & HP":   {"file": "w-beam.json",     "section_type": "W/M/S/HP",    "desc": "Wide-flange, Misc, Standard & HP shapes"},
    "C & MC":          {"file": "channel.json",    "section_type": "C/MC",         "desc": "Standard & Misc Channels"},
    "WT, MT, & ST":    {"file": "t-section.json",  "section_type": "WT/MT/ST",     "desc": "Structural Tees cut from W/M/S shapes"},
    "Single Angles":   {"file": "angle-single.json","section_type": "L (single)",    "desc": "Single Angle sections"},
    "Double Angles":   {"file": "angle-double.json","section_type": "2L (double)",   "desc": "Double Angle sections"},
    "Rect.  & Square HSS": {"file": "hss-rect.json","section_type": "HSS Rect./Sq.", "desc": "Rectangular & Square Hollow Structural Sections"},
    "Round HSS & Pipes":   {"file": "hss-round.json","section_type": "HSS Round/Pipe","desc": "Round HSS & Pipe sections"},
}

UNIT_MAP = {
    "A": "in²", "d": "in", "b": "in", "tw": "in", "tf": "in", "bf": "in",
    "t": "in", "h": "in", "OD": "in", "ID": "in",
    "k": "in", "k(des)": "in", "k(det)": "in", "k1": "in", "T": "in",
    "gage": "in", "rts": "in", "ho": "in", "eo": "in",
    "x(bar)": "in", "y(bar)": "in", "xp": "in", "yp": "in",
    "ro(bar)": "in", "ro(bar)(0)": "in", "ro(bar)(3/8)": "in", "ro(bar)(3/4)": "in",
    "h(flat)": "in", "b(flat)": "in",
    "wt./ft.": "lb/ft",
    "Ix": "in⁴", "Iy": "in⁴", "Iz": "in⁴",
    "Sx": "in³", "Sy": "in³", "Sz": "in³",
    "Zx": "in³", "Zy": "in³",
    "rx": "in", "ry": "in", "rz": "in",
    "ry(0)": "in", "ry(3/8)": "in", "ry(3/4)": "in",
    "J": "in⁴", "Cw": "in⁶", "C": "in³", "Sw": "in⁴",
    "Wno": "in²", "A(surf)": "ft²/ft",
    "H": "", "H(0)": "", "H(3/8)": "", "H(3/4)": "",
    "Qs(36)": "", "Qs(50)": "", "Qs(0)": "", "Qs(s)": "",
    "TAN a": "", "Qf": "", "Qw": "",
    "bf/(2*tf)": "", "h/tw": "", "d/tw": "", "b/t": "", "h/t": "", "d/t": "",
}

def clean_val(v):
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if isinstance(v, float):
        return round(v, 6)
    return v

def make_meta(cfg, n_rows):
    return {
        "category": "steel.aisc-sections",
        "standard": "AISC 360-05 (13th Edition Steel Construction Manual)",
        "standard_section": "Part 1 — Dimensions and Properties",
        "table_reference": "Tables 1-1 through 1-13",
        "unit": "US Imperial (in, in², in⁴, in³, lb/ft)",
        "updated": "2026-07-18",
        "schema_version": "1.0.0",
        "source_note": (
            f"Section type: {cfg['section_type']} — {cfg['desc']}. "
            f"Extracted from AISC13thEditionMemberPropertiesDatabase.xls. "
            f"{n_rows} sections. For engineering use, consult the current AISC Steel Construction Manual."
        ),
    }

def main():
    os.makedirs(OUT, exist_ok=True)
    sheets = pd.read_excel(SRC, sheet_name=None)

    total = 0
    for sheet_name, df in sheets.items():
        if sheet_name not in SHEET_MAP:
            continue
        cfg = SHEET_MAP[sheet_name]
        records = []
        for _, row in df.iterrows():
            rec = {}
            for col in df.columns:
                val = clean_val(row[col])
                if val is not None:
                    rec[col] = val
            records.append(rec)

        data_obj = {
            "meta": make_meta(cfg, len(records)),
            "data": records,
        }

        out_path = os.path.join(OUT, cfg["file"])
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(data_obj, f, ensure_ascii=False, indent=2)
        print(f"  {cfg['file']:20s}  {len(records):4d} sections")
        total += len(records)

    print(f"\nTotal: {total} sections across {len(SHEET_MAP)} files")
    return total

if __name__ == "__main__":
    main()
