# 课堂舞台 LessonStage

一个帮老师制作中文互动课件的 Codex Skill。把最难讲的一步演给学生看，让他们在同一张图上动手试，再换个条件，看看能否自己做出来。

**[下载两节互动样课](https://github.com/fanjianyi37-gif/lesson-stage/releases/latest/download/lesson-stage-demo.zip)**　·　[下载安装包](https://github.com/fanjianyi37-gif/lesson-stage/releases/latest/download/lesson-stage.zip)　·　[查看技能说明](skills/lesson-stage/SKILL.md)

## 在 Codex 里安装

把下面这一行发到 Codex 对话框。

```text
请用 $skill-installer 安装 https://github.com/fanjianyi37-gif/lesson-stage/tree/main/skills/lesson-stage
```

安装后重启 Codex，新开对话试试这段请求。把年级、时长和难点换成你的课，也可以附上原课件。

```text
用 $lesson-stage 给六年级做一节 15 分钟的互动课，讲“为什么影子会变大”。
先让学生猜，再让他们拖动光源，固定物体和白幕，观察影子的大小。
演示一次容易犯的错，最后换个条件让学生独立判断。
请交付能离线打开的 HTML、可修改的源稿和一张学生练习单。
```

## 先看一节课怎么用

[下载样课 ZIP](https://github.com/fanjianyi37-gif/lesson-stage/releases/latest/download/lesson-stage-demo.zip) 并解压，用电脑上的 Chrome 或 Edge 打开 HTML 就能试。播放样课无需安装 Codex、Python 或 Node.js。

| 老师演给学生看 | 学生换个条件自己改 |
| --- | --- |
| [![第 10 页，逐步标出字号按钮与题字变化](docs/guide.jpg)](docs/guide.jpg) | [![第 11 页，实操区可以选图层、调字号、对照原稿](docs/practice.jpg)](docs/practice.jpg) |
| 《画面会说话》第 10 页。按右方向键到第 3 步，看看字号减半时，按钮和画面怎样对应。点图可以放大。 | 第 11 页把要求换成“缩小四分之一”。选「题字」，调字号，对照原稿再切回来，点「检查我的改稿」。 |

- **《画面会说话》** 还有一台能拆开的放映机。到第 4 页按右方向键，在支持 WebGL 2 的设备上试着拖动模型。图形能力受限或启用减弱动态时可看固定视图。另附一份独立的学生资料。
- **《读懂柱状图》** 先猜两班人数是否相差一倍。到第 2 页把纵轴起点从 44 拖到 0，看看柱子的高度比变了多少，人数有没有变。第 3 页换一组借书数据再判断。
- **放映时** 用 ← 和 → 逐步前后走。按 T 收放侧栏，F 全屏，Esc 退出放大图或资料。老师可用侧栏直接跳到练习。

## 手动安装与制作环境

- **手动安装**　解压 [lesson-stage.zip](https://github.com/fanjianyi37-gif/lesson-stage/releases/latest/download/lesson-stage.zip)，将包含 `SKILL.md`、`agents`、`assets`、`references` 和 `scripts` 的整个 `lesson-stage` 文件夹放进 `~/.codex/skills/`。自定义了 `CODEX_HOME` 时放进其下的 `skills/`。确认最终路径为 `skills/lesson-stage/SKILL.md`，避免文件夹重复嵌套。已有同名副本时请先备份自己的修改。
- **生成课件**　基础投影使用 Python 3，建议 3.9 或以上。生成配套学生资料和备课工作台还需 Node.js 18 或以上。自动化浏览器检查另需 Playwright 与 Chromium 或 Chrome。仅运行可信来源的课件和脚本。
- **查看源码**　[画面会说话](skills/lesson-stage/assets/example) 与 [读懂柱状图](skills/lesson-stage/assets/statistics) 里的 `lesson.html` 是源稿片段。想从头构建请按 [制作说明](skills/lesson-stage/references/production.md) 操作。需要新教具或特殊互动时，可为本课编写相应的图形和脚本。

## 选用教学方法

按学生遇到的困难选画面。讲结构时用[导图和分层演示](skills/lesson-stage/references/teaching.md)，讲操作时用[真实截图与分步标注](skills/lesson-stage/references/guide.md)，需要学生做出判断时参考 [44 种课堂交互](skills/lesson-stage/references/interactions.md)。长提示词、文档和作业可以放进[独立学生资料](skills/lesson-stage/references/resources.md)。

课堂舞台独立实现，安装和使用无需原参考课程。详见[使用说明](LICENSE)、[第三方声明](THIRD_PARTY_NOTICES.md)和[教学研究出处](skills/lesson-stage/references/source-lab.md)。
