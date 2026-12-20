import argparse
import hashlib
import html
import importlib.util
import re
import shutil
import subprocess
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit


SCRIPT_DIRECTORY = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location(
    "classroom_annotations", SCRIPT_DIRECTORY / "classroom-transcript-annotations.py"
)
annotations = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(annotations)
load_json = annotations.load_json
row_text = annotations.row_text
stamp = annotations.stamp
KINDS = annotations.KINDS
CUE_PATTERNS = {
    "教师强调": annotations.EMPHASIS,
    "例题线索": annotations.EXERCISE,
    "例图线索": annotations.FIGURE,
}
CURATED_NOTES = annotations.ROOT / "src/data/classroom-replay-notes.json"
REVIEWED_NOTES = SCRIPT_DIRECTORY / "classroom-transcript-reviewed.json"
NON_CONTENT = re.compile(
    r"课程(?:背景|选择动机|设置差异|覆盖范围|内容范围界定|出勤|资源|准备事项|群通知)"
    r"|实验课时间安排|教材(?:介绍|对比|选用)|经典课程资源|资源获取渠道|参考资料获取"
    r"|课堂讨论安排|自我介绍|哲学博士的学科含义|本地模型部署情况|联系的延续|课后(?:要求|学习建议)"
    r"|ADAM论文背景"
)
TECHNICAL_TERMS = {"复利液": "傅里叶", "有效编表": "有效边表", "交叉商": "交叉熵", "元祖": "元组"}


SCRIPT = """
const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('[data-kind]')];
for (const button of filters) {
  button.addEventListener('click', () => {
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button));
    for (const card of cards) card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter;
  });
}
function openLinkedItem() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  if (target.hidden) filters[0]?.click();
  if (target.matches('details')) target.open = true;
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent.matches('details')) parent.open = true;
  }
  requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
}
if (location.hash) openLinkedItem();
addEventListener('hashchange', openLinkedItem);
"""


def esc(value):
    return html.escape(str(value), quote=True)


def page(title, content, subpage=False):
    prefix = "../" if subpage else ""
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · 课堂转写批注</title>
<link rel="stylesheet" href="{prefix}reader.css">
<script defer src="{prefix}reader.js"></script>
</head>
<body>
<header class="site-bar"><a href="{prefix}index.html">课堂转写批注</a></header>
<main>{content}</main>
</body>
</html>
"""


def counts(entries):
    return Counter(item["kind"] for entry in entries for item in entry["items"])


def count_text(totals):
    return " · ".join(f"{totals[kind]} {kind}" for kind in KINDS)


def lesson_time(lesson):
    return f"{lesson['date']} {lesson['start'][:5]}–{lesson['end'][:5]}"


def brief(value):
    return value.rstrip("。！？!?")


def terms(value):
    words = set(re.findall(r"[a-z][a-z0-9+]+", value.lower()))
    for block in re.findall(r"[\u3400-\u9fff]+", value):
        for length in (2, 3):
            words.update(block[start:start + length] for start in range(len(block) - length + 1))
    return words


def curated_index():
    return {
        (course["id"], lesson["date"], lesson["start"]): lesson
        for course in load_json(CURATED_NOTES)["courses"]
        for lesson in course["lessons"] + course["pending"]
    }


def curated_for(lesson, curated):
    return curated.get((annotations.COURSE_KEYS[course_id(lesson) - 1], lesson["date"], lesson["start"][:5]), {})


def add_curated_cards(data, lesson, segments):
    if not lesson or data["status"] or not data["rows"]:
        return
    row_strings = [row_text(segments, row) for row in data["rows"]]
    row_terms = [terms(text) for text in row_strings]
    existing = data["items"]
    for concept in lesson.get("concepts", []):
        phrase = concept["name"]
        title_terms = terms(phrase)
        summary_terms = terms(concept["summary"])
        detail_terms = terms(concept["detail"])
        scores = []
        for index, text in enumerate(row_strings):
            score = (
                12 * (phrase.lower() in text.lower()) +
                4 * len(row_terms[index] & title_terms) +
                2 * len(row_terms[index] & summary_terms) +
                len(row_terms[index] & detail_terms)
            )
            scores.append(score)
        if not scores or max(scores) < 13:
            data.setdefault("related", []).append(concept)
            continue
        line = max(range(len(scores)), key=scores.__getitem__)
        text = row_strings[line]
        match_terms = sorted(row_terms[line] & (title_terms | summary_terms | detail_terms), key=lambda term: (-len(term), term))
        needle = phrase if phrase.lower() in text.lower() else next((term for term in match_terms if term.lower() in text.lower()), "")
        if not needle:
            data.setdefault("related", []).append(concept)
            continue
        start = text.lower().find(needle.lower())
        quote = text[max(0, start - 9):start + len(needle) + 11].strip()
        english = concept.get("english", {})
        existing.append({
            "line": line, "quote": quote, "kind": "知识点",
            "title": phrase, "detail": concept["summary"] + "\n" + concept["detail"],
            "english": english.get("term", ""),
            "english_summary": english.get("summary", ""),
            "check": "", "provenance": "课程复习详解",
        })
    data["items"] = sorted(existing, key=lambda item: (item["line"], KINDS.index(item["kind"])))


def add_reviewed_cards(data, reviewed, segments):
    for item in reviewed:
        matches = [
            line for line, row in enumerate(data["rows"])
            if item["quote"] in row_text(segments, row)
        ]
        if len(matches) != 1:
            raise ValueError(f"人工批注引文匹配 {len(matches)} 次：{item['title']}")
        line = matches[0]
        subject = terms(item["title"])
        title = item["title"].casefold()
        data["items"] = [
            existing for existing in data["items"]
            if not (
                existing["kind"] == item["kind"]
                and abs(existing["line"] - line) <= 2
                and (
                    existing["quote"] == item["quote"]
                    or len(subject & terms(existing["title"])) >= 2
                    or title.startswith(existing["title"].casefold() + " ")
                )
            )
        ]
        data["items"].append({**item, "line": line, "provenance": "已对照课堂转写复核"})
    data["items"].sort(key=lambda item: (item["line"], KINDS.index(item["kind"])))


def curated_cues(data, lesson, segments):
    cues = defaultdict(list)
    if data["status"] or not data["rows"]:
        return cues
    intervals = [(segments[start]["start"], segments[end - 1]["end"]) for start, end in data["rows"]]
    for item in lesson.get("mastery", []) + lesson.get("annotations", []):
        hours, minutes, seconds = map(int, item["time"].split(":"))
        timestamp = hours * 3600 + minutes * 60 + seconds
        line = min(
            range(len(intervals)),
            key=lambda index: max(intervals[index][0] - timestamp, timestamp - intervals[index][1], 0),
        )
        cues[line].append((item["time"], item.get("kind", "复习重点"), item["text"]))
    return cues


def clean_extracted(data):
    for item in data["items"]:
        for field in ("title", "detail", "check"):
            text = re.sub(r"(?<=数据库专家)Code\b|\bCode(?=是关系模型)", "Codd", item[field])
            for spelling, term in TECHNICAL_TERMS.items():
                text = text.replace(spelling, term)
            item[field] = text
        if len(item["check"]) < 6:
            item["check"] = ""
    data["items"] = [
        item for item in data["items"]
        if not NON_CONTENT.search(item["title"])
    ]


def source_frame(item, rows, segments):
    if "figure_time" in item:
        return item["figure_time"]
    start, end = rows[item["line"]]
    matching = next(
        (segment for segment in segments[start:end] if item["quote"] in segment["text"]),
        None,
    )
    if matching:
        text = matching["text"]
        fraction = (text.index(item["quote"]) + len(item["quote"]) / 2) / len(text)
        return matching["start"] + fraction * (matching["end"] - matching["start"])
    return (segments[start]["start"] + segments[end - 1]["end"]) / 2


def figure_path(output, lesson, item, position):
    evidence = hashlib.sha256(item["quote"].encode("utf-8")).hexdigest()[:10]
    return output / "figures" / lesson["id"] / f"{int(position)}-{evidence}.jpg"


def frame_jobs(prepared, output):
    for lesson, data, transcript in prepared:
        if not transcript:
            continue
        for item in data["items"]:
            if item["kind"] != "例图":
                continue
            position = source_frame(item, data["rows"], transcript["segments"])
            yield lesson, position, figure_path(output, lesson, item, position)


def capture(job):
    lesson, position, target = job
    if target.is_file() and target.stat().st_size > 1024:
        return True
    screens = [source for source in lesson.get("sources", []) if source["track"] == "Video1_html5_api"]
    for source in screens:
        url = urlsplit(source["url"])
        if url.scheme != "https" or not (url.hostname or "").endswith(".smartclass.cn"):
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_suffix(".tmp.jpg")
        try:
            result = subprocess.run(
                [
                    "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                    "-rw_timeout", "5000000", "-ss", f"{position:.2f}", "-i", source["url"],
                    "-map", "0:v:0", "-frames:v", "1", "-vf", "scale=1000:-2",
                    "-q:v", "3", str(temporary),
                ],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20,
            )
            if result.returncode == 0 and temporary.is_file() and temporary.stat().st_size > 1024:
                temporary.replace(target)
                return True
        except subprocess.TimeoutExpired:
            continue
        finally:
            temporary.unlink(missing_ok=True)
    return False


def render_card(item, number, data, segments, lesson, output):
    line = item["line"]
    start, end = data["rows"][line]
    figure = ""
    if item["kind"] == "例图":
        position = source_frame(item, data["rows"], segments)
        destination = figure_path(output, lesson, item, position)
        if destination.is_file():
            source = "../" + destination.relative_to(output).as_posix()
            caption = (
                "已对照原录播课件画面。"
                if "figure_time" in item
                else "原录播课件轨近似取帧。涉及切页或动画时，以原片为准。"
            )
            figure = f"""<figure>
              <a href="{source}"><img loading="lazy" src="{source}" alt="{esc(item['title'])}附近的录播课件画面"></a>
              <figcaption>{stamp(position)} · {caption}</figcaption>
            </figure>"""
        else:
            figure = '<p class="note-line">这一处没有可用的课件轨截图，可按时间点回看原录播。</p>'
    emphasis = EMPHASIS_LABEL if annotations.EMPHASIS.search(row_text(segments, data["rows"][line])) else ""
    check = f'<p class="note-line"><strong>回看要核对</strong> {esc(item["check"])}</p>' if item["check"] else ""
    english = f'<p lang="en"><strong>{esc(item["english"])}</strong><br>{esc(item["english_summary"])}</p>' if item.get("english") else ""
    details = "".join(f"<p>{esc(part)}</p>" for part in item["detail"].splitlines() if part.strip())
    provenance = f'<p class="note-line">{esc(item["provenance"])}</p>' if item.get("provenance") else ""
    return f"""<details class="annotation" id="item-{number}" data-kind="{esc(item['kind'])}">
      <summary><span class="badge">{esc(item['kind'])}</span> <strong>{esc(item['title'])}</strong>
      <time>{stamp(segments[start]['start'])}</time></summary>
      <div class="annotation-body">
      {emphasis}
      {provenance}{details}{english}
      {check}
      {figure}
      <blockquote>「{esc(item['quote'])}」</blockquote>
      <a href="#line-{line}">跳到原文 {stamp(segments[start]['start'])}–{stamp(segments[end - 1]['end'])}</a>
      </div>
    </details>"""


EMPHASIS_LABEL = '<p class="note-line">同段原文含教师强调用语，具体范围见原文。</p>'


def render_transcript(data, segments):
    notes = defaultdict(list)
    for number, item in enumerate(data["items"], 1):
        notes[item["line"]].append((number, item))
    rows = []
    cue_count = 0
    for line, (start, end) in enumerate(data["rows"]):
        text = row_text(segments, (start, end))
        marks = [item["quote"] for _, item in notes[line]]
        matcher = re.compile("|".join(re.escape(mark) for mark in sorted(set(marks), key=len, reverse=True))) if marks else None
        if matcher:
            parts = []
            cursor = 0
            for match in matcher.finditer(text):
                parts.extend((esc(text[cursor:match.start()]), f"<mark>{esc(match[0])}</mark>"))
                cursor = match.end()
            parts.append(esc(text[cursor:]))
            display = "".join(parts)
        else:
            display = esc(text)
        labels = "".join(
            f'<a class="badge" href="#item-{number}">{esc(item["kind"])} · {esc(item["title"])}</a> '
            for number, item in notes[line]
        )
        if not data["status"]:
            covered = {item["kind"] for _, item in notes[line]}
            for cue, pattern in CUE_PATTERNS.items():
                found = pattern.search(text)
                if found and (cue == "教师强调" or cue[:2] not in covered):
                    cue_count += 1
                    labels += f'<span class="badge cue" title="原文关键词线索">{cue}</span> '
        review = "".join(
            f'<li><time>{esc(timestamp)}</time> <strong>{esc(kind)}</strong> {esc(brief(text))}</li>'
            for timestamp, kind, text in data.get("cues", {}).get(line, [])
        )
        rows.append(f"""<div class="transcript-row" id="line-{line}">
          <time>{stamp(segments[start]['start'])}–{stamp(segments[end - 1]['end'])}</time>
          <div>{f'<p class="tags">{labels}</p>' if labels else ''}<p>{display}</p></div>
          {f'<ul class="review-cues">{review}</ul>' if review else ''}
        </div>""")
    return f"""<details class="transcript" id="transcript">
      <summary>原始转写全文 <span>{len(segments)} 段 · {cue_count} 处原文提示</span></summary>
      <div class="transcript-body">{''.join(rows)}</div>
    </details>"""


def render_cue_index(cues):
    links = "".join(
        f'<li><a href="#line-{line}"><time>{esc(timestamp)}</time></a> '
        f'<strong>{esc(kind)}</strong> {esc(text)}</li>'
        for line, items in sorted(cues.items())
        for timestamp, kind, text in items
    )
    if not links:
        return ""
    return f"""<details class="transcript">
      <summary>随课复习与回看清单</summary>
      <ul class="cue-index">{links}</ul>
    </details>"""


def render_related(concepts):
    if not concepts:
        return ""
    concepts_html = []
    for concept in concepts:
        english = concept.get("english", {})
        bilingual = (
            f'<p lang="en"><strong>{esc(english["term"])}</strong> {esc(english["summary"])}</p>'
            if english.get("term") else ""
        )
        concepts_html.append(
            f'<li><strong>{esc(concept["name"])}</strong> {esc(concept["summary"])} {esc(concept["detail"])}{bilingual}</li>'
        )
    return f"""<details class="transcript">
      <summary>本课相关复习资料</summary>
      <ul class="cue-index">{''.join(concepts_html)}</ul>
    </details>"""


def render_lesson(lesson, data, transcript, output):
    segments = transcript["segments"]
    totals = counts([data])
    lesson_link = esc(lesson["id"])
    source_link = f"../originals/{lesson_link}.txt"
    text_link = f'<a href="{source_link}">打开原始 TXT</a>'
    json_link = f'<a href="../guides/{lesson_link}.json">批注数据</a>'
    info = f'<p class="meta">{esc(lesson["course"])} · {lesson_time(lesson)}</p>'
    status = f'<p class="status">{esc(data["status"])}</p>' if data["status"] else ""
    if not status and data.get("reviewed_windows", 0) != data.get("total_windows"):
        status = '<p class="status">部分时段的自动提取尚待补核。原文和已有学习提示仍可查阅。</p>'
    content = [
        f'{info}<h1>{esc(data["title"])}</h1>',
        f'<p class="meta links">{text_link}{json_link}<a href="#transcript">定位原始转写</a></p>',
        status,
    ]
    if data["items"]:
        filters = '<button type="button" data-filter="all" aria-pressed="true">全部</button>'
        filters += "".join(
            f'<button type="button" data-filter="{kind}" aria-pressed="false">{kind} {totals[kind]}</button>'
            for kind in KINDS if totals[kind]
        )
        content.extend((
            '<section aria-labelledby="annotation-heading">',
            '<h2 id="annotation-heading">时间轴批注</h2>',
            f'<div class="filters" aria-label="筛选批注">{filters}</div>',
            *(
                render_card(item, number, data, segments, lesson, output)
                for number, item in enumerate(data["items"], 1)
            ),
            "</section>",
        ))
    content.append(render_cue_index(data["cues"]))
    content.append(render_related(data.get("related", [])))
    content.append(render_transcript(data, segments))
    return page(data["title"], "\n".join(content), subpage=True)


def course_id(lesson):
    return next(
        index for index, course in enumerate(annotations.COURSES, 1)
        if lesson["course"].startswith(course)
    )


def lesson_entry(lesson, data, transcript):
    if transcript:
        subtitle = data["status"] or count_text(counts([data]))
        title = f'<a href="lessons/{esc(lesson["id"])}.html">{esc(data["title"])}</a>'
    else:
        subtitle = data["status"]
        title = "待补录播资料"
    return f"""<li><time>{lesson_time(lesson)}</time><div><strong>{title}</strong>
      <small>{esc(subtitle)}</small></div></li>"""


def render_index(manifest, prepared, captured):
    valid = [(lesson, data, transcript) for lesson, data, transcript in prepared if data["items"]]
    totals = counts([data for _, data, _ in valid])
    source_count = sum(transcript is not None for _, _, transcript in prepared)
    available = sum(bool(data["items"]) for _, data, _ in prepared)
    flagged = sum(bool(data["status"]) and transcript is not None for _, data, transcript in prepared)
    through = esc(manifest["through"])
    coverage = f"{available} 节有详解 · {source_count} 份原始转写 · {len(prepared)} 节录播清单"
    reviewed_windows = sum(data.get("reviewed_windows", 0) for _, data, _ in prepared)
    all_windows = sum(data.get("total_windows", 0) for _, data, _ in prepared)
    course_links = "".join(
        f'<a href="#course-{index}">{name}</a>'
        for index, name in enumerate(annotations.COURSES, 1)
    )
    linked = [
        f'<p class="meta">课堂录播 · 截至 {through}</p>',
        '<h1>原始转写批注</h1>',
        f'<p>{coverage}<br>{count_text(totals)} · {captured} 张录播课件截图</p>',
        f'<p class="note-line">{flagged} 份转写有音轨问题，{len(prepared) - source_count} 节无原始转写。'
        '引文和时间点取自语音转写，术语和公式可结合原片核对。</p>',
        (f'<p class="status">已处理 {reviewed_windows} / {all_windows} 个转写时段。</p>'
         if reviewed_windows < all_windows else ''),
        f'<nav class="course-links" aria-label="课程">{course_links}</nav>',
    ]
    for index, name in enumerate(annotations.COURSES, 1):
        entries = [entry for entry in prepared if course_id(entry[0]) == index]
        marked = [entry for entry in entries if entry[2]]
        pending = [entry for entry in entries if not entry[2]]
        linked.extend((
            f'<section id="course-{index}"><h2>{esc(name)}</h2>',
            f'<p class="meta">{len(marked)} 份转写 · {count_text(counts([data for _, data, _ in marked]))}</p>',
            '<ul class="lesson-list">',
            *(lesson_entry(*entry) for entry in marked),
            "</ul>",
        ))
        if pending:
            linked.extend((
                f'<details class="transcript"><summary>无原始转写的课次 <span>{len(pending)} 节</span></summary>',
                '<ul class="lesson-list">',
                *(lesson_entry(*entry) for entry in pending),
                '</ul></details>',
            ))
        linked.append("</section>")
    return page("课程索引", "\n".join(linked))


def prepare(manifest, work, output):
    curated = curated_index()
    verified = load_json(REVIEWED_NOTES)
    for lesson in sorted(manifest["lessons"], key=lambda lesson: (lesson["date"], lesson["start"])):
        reviewed = curated_for(lesson, curated)
        filename = f"{lesson['id']}.json"
        source = work / "transcripts" / filename
        sidecar = output / "annotations" / filename
        supplement = output / "supplements" / filename
        if not source.is_file():
            status = work / "speech-checks" / filename
            pending = reviewed.get("status") or (load_json(status)["status"] if status.is_file() else "未取得可转写音轨")
            yield lesson, {"status": pending, "items": []}, None
            continue
        transcript = load_json(source)
        if sidecar.is_file():
            data = load_json(sidecar)
            if data["sha256"] != hashlib.sha256(source.read_bytes()).hexdigest():
                raise ValueError(f"转写已修改，需重做批注：{filename}")
            if supplement.is_file():
                extra = load_json(supplement)
                if extra["sha256"] == data["sha256"]:
                    existing = {(item["kind"], item["title"]) for item in data["items"]}
                    for item in extra["items"]:
                        identifier = item["kind"], item["title"]
                        if identifier not in existing:
                            data["items"].append(item)
                            existing.add(identifier)
        else:
            data = {
                "title": reviewed.get("title", "原始转写"), "status": reviewed.get("status", ""),
                "rows": annotations.transcript_rows(transcript["segments"]), "items": [],
            }
            if not data["status"]:
                segments = transcript["segments"]
                texts = [row_text(segments, row) for row in data["rows"]]
                data["total_windows"] = len(list(annotations.partitions(
                    annotations.transcript_lines(segments, data["rows"], texts)
                )))
        data["title"] = reviewed.get("title", data["title"])
        clean_extracted(data)
        add_curated_cards(data, reviewed, transcript["segments"])
        add_reviewed_cards(data, verified.get(lesson["id"], []), transcript["segments"])
        data["cues"] = curated_cues(data, reviewed, transcript["segments"])
        yield lesson, data, transcript


def main():
    parser = argparse.ArgumentParser(description="导出可离线打开的原始转写批注和录播课件截图")
    parser.add_argument("--work", type=Path, default=annotations.WORK)
    parser.add_argument("--output", type=Path, default=annotations.WORK / "annotated")
    parser.add_argument("--capture-figures", action="store_true")
    parser.add_argument("--capture-workers", type=int, default=6)
    args = parser.parse_args()
    manifest = load_json(args.work / "manifest.json")
    prepared = list(prepare(manifest, args.work, args.output))
    jobs = list({job[2]: job for job in frame_jobs(prepared, args.output)}.values())
    if args.capture_figures:
        if not shutil.which("ffmpeg"):
            parser.error("生成课件截图需要 FFmpeg")
        with ThreadPoolExecutor(max_workers=args.capture_workers) as pool:
            captured = sum(pool.map(capture, jobs))
    else:
        captured = sum(target.is_file() for _, _, target in jobs)
    pages = args.output / "lessons"
    pages.mkdir(parents=True, exist_ok=True)
    originals = args.output / "originals"
    originals.mkdir(parents=True, exist_ok=True)
    for lesson, data, transcript in prepared:
        if transcript:
            lesson_id = lesson["id"]
            original = args.work / "transcripts" / f"{lesson_id}.txt"
            if original.is_file():
                shutil.copyfile(original, originals / original.name)
            else:
                lines = [
                    f"[{stamp(segment['start'])}] {segment['text']}"
                    for segment in transcript["segments"]
                ]
                (originals / original.name).write_text("\n".join(lines), encoding="utf-8")
            content = render_lesson(lesson, data, transcript, args.output)
            (pages / f"{lesson_id}.html").write_text(content, encoding="utf-8")
            annotations.save(args.output / "guides" / f"{lesson_id}.json", data)
    shutil.copyfile(SCRIPT_DIRECTORY / "classroom-transcript-reader.css", args.output / "reader.css")
    (args.output / "reader.js").write_text(SCRIPT.strip() + "\n", encoding="utf-8")
    (args.output / "index.html").write_text(
        render_index(manifest, prepared, captured), encoding="utf-8"
    )
    print(f"导出 {len(prepared)} 节，{count_text(counts([data for _, data, _ in prepared]))}，课件截图 {captured}/{len(jobs)}")


if __name__ == "__main__":
    main()
