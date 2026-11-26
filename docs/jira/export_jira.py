"""Build the shareable Jira export (CSV + styled Excel) from a TBW search result saved as JSON.

Usage: python export_jira.py <search-result.json>
Writes TBW-jira-export.csv and TBW-jira-export.xlsx next to this script.
"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import DataBarRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

here = Path(__file__).parent
nodes = json.load(open(sys.argv[1], encoding="utf-8"))["issues"]["nodes"]
names = {n["key"]: n["fields"]["summary"] for n in nodes}


def unescape(s):
    return re.sub(r"\\([_*\\])", r"\1", s or "").strip()


def num(key):
    return int(key.split("-")[1])


rows = []
for n in nodes:
    f = n["fields"]
    desc, _, ac = unescape(f.get("description")).partition("**AC:**")
    pk = (f.get("parent") or {}).get("key", "")
    is_epic = f["issuetype"]["name"] == "Epic"
    rows.append({
        "Key": n["key"], "Type": f["issuetype"]["name"], "Summary": f["summary"], "Status": f["status"]["name"],
        "Epic": f["summary"] if is_epic else names.get(pk, ""),
        "Description": desc.strip(), "Acceptance criteria": ac.strip(),
        "Labels": ", ".join(f.get("labels") or []),
        "Assignee": (f.get("assignee") or {}).get("displayName", "Unassigned"),
        "Priority": (f.get("priority") or {}).get("name", ""),
        "Created": f["created"][:10], "Updated": f["updated"][:10], "Link": n["webUrl"], "_epic_key": pk,
    })

# Each epic, then its stories and tasks, by key.
epics = sorted([r for r in rows if r["Type"] == "Epic"], key=lambda r: num(r["Key"]))
ordered = []
for e in epics:
    ordered.append(e)
    ordered += sorted([r for r in rows if r["_epic_key"] == e["Key"]], key=lambda r: num(r["Key"]))
ordered += sorted([r for r in rows if r not in ordered], key=lambda r: num(r["Key"]))

cols = ["Key", "Type", "Summary", "Status", "Epic", "Description", "Acceptance criteria", "Labels", "Assignee",
        "Priority", "Created", "Updated", "Link"]
with open(here / "TBW-jira-export.csv", "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.DictWriter(fh, fieldnames=cols, extrasaction="ignore")
    w.writeheader()
    w.writerows(ordered)

# ---------- Excel ----------
F, NAVY, WHITE = "Arial", "1F2A44", "FFFFFF"
HEAD = PatternFill("solid", fgColor=NAVY)
EPIC = PatternFill("solid", fgColor="E8EDFB")
CARD = PatternFill("solid", fgColor="F3F5F9")
STATUS = {"Done": ("E3F4EA", "1E6B3C"), "To Do": ("FDF1DC", "8A5A0B"), "In Progress": ("E3EEFB", "1D4E89")}
LINE = Border(bottom=Side(style="thin", color="D9DEE7"))
TOP = Alignment(wrap_text=True, vertical="top")

wb = Workbook()
ws = wb.active
ws.title = "Issues"
xcols = [("Key", 10), ("Type", 8), ("Summary", 40), ("Status", 10), ("Epic", 30), ("Description", 55),
         ("Acceptance criteria", 60), ("Labels", 20), ("Assignee", 13), ("Created", 11)]
ws.append([c for c, _ in xcols])
for i, (_, width) in enumerate(xcols, 1):
    ws.column_dimensions[get_column_letter(i)].width = width
    c = ws.cell(1, i)
    c.font, c.fill, c.alignment = Font(name=F, bold=True, color=WHITE), HEAD, Alignment(vertical="center")
ws.row_dimensions[1].height = 24
for r in ordered:
    is_epic = r["Type"] == "Epic"
    ws.append([r[c] for c, _ in xcols])
    n = ws.max_row
    for i in range(1, len(xcols) + 1):
        c = ws.cell(n, i)
        c.font, c.alignment, c.border = Font(name=F, size=10, bold=is_epic), TOP, LINE
        if is_epic:
            c.fill = EPIC
    k = ws.cell(n, 1)
    k.hyperlink = r["Link"]
    k.font = Font(name=F, size=10, bold=is_epic, color="2347D8", underline="single")
    bg, fg = STATUS.get(r["Status"], ("EEEEEE", "333333"))
    s = ws.cell(n, 4)
    s.fill = PatternFill("solid", fgColor=bg)
    s.font = Font(name=F, size=10, bold=True, color=fg)
    s.alignment = Alignment(horizontal="center", vertical="top")
ws.freeze_panes = "C2"
ws.auto_filter.ref = f"A1:{get_column_letter(len(xcols))}{ws.max_row}"
last = ws.max_row


def rng(col):
    return f"Issues!${col}$2:${col}${last}"


ov = wb.create_sheet("Overview", 0)
ov.sheet_view.showGridLines = False
ov.column_dimensions["A"].width = 3
ov.column_dimensions["B"].width = 46
for col in "CDEFG":
    ov.column_dimensions[col].width = 15
ov["B2"] = "estimate: Team Beta Jira board (TBW)"
ov["B2"].font = Font(name=F, size=18, bold=True, color=NAVY)
ov["B3"] = ("Exported from scrumproj.atlassian.net on " + max(r["Updated"] for r in rows)
            + ". Every story and task has a description, acceptance criteria and a status. "
            + "Click a key on the Issues sheet to open it in Jira.")
ov["B3"].font = Font(name=F, size=10, color="6B7280")
cards = [("Stories and tasks", f'=COUNTIF({rng("B")},"<>Epic")'),
         ("Done", f'=COUNTIFS({rng("B")},"<>Epic",{rng("D")},"Done")'),
         ("To Do", f'=COUNTIFS({rng("B")},"<>Epic",{rng("D")},"To Do")'),
         ("With criteria", f'=COUNTIFS({rng("B")},"<>Epic",{rng("G")},"?*")'),
         ("Done %", "=IFERROR(C6/B6,0)")]
for i, (label, formula) in enumerate(cards):
    col = get_column_letter(2 + i)
    ov[f"{col}5"], ov[f"{col}6"] = label, formula
    ov[f"{col}5"].font = Font(name=F, size=10, color="6B7280")
    ov[f"{col}6"].font = Font(name=F, size=20, bold=True, color=NAVY)
    ov[f"{col}6"].alignment = Alignment(horizontal="left")
    ov[f"{col}5"].fill = ov[f"{col}6"].fill = CARD
ov["F6"].number_format = "0%"
for i, h in enumerate(["Epic", "Items", "Done", "To Do", "Progress"]):
    c = ov.cell(9, 2 + i, h)
    c.font, c.fill = Font(name=F, bold=True, color=WHITE), HEAD
row = 10
for e in epics:
    ov.cell(row, 2, e["Summary"]).font = Font(name=F, size=10)
    ov.cell(row, 3, f'=COUNTIFS({rng("E")},$B{row},{rng("B")},"<>Epic")')
    ov.cell(row, 4, f'=COUNTIFS({rng("E")},$B{row},{rng("B")},"<>Epic",{rng("D")},"Done")')
    ov.cell(row, 5, f'=COUNTIFS({rng("E")},$B{row},{rng("B")},"<>Epic",{rng("D")},"To Do")')
    ov.cell(row, 6, f"=IFERROR(D{row}/C{row},0)").number_format = "0%"
    for col in range(2, 7):
        c = ov.cell(row, col)
        c.border = LINE
        if col > 2:
            c.font, c.alignment = Font(name=F, size=10), Alignment(horizontal="center")
    row += 1
ov.cell(row, 2, "Total").font = Font(name=F, size=10, bold=True)
for col, letter in zip(range(3, 6), "CDE"):
    c = ov.cell(row, col, f"=SUM({letter}10:{letter}{row - 1})")
    c.font, c.alignment = Font(name=F, size=10, bold=True), Alignment(horizontal="center")
c = ov.cell(row, 6, f"=IFERROR(D{row}/C{row},0)")
c.number_format, c.font, c.alignment = "0%", Font(name=F, size=10, bold=True), Alignment(horizontal="center")
ov.conditional_formatting.add(f"F10:F{row - 1}", DataBarRule(start_type="num", start_value=0, end_type="num",
                                                              end_value=1, color="3B5BDB"))
wb.save(here / "TBW-jira-export.xlsx")

items = [r for r in rows if r["Type"] != "Epic"]
print(len(rows), dict(Counter(r["Type"] for r in rows)), dict(Counter(r["Status"] for r in rows)))
print("items with AC:", sum(1 for r in items if r["Acceptance criteria"]), "of", len(items),
      "| missing:", [r["Key"] for r in items if not r["Acceptance criteria"]])
print("items without epic:", [r["Key"] for r in items if not r["Epic"]])
