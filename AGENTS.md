# AGENTS.md

## Project Overview

"期末复习笔记" is a Vue 3 + TypeScript + Vite study platform backed by a Rust (axum + sqlx) API. The production frontend runs at `https://stu.zzzzcx.com` (deployed on Oracle VPS from `main`). Course pages are SPA routes such as `/courses/database`, `/courses/software-engineering`, etc.

## Commands

- Install: `npm ci --legacy-peer-deps` (project uses npm and commits `package-lock.json`)
- Dev: `npm run dev` (Vite dev server, proxies `/api` to `127.0.0.1:8787`)
- Quality gates: `npm run typecheck && npm run lint && npm test && npm run build`
- API server: `npm run api` (runs Rust `exam-review-api` on port 8787)

## Frontend Architecture

- Entry: `src/main.ts` mounts `src/App.vue` with Pinia and Vue Router (`src/router/index.ts`).
- Global styles: `src/styles/app.css`, `src/styles/ember.css`, plus the ordered course override layers `course-modern.css` and `course-software-modern.css` (loaded last so legacy per-course rules cannot override shared UI).
- Course shell: `src/views/CourseView.vue` renders:
  - Sidebar navigation from `course.nav` (supports two-level `children`, keyword filter, active-section tracking and fast programmatic anchor scrolling).
  - Top frosted bar holding breadcrumbs, annotation (`CommunityPanel`) and aligned login/theme controls.
  - Course content from `loadCourseContent(courseId)` in `src/data/course-content.ts`, enhanced on mount by `src/lib/enhanceCourseHtml.ts`:
    - Strips legacy inline `onclick`/`onchange` attributes (delegated handlers live in `CourseView.vue`).
    - Adds anchor IDs to headings and builds `code-block` wrappers with syntax highlighting via `src/lib/codeHighlight.ts` (SQL, Java, relational algebra).
    - Structures worked examples into wide-screen two-column stem / solution panes (`.db-entry-grid`, `.example-split`, `.se-split-layout`).
  - Math: rendered locally with KaTeX (`src/lib/renderLatex.ts`); avoid external MathJax scripts.
  - OS simulator buttons and DSP flow graphs: handled by `src/lib/courseSimulators.ts` (no dynamic `<script>` injection).
- Course loading & caching: `course-content.ts` caches course data in memory, injects per-course CSS into `<head>` before global overrides, and supports lazy mounting of heavy appendices (`initialHtml` + `appendixHtml` for software-engineering's 292-page ledger).

## Content and Data Conventions

- Course HTML sources live in `src/content/<id>.html` (`?raw` imported). Preserve `<!-- REPLAY_LINK -->`, `<!-- REPLAY_TOPICS:<chapter> -->` and `<!-- REPLAY_FIGURE:<id> -->` markers.
- Navigation data lives in `src/data/course-nav.ts` (`COURSE_NAV`); `src/data/courses.ts` holds course cards and descriptions.
- Classroom replay notes are split per course in `src/data/replay-notes/*.json` and per-course concept figures in `src/data/replay-figures/*.ts`, loaded lazily by `src/data/classroom-replay-content.ts`.
- Quizzes use `.quiz-container` (`data-correct`, `data-explain`), `.quiz-q`, `.quiz-options label input[type="radio"]`, `.quiz-btn` and `.quiz-result`. Add quiz-enabled course IDs to `handleQuizActionCapture` in `CourseView.vue`.
- Protected textbook PDFs are served via `/courses/...pdf` and must be accessed with `openProtectedAttachment` (`src/lib/attachmentAccess.ts`); do not delete or link the PDFs in `courses/` directly.
- Offline gaokao extraction datasets live in `datasets/gaokao/` (scripts in `scripts/` read/write them there). `src/data/` holds runtime data only.

## Deployment and Git

- Oracle deployment: push to `origin/main`, then `oracle-vps` runs `deploy/oracle-site-deploy.sh` via the post-merge hook. The host also applies `~/site-deploy/workspace.patch` and `deploy/oracle-site-community.py` (keep the `CourseView.vue` anchors `import` block start and `    </main>\n` intact for that script).
- Public verification: `/deployment-revision.txt` and `/api/health` (not `/health`).
- Commit changes locally by default; do not push unless explicitly requested.
