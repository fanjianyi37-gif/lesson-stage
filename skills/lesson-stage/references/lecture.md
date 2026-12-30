# 视觉与互动实作

## 原课观察，按学生要看懂的关系选参照

在本机离线 Chromium、1280×720、目录展开、正常动画下，打开原文件并逐次按 → 到下一状态。下列值为可见元素边界与 CSS 字号乘画布缩放的约数，单位为 CSS 像素，不能当通用母版。目录宽度、字体授权与能否看清投影要另核。

- **需要跟着做，第一关 #p24。** 先看 [带做页](guide.md)。当前行与同一幅截图上的框紧密对应。旧动作退成索引，下一步标题等到老师推进才出现。需要找位置时先问、再指、再撤框。位置判断用整图配局部，操作有真实结果时再换图。把讲过哪里、预览哪节、当前是哪一页分别做出来，见 [导航](navigation.md)。
- **需要任选步骤看图，第一关 #p5。** 正文约 968 宽，左边动作列 293，右边图位 639。标题约 37、当前动作 25、说明 17。切换注册、登录、开始记录，只有当前项展开，黄色竖线和动作编号领读。真实界面图高保持 337，宽随内容为 387、347、576，标注跟随图内按钮。动作列约 600 ms 收展，图约 350 ms 淡入、450 ms 位移。收目录后尺寸会变。不可让左边高亮而右边一直不变。
- **需要懂空间，第四关 #p16。** 正文宽约 965。标题 38、字重 800，暖白中只挑“怎么拍”用黄 #ffc200。标题 → 左侧划去含糊指令 → 下方补清晰要求，同时出现摄影机和主体 → 右侧正侧背取景和底部结论。三部分约宽 265、515、139，余为间隔。旧句留在原位，已出现的图形不被新内容挤走。轨道用双椭圆、短枕木、锥光和主体落影建立深度，相机按远近缩放至 0.62–1 倍并在人物前后换层。源码 assets/v14.js 的 cam13 是 SVG、图片和轨迹计算，9 秒一圈。四个运镜词是标签，三张图是预制取景，均不等于现场相机控制。
- **需要看到一句话好在哪，第四关 #p18。** 标题与 #p16 同位置。先出现短句和四个红色缺项，再展示具体句，最后归纳五问。两块文字均约 398×213，间隔 19，正文约 21。小注直接贴着所解释的词。两页的揭示约 450 ms 渐显并平移。不能拿五个预填输入框替代发现缺项这一步。
- **需要读完整范文，第三关下 #p40。** 浅纸底、左侧红印与约 34 的书写体标题，右边约 617×244 纸页放约 18 的正文，正文区只留一个小的“抄录”。可以借鉴其主次，投影上字小或文长时另给可读全文。不要求每页都用黑底、轨道或三维。

原件另有一条值得学的变化。第一关用大面积黄色切到实操，第三关下保留卷轴与笔触，第四关用镜头远近讲方位，第七关用可抓取的立体物体引出响应。先看 [开场与动效实测](motion.md)。这些是不同题材的整套选择，不要把每一种装饰同时贴到一页。

## 先看原件，再做独立的视觉设计

1. 找到本机课程副本时，用同一浏览器、视口、字体环境和目录状态打开。按页内步骤看。断网不可用的图、视频和字体单列。查顺序页与真实路由是否相同。用 [原课定位](source-lab.md) 和 [连续片段](sequences.md) 缩小范围。
2. 先遮住工具栏与文字，看能否辨出主角。记录大形的轮廓与占位、视线第二站、标题长度和重音、底色与留白。再读内容，把学生此刻必须辨认的细节画到足够大。关键物缺失就做原创 SVG、模型、实测截图或明确的示意图。不要用若干相同大小的卡片、图标或大段指令填空。
3. 用原画面比例做第一稿，构图随本题素材微调。投影下标题尽量一口气读完，一处词组有色。正文让给作品。深色上用暖白和少量金色，纸页用墨色与朱印，练习可翻到高明度底。红色用于当前错误、警示或印章。明暗关系在灰度下也要成立。导图与流程的连接必须能读出含义。局部说明放在视觉对象旁边。
4. 给关键动作写四帧。进入时看什么，动作中什么动与什么留住，停下后学生可以凭什么作答，回退时哪个答案应消失。等学生判断的画面不能自动越过。可点、可放大、真的可拖和预置图示要能分清。首屏的兴趣点可以有动感，讲解中的变化要有对应的变量。
5. 选最难的两帧和中间态实测。先按相同尺寸看原件与新作，再缩到四分之一，看谁最抢眼。内容或形状不同可以保留，视线被导航抢走、旧证据跳位、控件操作后对象没有变化就返修。用 [同屏对照和误操作检查](checks.md) 交叉核验。实测与设计推断分开写。

## 最短可运行路径

以下是本包独立实现的接口。K 是技能真实目录。将下段保存为 `本课源稿/lesson.html`。它只演一个判断，用于确认运行环境。把选题换成用户的课时，重画主物、重写决定和新题，不要给无关学科附加原演示道具。

```html
<section class="scene" id="equal" data-part="分数" data-label="比较两块纸" data-steps="2">
  <h2>都涂了<em>一半</em>，面积一样大吗？</h2>
  <div class="qm-body qm-split">
    <div class="qm-track" data-walk="sequence">
      <button data-go="equal/1"><b>先猜</b><small>甲、乙都涂了一半。涂色面积也相等吗？</small></button>
      <button data-go="equal/2"><b>沿线比较</b><small>两张纸都涂了 1/2。甲整张纸更大，所以涂色面积更大。</small></button>
    </div>
    <svg viewBox="0 0 600 300" width="100%" role="img" aria-label="等高的两张纸，长分别为四格和两格，各涂一半">
      <g fill="none" stroke="currentColor" stroke-width="3">
        <rect x="45" y="25" width="480" height="90"/>
        <rect x="45" y="185" width="240" height="90"/>
      </g>
      <g fill="var(--accent)">
        <rect x="45" y="25" width="240" height="90"/>
        <rect x="45" y="185" width="120" height="90"/>
      </g>
      <g fill="currentColor" font-size="26"><text x="0" y="78">甲</text><text x="0" y="238">乙</text></g>
      <g data-from="2" stroke="var(--warn)" stroke-width="5" fill="none">
        <path d="M165 15V290" stroke-dasharray="10 7"/>
        <rect x="165" y="20" width="120" height="100"/>
      </g>
    </svg>
  </div>
</section>
```

```sh
K="${CODEX_HOME:-$HOME/.codex}/skills/lesson-stage"
python3 "$K/scripts/build.py" "./本课源稿" "./课堂投影.html" --style lecture --title "两张纸"
# 全例附资料，需要 Node.js 18+。用浏览器打开生成的 HTML。
python3 "$K/scripts/build.py" "$K/assets/example" "./画面会说话.html" --style lecture --title "画面会说话"
```

只写当前项目必需的部分。`lesson.html` 写结构和分步，`skin.css` 写题目特有的构图，`lab.js` 写操作与反馈。课内资产写作 `{{asset:目录/图片.webp}}`。`resources.json` 选配。命令默认不覆盖。显式 `--style lecture` 启用新版舞台。仅用内置互动时无需写 JS。详见 [通用规则和 PPT 路径](production.md)。

已导出的独立 HTML 可以继续播放。重建旧源稿时，请更新技能目录路径和构建参数 `--style lecture`。如果 `lab.js` 或自定义工具直接调用了舞台接口，请使用 `window.LessonStage` 和 `window.LessonMarkedZoom`，再测试跳转、放大和返回。

## 用哪种构图与动作

示例定位见 [源稿](../assets/example/lesson.html)、[题材样式](../assets/example/skin.css) 和 [题材交互](../assets/example/lab.js)。这些 id 只为查阅示例。下列部件可选可组合，页面没有固定清单。视觉上不合适就直接画 SVG、Canvas、WebGL 或改 CSS。

|教学需要|标记及动作|最小验法|
|---|---|---|
|整套导航|顶层 `section.scene` 写唯一 `id`、`data-label`、`data-part`。相邻同名章节合并。首页可写 `data-brand`。`data-term` 是脚下术语，`data-term-at="3"` 指到第三步才见，`data-tag` 改前缀|目录不泄题，T 收放宽屏侧栏，F 全屏，方向键/翻页笔先步后页。建议翻页笔用 PageUp、PageDown。按钮有焦点时空格执行该按钮。滚轮避开滚动材料。手机用顶部目录|
|构图|默认深色，`data-look="cover"` 封面、`cinema` 暖黑。`data-tone="paper"` 纸色或 `action` 黄底练习。深色 look 与浅色 tone 分开用。标题后主区 `.qm-body`，加 `.qm-split` 得约 1∶2 画幅，加 `.equal` 等宽|`<em>` 只点亮关键字，正文用 `var(--qm-body)`。单页可以只留一件大作品和一句问题|
|主线与支线|`data-steps` 含首屏。`data-only` 只此步，`data-from` 起，`data-through` 止。按钮用 `data-go="页id/步"`、`data-next` 或 `data-back`。地址 `#页id/步`。`data-transition="none"` 可关离页推进|前进、后退、跳步、从目录重新进都到同一结果。交互区用 `data-local-keys` 留住按键，滚动容器加 `data-scroll`|
|导图或流程|`.qm-arc` 内放 `strong.qm-axis` 和若干直接子按钮，用 `data-explore` 切换同页说明。`.qm-road[data-flow]` 内放按顺序的直接子 span。示例 map、review 各一个主线停点|前者讲归属，后者讲顺序。复杂分支另画真连线，不能用一条直线冒充循环|
|跟做与查阅|[`data-guide`](guide.md) 将每步文案与实际图、图内框、提示、链接和结果绑定。图像、文字和几何都能改。需要按键带做用 `sequence`，确实允许任选才用 `browse`。|过步骤不翻页。示范看 `#resize/1` 到 `#resize/5`，操作看 `#edit/1`，并列选看用 `#layers`。|
|图示定位|`.qm-track` 内直接放 `button[data-go]`，按钮内用 `b` 动词和 `small` 说明。`.qm-target` 内用 `button.qm-surface[data-zoom]` 包图及 `<span data-only="2" data-pin="36 69 38 16"></span>`。四数是相对于完整图片的左、上、宽、高百分比。可加 `data-pointer`。示例 point 用下文的同图局部模式|标注与图在同一坐标系，避免留黑边导致错位。点图放大，Esc 原步返回。真实软件课要有实际界面和结果|
|机位与轨迹|`.qm-orbit` 有唯一 id，内放 `.qm-actor` 图。`data-angles="180 90 0"` 每步指定角度，左、近侧、右，270 是远侧。可另用 `button[data-glide="轨道id"]` 绕场。见 angle|主体的朝向决定哪边是正面。预制取景与机位一一对应，轨道运动不生成实时取景。检查远近、遮挡、重放与返回|
|拆层与合成|`.qm-deck` 子元素从底到顶，`data-layers="0 1 2 3 0"` 按步选中第几层，0 为全部。默认第 2 步拆开，可设 `data-open-at`、`data-close-at="5"`。可给每层的 div 写 `data-leader="短层名"`，随右下角投影位置画水平引线，父容器留出文字宽度。见 layers|这是 CSS 透视分层。重合时轮廓吻合，拆分时说明各层作用，再合上确认改了谁|
|好坏对照|`.qm-panel`、`.hot`、`.qm-wrong`、`.qm-strike`、`.qm-ruby` 内的 `small`。保留两版相同基准。示例 pair、phrase|仅当缺少物证时才用字句做主角。信息出现时原句不能跳位。题目需要真正改变数据时自写程序|
|阅读与揭示|`.qm-scroll` 里放独立正文和指向正文 id 的 `button[data-read]`。`data-glass` 看全文或大图。`data-blind` 点开再隐藏一条独立回答。分步属性放在回答的父容器上，切到别步后会重新遮住。不要把答案和按钮装进同一目标。见 paper|拒绝剪贴板权限时应可手动选取原文。长文走独立资料。盲答页未作答前，术语、目录、替代文本均不泄题|
|计时与题字|`.qm-counter` 内放 `<div data-clock="120"></div>`。短题字在块级 `[data-particles]` 内放一个纯文本 `span.qm-ink`，`button[data-replay]` 指向外层 id。见 try。题字粒子为另一可选效果，示例 light 用图片成像|计时由老师开始、暂停与复位。开始时香上升烟，暂停时烟灭，到时留下“时间到”印记。计时结束与学会是两回事。聚字结束后留下真实文字。减弱动态时仍能读，环境动画无需频繁重播|

### 先决定什么由人来推进

把每次暂停当作学生能回答的一个问题。三个动作可以用同一张图完成。先看到图，指一处。学生答了再圈出来。第三次让标记消失，换一处自己找。放大、回到图和在图内移动鼠标都是同一步。主线、局部和自动动作分开实现。

- 多级目录按 [章、节、组、页](navigation.md) 填写。教师预览不影响学生当前的操作。第一页顶层加 `data-fixed-rail`，宽屏开场也保留章节栏。默认进度人物按页走，页内用短线记步。首节写 `data-progress="steps"` 可改为按停点计。`data-pace="reference"` 切到较长的推进，适配条件见 [转场](motion.md)。保留同一主题的标尺、按钮位置、标题基线。让导航在前进时提示位置，停下时减少活动。
- 图景加 `data-air` 生成三层稀疏浮尘和小幅指针视差。只用于适合的环境，不给普通文字页常驻粒子。`data-ink` 或 `.qm-brush` 触发离线书写字体。用 `.qm-figure` 做窄体大数字，配低对比轮廓，避免抢过物件。画面正文不要通篇用题字字体。
- 第一次看的学员只有一个视线。动作项展开时保留动词，原图保持位置。让圈、指引和解释按因果出现。看见即可的装饰自动播，需要推理的证据由讲者揭示。进入练习页用 `.qm-standard` 单列结果标准，计时器手动开始。

### 一个总图，一次按键就能离开

第一关第 2 页对应 `#map/1`。一页一个圆图，用 `.qm-body.qm-fieldmap` 包围左侧题名、`.qm-arc` 和 `.qm-caption`。直接子按钮给短词及无重复 id 的小图。下面用三个特征演示按钮和说明的配对。完整五项在 [示范第二节](../assets/example/lesson.html)。

```html
<div class="qm-arc" data-explore="edge" role="group" aria-label="按特征找叶片">
  <strong class="qm-axis">特征</strong>
  <button data-pick="edge"><small>叶缘</small></button>
  <button data-pick="vein"><small>叶脉</small></button>
  <button data-pick="tip"><small>叶尖</small></button>
</div>
<div class="qm-caption" aria-live="polite">
  <small data-selection></small>
  <div data-choice="edge"><h3>边缘光滑吗？</h3><p>沿轮廓摸一圈。</p></div>
  <div data-choice="vein" hidden><h3>线往哪儿分叉？</h3><p>从粗的那条往外找。</p></div>
  <div data-choice="tip" hidden><h3>尖端什么形？</h3><p>把两片叶子朝向对齐。</p></div>
</div>
```

`data-explore` 是默认选中项。鼠标停稳约 90 毫秒、点击或 Tab 聚焦会联动中心图、光线和说明。按 Enter 可进所选说明里的链接。`data-pick` 不写 `data-go`。说明内另放 `button[data-go][data-return="回总图"]` 可跳到真实页面，再回原选择。可监听 `qm:pick` 读取 `detail.key` 和从 1 开始的 `index`。点击、快速划过、手指点、去支路再回来都要验。旧的 `.qm-arc[data-hover][data-spokes][data-echo]` 加 `button[data-go]` 会改变页内步数，悬停约 165 毫秒，只给确实要逐项讲的课用。

### 图示、机位、比较与作答

|要学的判断|可直接复用的写法|必须自己验的细节|
|---|---|---|
|看清一处的证据|`.qm-body[data-observe]` 内放 `.qm-track` 与 `.qm-study`。后者用 `.qm-target > button.qm-surface[data-zoom] > img` 和同级 `.qm-details`。img 后接 `span[data-focus="2"][data-pin="10 12 25 20"]`，右栏配 `figure[data-detail="2"]` 内的 `div.qm-crop` 与 `figcaption`。只问不揭时用 `p[data-detail]`。见 `#point/2`|四数为整张原图的百分比。取样和引线共用标框。约 210、410、540、730 毫秒分别起框、线、特写、题注。在图两端分别试，不可用裁过的背景配整图坐标。调整 `--study-width` 和 `--crop-max` 时核对引线到边。|
|绕一圈时保留取景参照|在包住取景按钮的固定画框上加 `data-glide-views="经过哪一个机位，哪张照片就会亮起。"`，配合下一行的轨道。`data-take` 按钮内放一张图，`data-tag` 可写“侧面”等短标签，默认取题注竖线前的字|用已展示过的两三张照片，摄影机离拍摄方向 18° 内标亮最近的一张，其余时间保留参照。仅在所有照片已揭开时提供绕行。原课三幅预制图同屏，新版另加邻近点亮。|
|让位置决定能看见什么|给轨道加 `data-sequence="走到位置再判断"`，每页一个。`data-take="2"` 放第 2 步取景，`data-caption` 写结果，`data-status` 放等待时的提示，图后解释用 `data-after-take`。示范 `#angle/1` 先空框预测|无位移直接给图。有位移等摄影机落稳并收到 `qm:land`，运动中不能打开上一个机位，也不能提前问下一题。连按同一步、反向、绕行中断都要试。|
|在两版中固定同一条件|`.qm-body[data-compare="2"] > .qm-pair` 只放两个 figure。第二项初始加 `inert aria-hidden="true"`。让甲先向旁边移约 550 毫秒，乙约晚 280 毫秒加入。`.qm-comparison` 放问题|不同对象都写 `data-art-from="原图id"`，复用同一个 img 做背景。用 `button[data-compare-toggle="shrunk"][aria-controls="目标id"]` 切换，类名须为英文字母开头的英文、数字、下划线或连字符。`data-restore` 写复原文案。自己用 CSS 定义实际变化，如 `transform-origin:0 0` 和 `scale(.5)`。在同一画幅叠比确认未改处。|
|先选后查|组上写 `data-prediction="2"`，用多个 `button[data-answer]`。第 1 步可改选，进入第 2 步后锁定，回第一步可再试。离开后重新进第一步清空。见 `#verify/1`|只记当前本地选择，不代为评分。证据和判别由题目提供。答案要等到决定性动作完成再显露，不能从颜色、图例或按钮名偷跑。|

### 一条流程线，两种课堂节奏

第一关末页 `#p105` 的五站同时可见，02–04 数字一开始就是金色。光点沿线反复移动，推进键没有把五步逐项揭开。源码 `.route` 与 `travel` 规定延迟 1.6 秒，3.6 秒一轮。复习全貌时可用下段，光点指示方向，不会替老师翻页。各站写短语，可附一句输入或结果。窄屏自动改成竖排，减弱动态时保留完整路线。

```html
<section class="scene" id="process" data-part="实验" data-label="回看过程" data-edition="workshop">
  <h2>刚才是怎样<em>验证猜想</em>的？</h2>
  <div class="qm-body">
    <div class="qm-road" data-flow>
      <span>提问<small>比较什么</small></span>
      <span>预测<small>先写判断</small></span>
      <span>试验<small>只变一个条件</small></span>
      <span>记录<small>留下读数</small></span>
      <span>解释<small>核对原猜想</small></span>
    </div>
  </div>
</section>
```

需要停在每一步带练时，改用 `.qm-road` 加直接子级 `button[data-go]`，不加 `data-flow`。配合 `data-only` 显示该步材料和问题。示范 `#review/1` 用上面的全貌模式，五站同时在场。若改变某个选择会改变去向，画实际分支，不能让自动光点代替学生的选择。

## 原课元素如何换到别的题目

以下是本包的样式选项。用一种构图组织一段课，换任务时才换视觉重心。`data-default-edition` 可写在第一节覆盖全课默认风格。`data-edition` 只作用于当前页。眼睛看到的证据必须来自这道题。

- **操作与总览，参照第一关 2、5、14、105。** `data-edition="workshop"` 使用金色标题、动作编号和笔刷底纹。`.qm-chapter` 里放 `span.qm-figure[data-chapter-number]` 以及一小行眉题、一个短标题。原课第 2 页有七个可选项，一按前进就走。复习页则让读者一眼看完整条路。下方有两种做法。保留页号、当前步和浏览位置三个不同信号。
- **影像与原理，参照第四关 16、18。** `data-look="cinema"` 用暖黑、局部光和浅字。`.qm-spotlight` 给环轨加顶光。`.qm-missing` 下放若干 `span` 标出缺项。`<span class="qm-ruby"><small>改多少</small>减半</span>` 把注解写在原词上方，为上行留出行距。`.qm-keys` 内用 `p` 包一项 `b` 和多项 `i` 作收束。原课里若干运镜词只用来解释，本包的“绕行一圈”是另加的可控操作。
- **阅读与范例，参照第三关下 40。** `data-tone="paper"` 配 `.qm-body.qm-split.qm-paper-side`，左侧 `.qm-seal`、`h2.qm-brush` 和一句阅读任务，右侧 `.qm-scroll` 只放一个原件与 `data-read`。题材不适合仿古时不加印。数字和题字采用另选的开源字体，正文用系统中文字体。没有打包原课字体。
- **工程与结构，参照第七关顺序 12。** `data-edition="lab"` 加低对比度点阵，`.qm-spec-head` 配 `span.qm-figure[data-page-number]` 和标题。`.qm-deck` 拆开原物件的不同职责。原课的引线是专门为对象布置的。`data-leader` 适合短标签并列，空间不够会自动避让或隐藏，须保留独立说明。复杂分组、括号和双向箭头要按本题绘制。
- **另一学科的例子。** [看统计课如何画柱状图](../assets/statistics/lab.js)。课堂上老师拖动刻度，文字、柱高与比例从同一组数重算。要画物理量、经济量或地理量时另做计算。标签随图一起动，答案区和重置由业务代码负责。滑杆有输入时，方向键归滑杆。

## 做一段能停能退的片头

原课第四关的电视以推进进度驱动散开和聚合。这里独立写了 [聚图模块](../assets/lecture/projection.js)，对本课的一张图按颜色取样。不需要录制视频。支持换任意宽高的本地图。动画退回、减弱动态和直接访问 `#intro/3` 时，应该能停在同一个阶段。完整写法见 [实作第一节](../assets/example/lesson.html)。下段替换图片后可单独使用。

```html
<section class="scene" id="intro" data-part="观察" data-label="开场" data-look="cover" data-steps="4">
  <div class="qm-body qm-center" data-before>
    <h1>从哪里认出来？</h1>
    <button class="action" data-next>放映</button>
  </div>
  <img id="picture" hidden src="{{asset:观察图.webp}}" alt="课堂观察材料"/>
  <div class="qm-projection" data-project="picture" data-grains="01" data-stops="0 .52 .78 1"
       data-origin="50 56" data-landing="70 50 48 78" hidden>
    <div class="qm-observation">
      <h2 data-only="2">有什么线索？</h2>
      <h2 data-only="3">现在呢？</h2>
      <h2 data-only="4">指给大家看</h2>
    </div>
  </div>
  <button class="qm-skip" data-skip data-go="intro/4" data-through="3">跳过片头</button>
</section>
```

`data-project` 填本文件内 img 的 id，推荐与后续教学共用同一张原图。`data-before` 是最初静止场面。`data-stops` 每步一个进度，0 为原场景，从光源散开、约 .44 聚拢。`data-grains` 取最多 32 个字形，.52 时可见按图明暗绘制的字阵，不写则仅用光点。.745 至 .785 为整张灰度图，.987 后为原色。示范只停在 `0 .78 1`，让学生比较同一张图的明暗和颜色。不要把灰度和彩色换成两幅相似图。`data-origin` 表示光点发出的百分比位置。`data-landing` 表示落点中心的横、纵坐标和最大宽、高，按画布百分比计算，自动等比缩放。窄屏可写 `data-mobile-landing` 和 `data-mobile-origin`。`data-skip` 与 `data-go` 同写在按钮上，点击或按 Esc 直接落到指定画面。同页跳至最后一步也不重放成像。标题和控件要避开重要细节。核对手机、电影宽屏和原图的长宽比。盲猜题不要把正确答案写在隐藏前的题名中，也不要让动画自动越过提问。

若第一幅是铺满舞台的情境图，可以先让它变成字阵，再让字阵的光点聚成第二幅图。如[夜航示范](../assets/example/lesson.html)，把 `id="harbour"` 给本页封面图片，给 `data-project` 所在容器加 `data-matrix-from="harbour" data-grains="0123456789"`。开场照片用 `object-fit:cover`，用 `object-position` 锚定同一处亮点，切到窄窗时另对准。全幅数字轮廓来自第一张图的亮度和边缘，画框内点阵来自第二张图，两处分别采样。两张图要有可说出的视觉联系。学生需要比较同一张图时，省掉前一段，直接用上面的一图写法。

需要先让出片头题字时，在 `data-before` 容器内给题字组加 `data-depart`。它跟随成像进度消退，回退时复原。`.qm-observation` 的问题随取样图成形再出现。直接跳转或简化动效仍要看到完整问题。

若把点阵设为单独一步，例如 `data-stops="0 .52 .78 1"`，请检查全动效和减弱动态分别冷开到第二步。两种模式都要先看到点阵，灰图只能在下一步出现。如果浏览器连静态采样都不支持，内置舞台只在画框内提示下一步，保留灰图和彩色原图，避免提前揭题。点阵本身是必答题的，还要备一张离线点阵图。

## 三维何时真的值得做

看形体、遮挡、关节或操作关系时才用实时三维。先检查题材需要的面、轴心和动作。只需对照三张实物照时直接用图。一次性的大场景要单独建模与拍摄，不能把通用组件数当作画质。

```html
<div id="specimen" data-model="projector" data-views="side explode side" aria-label="放映机部件示意"></div>
<button class="qm-rotate qm-link" data-reset-model="specimen">复位</button>
<img data-still="projector/front" alt="正面视图"/>
```

- `projector` 是一件可拆装的参考道具，另有 `hero side front back explode` 视角。新题不相关就不用。`data-views` 按步选择，少于步数时保持最后一个。给容器留明确高度和宽度。
- 自备教具在课目录的 `models.json` 注册，例如 `{"pump":{"script":"pump.js","stills":{"hero":"正面.webp","open":"拆开.webp"}}}`。把 `data-model` 改为 `pump`、`data-views` 改为 `hero open`。只引用已声明的视角。各个角度都要有对应 PNG、JPEG 或 WebP，逐张核对朝向。需要实时模型的主机必须提供 `hero`。按 [离屏教具注册方法](visual-effects.md) 选择是否使用独立渲染。
- 在 `pump.js` 中用 `QObject.register("pump", ({T,root,scene,camera,renderer}) => { ... })` 建好网格并加入 root。返回 `{views:{hero:{yaw:0,pitch:10,width:6,height:5,spread:0},open:{yaw:25,pitch:8,width:8,height:6,spread:1}},update(pose,seconds,camera,view){...}}`。角度单位为度。`spread` 为自定义数，update 从初始位置重算各零件，不要每帧累加。可选 `entrance`、`runFor` 和 `dispose`。参照 [物体宿主](../assets/lecture/object.js) 与 [模型实例](../assets/lecture/projector.js)。不要替换宿主的动画循环或从网络加载模型。
- 不能创建 WebGL2、上下文丢失或系统减弱动态时使用配套固定视图。静帧能说明同一个判断才算有效。连续探索是学习目标时，另给足够的角度或现场实物。

## 自己编一个新动作

`lab.js` 在首屏展示前执行。监听目标页 `q:show`，读取 `e.detail.step`、`entering`、`lastStep`，按当前条件重算画面。离开时用 `q:leave` 清理定时与视频，`e.detail.nextPage` 是下一页的顺序号。`window.LessonStage.goto("equal",2)` 跳到指定步。`QLecture.motion()` 查询当前动效模式。`QLecture.model(元素)` 读取已挂载对象。兼顾焦点、键盘和窄窗。不改变主线的拖动、试错、复制、放大须有明确返回方式。

写自己的 `skin.css` 时以内容类名限定样式，避免泛用元素污染导航。课程专属构图需要窄屏重排，可沿用 `@media(max-aspect-ratio:6/5),(max-width:759px),(max-height:480px)`。先试键盘进退和刷新，再试真实点选与故障。不要在学生投影上展示制课参数、测试状态、老师备注或工作台表单。

### 在容易做错的那一步留下批注

第一关第 9 页的手写提醒跟随具体步骤。可在同一步的图下放 `<p data-ink data-caution>别改原件，先另存一份</p>`。保留文字，箭头是自动绘制的装饰。按步显隐时用父元素的 `data-only`。示范 `#pair/3` 在操作前提醒不要一并缩小底图，后面换成两个没动的参照物。需要画连到指定按钮的箭头时，按实际坐标另画。不要让提示覆盖目标。
