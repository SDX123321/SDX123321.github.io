from pathlib import Path
from sys import argv

legacy, checkout = map(Path, argv[1:])


def insert(path, anchor, replacement):
    target = checkout / path
    text = target.read_text(encoding="utf-8")
    if replacement in text:
        return
    if text.count(anchor) != 1:
        raise ValueError(f"{path}: missing or ambiguous site integration anchor")
    target.write_text(text.replace(anchor, replacement), encoding="utf-8")


community = checkout / "src/features/oracle-community"
community.mkdir(parents=True)
for path in (
    "src/composables/useAuth.ts",
    "src/features/account/AccountWidget.vue",
    "src/features/comments/CommentSection.vue",
    "src/styles/community.css",
):
    original = legacy / path
    text = original.read_text(encoding="utf-8").replace("../../composables/useAuth", "./useAuth")
    if original.name == "CommentSection.vue":
        text = text.replace("onBeforeUnmount, onMounted, ref", "onBeforeUnmount, ref")
        text = text.replace("init: RequestInit", "init: Parameters<typeof fetch>[1]")
    (community / original.name).write_text(text, encoding="utf-8")

app = "src/App.vue"
native_community = "features/annotation/CommunityPanel.vue" in (
    checkout / "src/views/CourseView.vue"
).read_text(encoding="utf-8")
if native_community:
    old_auth = community / "useAuth.ts"
    error_helpers = old_auth.read_text(encoding="utf-8").split("export class ApiError", 1)[1]
    error_type = "export class ApiError" + error_helpers.split("const user =", 1)[0]
    error_messages = "export function apiErrorMessage" + error_helpers.split(
        "export function apiErrorMessage", 1
    )[1]
    old_auth.write_text(
        "import { storeToRefs } from 'pinia'\n"
        "import { useAuthStore } from '../../stores/auth'\n\n"
        + error_type
        + "export function useAuth() {\n"
        "  const auth = useAuthStore()\n"
        "  return { user: storeToRefs(auth).user, openAccountPanel: () => { auth.accountOpen = true } }\n"
        "}\n\n"
        + error_messages,
        encoding="utf-8",
    )
    (community / "AccountWidget.vue").unlink()
insert(
    app,
    "import { RouterView }",
    (
        "" if native_community else "import AccountWidget from './features/oracle-community/AccountWidget.vue'\n"
    )
    + "import './features/oracle-community/community.css'\nimport { RouterView }",
)
if not native_community:
    insert(
        app,
        '  <TurnstileGate v-else @verified="handleVerified" />',
        '  <TurnstileGate v-else @verified="handleVerified" />\n  <AccountWidget v-if="verified" />',
    )

for view, anchor, tag in (
    ("CourseView", "    </main>\n\n    <button", '<CommentSection :page-path="$route.path" heading="课程讨论" />'),
    ("GaokaoView", "    </main>\n", '<CommentSection :page-path="route.path" heading="真题讨论" />'),
    ("HomeView", "    </main>\n", '<CommentSection page-path="/" heading="留言与反馈" />'),
):
    path = f"src/views/{view}.vue"
    if native_community and view == "CourseView":
        anchor = "    </main>\n"
        tag = (
            '<details v-if="course.id === \'machine-learning\'">\n'
            "        <summary>历史课程讨论</summary>\n"
            '        <CommentSection page-path="/courses/machine-learning" heading="机器学习课程讨论" />\n'
            "      </details>"
        )
    insert(
        path,
        '<script setup lang="ts">\n',
        '<script setup lang="ts">\n'
        "import CommentSection from '../features/oracle-community/CommentSection.vue'\n",
    )
    insert(path, anchor, f"      {tag}\n{anchor}")
