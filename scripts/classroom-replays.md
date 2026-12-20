# 课堂录播笔记

适用学期为 2026–2027 学年第一学期。采集范围是南邮录播平台「与我相关」下的计算机图形学、数据库应用、软件工程（双语）、数字图像处理和机器学习。

## 采集与转写

在仓库根目录运行下面的命令。首次采集会打开专用的 Chrome 窗口。通过学校登录页登录，然后进入「录播课堂」。`--through` 按南京当地日期填写。

```powershell
node scripts/collect-classroom-replays.mjs --through 2026-12-03
uv venv --python 3.12 tmp/classroom-runtime
uv pip install --python tmp/classroom-runtime/Scripts/python.exe faster-whisper nvidia-cublas-cu12 nvidia-cudnn-cu12
& tmp/classroom-runtime/Scripts/python.exe scripts/classroom-replays.py audio
& tmp/classroom-runtime/Scripts/python.exe scripts/classroom-replays.py transcribe
```

FFmpeg 和 FFprobe 需在命令搜索路径中。无可用 CUDA 时用 `transcribe --device cpu`。有现成清单时可直接续跑。转写按课次保存到 `tmp/classroom-replays/transcripts/`，包括时间戳 JSON 和纯文本。

## 整理与更新网站

在本机启动 Ollama。笔记生成仅把转写文字交给本机的模型。可通过 `--notes-model` 指定已下载的其他模型。

```powershell
ollama pull qwen3:4b
& tmp/classroom-runtime/Scripts/python.exe scripts/classroom-replays.py summarize
& tmp/classroom-runtime/Scripts/python.exe scripts/classroom-replays.py export
npm run build
```

`--course graphics|database|software|image|machine-learning` 可缩小音频提取、转写或整理范围。音频、转写和笔记分阶段续跑，并跳过各自已有的输出。`transcribe --retry-no-speech` 可重新检查曾识别不出课堂语音的课次。给 `summarize` 加上 `--publish-progress` 可在新笔记生成后更新网站文件。清单、源地址、完整音频和逐字稿保存在本地工作目录。网站的「课堂录播笔记」入口提供各课次的掌握项、回看标注和五份 Markdown 文档，进度以实际产物为准。

抽查时用单节录播时间戳定位。公式、术语和教师明确强调的内容应结合录播核对，再修改本地 `notes/` 对应 JSON 并重新导出。

逐课知识点维护在 `scripts/classroom-replay-topics.json`，按课程、开课日期和开始时间关联录播。首项是期末复习页的章节锚点，其余各项为知识点名称和简释。展开说明维护在 `scripts/classroom-replay-details.json`。计算机图形学、软件工程和数字图像处理的英文术语与简释维护在 `scripts/classroom-replay-english.json`。展开说明和英文内容均按课程和知识点名称关联。修改后重新执行 `export`，即可更新课堂录播页、期末复习页和下载文档。
