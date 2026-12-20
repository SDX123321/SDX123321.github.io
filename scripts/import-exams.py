"""Run python scripts/import-exams.py 期末考试安排表.xlsx with openpyxl installed."""

import json
import re
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook


def read_schedule(path):
    workbook = load_workbook(path, read_only=True, data_only=True)
    rows = workbook.active.values
    headers = next(rows)
    exams = []
    for number, values in enumerate(rows, 2):
        if not any(values):
            continue
        row = dict(zip(headers, values))
        try:
            date, times = row["考试时间"].strip().removesuffix(")").split("(")
            start, end = times.split("-")
            if datetime.fromisoformat(f"{date}T{start}") >= datetime.fromisoformat(f"{date}T{end}"):
                raise ValueError("考试时间有误")
            classes = re.split(r"[,，、\s]+", row["班级名称"].strip().upper())
            teachers = [item.rsplit("/", 1)[-1].strip() for item in re.split(r"[,，、]", row["任课教师"])]
            if not all(classes) or not all(teachers):
                raise ValueError("班级或教师为空")
            exams.append({
                "classes": classes,
                "course": row["课程名称"].strip(),
                "code": row["课程代码"].strip(),
                "date": date,
                "start": start,
                "end": end,
                "campus": row["校区"].strip(),
                "room": row["考试教室"].strip(),
                "teacher": "、".join(teachers),
            })
        except (KeyError, AttributeError, TypeError, ValueError) as error:
            raise ValueError(f"第 {number} 行无法解析") from error
    workbook.close()
    if not exams:
        raise ValueError("没有考试记录")
    return sorted(exams, key=lambda exam: (exam["date"], exam["start"], exam["course"], exam["room"]))


if __name__ == "__main__":
    schedule = read_schedule(sys.argv[1])
    target = Path(__file__).resolve().parents[1] / "src/data/exam-schedule.json"
    entries = [json.dumps(exam, ensure_ascii=False, separators=(",", ":")) for exam in schedule]
    target.write_text("[\n" + ",\n".join(entries) + "\n]\n", encoding="utf-8")
    print(f"{len(schedule)} 场，{len({name for exam in schedule for name in exam['classes']})} 个班级")
