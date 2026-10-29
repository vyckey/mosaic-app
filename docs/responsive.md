# 多尺寸设备适配方案（Master-Detail 分栏）

> 状态：**设计定稿（2026-12-07）**，待实现。
> 已拍板决策：分栏触发 = 宽度阈值 ≥768pt；放开横屏（`orientation: "default"`）；
> tab 保持底部悬浮胶囊，左侧 rail 评估后否决；宽屏下胶囊改 dock 式
> （居中、宽度 = min(30% 窗口, 560)，✅ 已落地）；
> **records 详情不split**（试点回退，任何视图点条目都全屏 push；
> master-detail 分栏目前仅 settings 子树在用，✅ 已落地）；
> **records 日历/地图视图分屏**（≥768：左 = header + 日历/地图，右 = list，
> 左宽 = min(760, 40% 窗口)，✅ 已落地）；
> **book 人生故事分屏**（≥768 且横屏：入口页仍全屏，进入后两屏 ——
> **[封面|序言]** ←左滑→ **[目录|章节正文/结尾]**；前一屏 50/50，后一屏目录 =
> master-detail 的 master 宽（`resolveMasterWidth`）、章节吃掉余下宽度；
> 点目录行换右栏；
> header 贴在**右栏**上方、左栏（封面/目录）不带 header，并可用 header 的
> 展开按钮切回单页全宽 pager（按钮仅宽屏横屏出现），✅ 已落地）；
> **布局组件拆分**（`MosaicSplitView` = 纯排列，`MosaicMasterDetailView` =
> 排列 + `useSplitSelect` 路由选择语义，✅ 已落地）。

## 1. 背景与目标

App 目前是手机竖屏单栏形态：

- 无任何断点逻辑（全库没有 `useWindowDimensions` 分支判断）；
- `app.json` 锁定 `"orientation": "portrait"`；
- 详情页全部是 root stack 的 push（`/records/moment/[recordId]`、`/me/story/[chapterId]`、`/me/portrait/[traitId]`、`/me/life-events/[id]`）；
- tab 是 expo-router/ui 自绘的浮动玻璃胶囊。

目标形态：

| 窗口 | 形态 |
|---|---|
| compact（<600，手机竖屏） | 现状单栏，**代码路径不变** |
| medium（600–767，手机横屏 / 小平板竖屏） | 单栏 + 内容限宽、多列自适应 |
| split（≥768） | **左右分栏：左列表 + 右详情**（一个页面 = 手机端两个 screen） |
| expanded（≥840） | 分栏 + 多列网格（Material expanded） |

一套宽度逻辑同时覆盖：iPad 竖/横、iPhone 横屏、iPad Stage Manager / 分屏窗口、
浏览器 resize、运行时旋转 —— 不做设备型号检测。

## 2. 断点体系 —— 单一事实来源

```ts
// src/theme/breakpoints.ts —— 所有尺寸判断的唯一常量来源
export const BREAKPOINTS = {
  medium: 600,  // ≥600：手机横屏 / 小平板竖屏
  split: 768,   // ≥768：触发左右分栏（已拍板）
  expanded: 840,// ≥840：Material expanded，多列网格
} as const;

export type WindowClass = 'compact' | 'medium' | 'expanded';
```

```ts
// src/hooks/use-layout.ts
useWindowClass(): WindowClass                    // useWindowDimensions().width → 档位
useSplitScreen(): boolean                        // width >= BREAKPOINTS.split
useColumns({ compact, medium, expanded }): number // 多列网格列数
```

**原则**：

1. **结构决策一律走 hook**（渲染什么组件、分不分栏）—— NativeWind v5 类名必须是
   静态字面量，不能动态拼接；
2. **纯样式微调**可用 Tailwind 类断点（`md:`/`lg:`，tailwind v4 `@theme` 默认
   768/1024），但阈值需与 `BREAKPOINTS` 对齐，在 `src/global.css` 注释同步义务；
3. 阈值集中在 `breakpoints.ts`，调整分栏松紧只改一个数。

## 3. 分栏导航架构：方案 A（详情路由自渲染分栏）

### 3.1 候选对比（记录选型理由）

| | **方案 A：详情路由自渲染分栏（✅ 选定）** | 方案 B：路由重组（tab 内 master-detail 栈） |
|---|---|---|
| 思路 | URL 不变。详情路由在宽屏渲染 `SplitView(左=列表, 右=自己)`，窄屏渲染现状 | detail 路由挪进 `(tabs)/`，布局用 `useSegments()` 决定分栏/单栏 |
| 改动量 | 零路由重组，手机端代码路径完全不变 | 移动文件、typed routes 变化、所有 push 点排查 |
| 多 tab 栈 | 关闭详情回到底栈 tab | 每个 tab 独立保留详情栈（更接近 iPadOS，留作演进方向） |
| 风险 | 栈底 tab 列表与分栏内 master 是两个实例（见 3.3 取舍） | 需验证 expo-router/ui `TabSlot` 对嵌套 layout 的行为 |

### 3.2 关键机制

```
手机（现状不变）:  [列表] --push--> [详情] --back--> [列表]
宽屏:              [列表] --push--> [左:列表 | 右:详情] --back--> [列表]
                              ↑ 同一个 URL，同一个路由组件
```

1. **分栏渲染**：详情路由包一层判定 ——

   ```tsx
   const split = useSplitScreen();
   return split ? (
     <MosaicMasterDetailView
       master={<RecordsMasterPane />}   // feature 内部组件，避免路由层跨 feature 耦合
       detail={<MomentDetailScreen recordId={recordId} />}
     />
   ) : (
     <MomentDetailScreen recordId={recordId} />
   );
   ```

   > ⚠️ **现状（2026-12 拍板）**：records 详情的这个判定分支已删除 ——
   > `/records/moment/[recordId]` 任何宽度都渲染全屏详情，不再 split。
   > 机制本身保留且由 settings 子树在用（§3.2.5），P3 推广
   > （story / portrait / life-events）时再逐页决定是否套用本模式。

2. **选择语义（防栈爆炸）**：`MosaicMasterDetailView` 通过 `SplitViewContext` 向 master
   pane 提供 `onSelect(id)`：
   - 分栏内点条目 → **`router.replace`**（栈深恒为 1，左右切换详情）；
   - 分栏外（普通全屏列表）→ `router.push`（现状）。
   - 可点条目组件只写 `const select = useSplitSelect() ?? 默认push` ——
     **组件不需要知道断点，只需要知道自己在不在分栏里**。

3. **旋转 / 窗口变化**：`useWindowDimensions` 驱动，分栏 ↔ 全屏详情自动切换，
   URL 和组件状态不丢。

4. **back 语义**：分栏中详情的 back = 关闭详情回列表（`router.back()` 天然正确）。
   可选优化：`MosaicScreenHeader` 读 context 把返回箭头换成 ✕。

5. **子树布局层变体（settings 采用）**：当一个子树有几十个薄路由文件时，
   逐路由包判定太啰嗦 —— 在该子树的 `_layout.tsx` 里做一次判定即可：
   宽屏渲染 `MosaicMasterDetailView(master=子树菜单, detail=<Stack/>)`，窄屏渲染
   原 `<Stack>`；子树的 index 路由在分栏内改渲染**菜单第一项**（渲染时
   分支，URL 保持 index，旋转回窄屏可无损恢复菜单）。菜单行同样走
   `useSplitSelect`。返回键规则（`SettingsPageShell`）：分栏内左侧菜单
   永远保留返回（它是唯一出口），右Pane一/二级页面隐藏返回（避免重复），
   三级及更深页面保留（在右Pane内部逐级返回）。代价：跨断点时
   navigator 重挂载（URL / 导航状态由 router 全局 store 派生、不丢，
   只丢组件本地状态，如半填的表单草稿）。

6. **列表视图内部分屏（records 日历 / 地图，✅ 已落地）**：视图在 ≥768
   窗口自我排列为左右两栏 —— 左 = 搜索栏 + 视图切换 chip + 日历/地图
   （地图页含统计行），右 = 对应 list（选中日记录 / featured 地点记录）；
   <768 保持原上下堆叠，手机代码路径不变。要点：
   - **左宽 = `splitPaneWidth(width, { ratio: 0.4, max: 760 })`（`breakpoints.ts`）= `min(760, 40% 窗口)`** ——
     list 是内容主力，恒占 ≥60%；日历/地图最宽到与 `contained` 相同的
     760pt 内容列宽（拍板过程：先取 min(760, 一半) 再改 40%，动机是
     50/50 时左栏日历过大、右栏 list 拿不到更宽的版面）；
   - **header 作为 slot 传入视图组件**（`<RecordsCalendar header={...} />`）：
     分栏时 header 挪进左 pane。选中日期等状态留在视图内，所以分栏由
     视图自渲染，路由层零改动；
   - 两 pane 各用 `RecordsPageScroll`（safe-area、18pt gutter、胶囊净空
     `pb-40` 三者一致），排列与发丝线由共享的 `MosaicSplitView` 提供。

7. **me tab 左右分屏（✅ 已落地）**：≥768 时 Me 页自我分栏 —— 左 = 身份区
   （`MosaicAvatar` xl 96pt **居中**、暂用 mock 头像图（`features/me/mock.ts`）、
   昵称紧贴其正下方（`mockNickname`，mock 数据直读、非 i18n），其下是**水平 flex
   统计行** `flex-row gap-5`（`me.usageDays`「已使用 X 天」+ `me.usageRecords`
   「Y 条碎片」两项，后续可继续横向扩展），与昵称间距用 `gap-4 + mt-2` 拉开；
   数据同取 `features/me/mock.ts`；登录说明行已删；设置按钮绝对定位在身份区
   右上角）+ 登录注册 / 开发者按钮，
   右 = 「认识自己」标题 + 副标题 +
   四模块网格（每卡带一行子标题）；<768 保持原堆叠顺序，手机代码路径不变。要点：
   - **左宽 = `splitPaneWidth(width, { ratio: 0.4, max: 400 })`（`breakpoints.ts`）= `min(400, 40% 窗口)`**
     —— 与 records 同取 40% 口径；身份栏是 chrome 而非内容，封顶 400
     （= `MosaicSplitView` master 上限），右侧模块网格恒 ≥60%；
   - 页面 scroller 收进 `MeScroll`（safe-area、18pt gutter、胶囊净空 `pb-40`），
     单栏与两 pane 共用、属性逐字一致，左 pane 右缘 `border-border` 发丝线；
   - 「认识自己」标题 + 副标题（`me.modulesTitle` / `me.modulesSubtitle`）
     **所有尺寸都渲染**，分栏时随模块一起进右 pane。

### 3.3 已知取舍（接受，实现时文档化）

- 栈底 tab 列表与分栏内 master 是两个实例：被覆盖时不可见，关闭详情后回到原列表
  滚动位置（正确）；分栏内 master 每次打开详情重新 mount（滚动从头）——后续可用
  zustand 缓存 scroll offset；
- 分栏内详情的 deep link 与手机完全一致（URL 零改动）。
  （原「从 Home 点记录进详情带出 records 列表作 master」已随 records 分栏
  回退而失效 —— 记录详情现在任何入口都是全屏 push。）

## 4. 布局组件与基础设施

| 组件 / hook | 职责 |
|---|---|
| `MosaicSplitView`（`components/mosaic/`） | **纯排列层**（props = `left` / `right` / `leftWidth: number \| '50%'`）：定宽左栏 + 1px `border-border` 发丝线 + `min-w-0 flex-1` 右栏，`leftWidth` 由调用方给（`splitPaneWidth` 40% 口径、`floor(width/2)`，或直接 `'50%'` 交给布局引擎）；不管断点、不管 chrome、不带路由语义 |
| `MosaicMasterDetailView`（`components/mosaic/`） | 路由级 master-detail：在 `MosaicSplitView` 之上套 `SplitViewContext`，master 宽默认 `clamp(320, 34%, 400)`（封顶半窗）；见 3.2.5 |
| `SplitViewContext` + `useSplitSelect()` | 选择语义（replace vs push），见 3.2.2；只由 `MosaicMasterDetailView` 提供 |
| `MosaicScreen` 增加 `contained?: boolean` | expanded 时内容包 `max-w-[760px] mx-auto` —— 长文行宽可读性 |
| `splitPaneWidth(width, { ratio, max })`（`breakpoints.ts`） | 两栏视图的通用左栏宽 = `min(max, floor(width × ratio))`；records 两视图内联 `{ ratio: 0.4, max: 760 }`，右侧 list 恒 ≥60% |
| me 分屏左栏（`MeScreen.tsx` 内联调用） | `splitPaneWidth(width, { ratio: 0.4, max: 400 })` —— 身份栏封顶 400（`MosaicMasterDetailView` master 上限），右侧模块恒 ≥60% |
| `MosaicAvatar`（`components/mosaic/`） | 圆形头像 disc：图片填充或占位人形，size sm/md/lg/xl = 40/64/80/96，纯展示（点击由调用方包 `MosaicPressable`） |
| `MosaicMediaCard`（`components/mosaic/`） | 图文信息卡：compact（<600）依次为图片 → 正文 → 通用 `meta` → 可选 footer；medium 起 `imagePosition` 支持 `left` / `right`（图片占 40%）或 `top`（保持堆叠），默认 left；图片居左/右时内容列用 `justify-between`：正文+`meta` 组贴顶、footer 贴底；图片与 `meta` 均可选，无图时不留媒体列、内容占满整卡；`meta` 的业务文案（如日期 · 地址）由调用方拼接；旋转/跨档即时切换，支持整卡 `onPress`；圆角走 `radius`（theme token / `none` / px），默认 `lg`（16px），图片容器同步同一圆角（`none` 时图片同为直角） |
| `RecordCard`（`features/records/components/cards/`） | 记录业务卡片，建立在 `MosaicMediaCard` 之上：共用 `日期 · 地址` meta；moment 取第一张 `image` 媒体作封面并展示 emoji + 正文，多图不铺网格，视频不误当图片；mood 无图，只展示 emoji + 可选正文；默认 footer 为居中的 `records.viewRecord`（可传 `footer` 覆盖，传 `null` 隐藏）；图片左右位置、`radius`、点击等表现层参数透传给 `MosaicMediaCard` |
| `useColumns()` | statistics 卡片、home 瀑布、category 网格列数（1 / 2 / 3） |
| `MosaicSheet` 大屏形态 | P1 保持底部 sheet；P4 演进居中 dialog（`max-w-[480px]`） |

## 5. 各页面适配清单

| 页面 | compact（不变） | medium | expanded（分栏） |
|---|---|---|---|
| records 流/日历/地图 | 现状（堆叠不变） | 行宽限 `contained` | 日历/地图**分屏**（✅ 已落地）：左 = header + 日历/地图，右 = list，左宽 `min(760, 40% 窗口)`；流/分类保持全屏 |
| **记录详情** | push 全屏 | push 全屏 | push 全屏（**不 split，已拍板**；P2 试点回退） |
| 人生故事 book（`/me/story`） | 翻页 pager（不变） | 同 compact | 分屏（仅 ≥768 **且横屏**，✅ 已落地；竖屏平板保持 pager）：入口页仍全屏，进入后两屏 **[封面\|序言]** ←左滑→ **[目录\|章节正文/结尾]**；前者 50/50，后者目录 = master 宽（`resolveMasterWidth`）/ 章节余宽，点目录行换右栏；header 骑在**右栏**上，左栏不带 header；**宽屏横屏** header 另有展开/收起按钮，展开时回到单页全宽 pager（不分屏） |
| story 章节 / portrait 特征 / life-events | push 全屏 | 限宽 | 同模式（P3 推广，天然 master-detail） |
| statistics | 现状 | 图表限宽 | 多列网格 |
| search | 现状 | 限宽 | 结果左 + 详情右（P3） |
| settings 子树（30+ 子页） | 现状 | 表单限宽（`SettingsPageShell contained`） | 左常驻菜单 + 右子页，行 replace（✅ 已落地） |
| me tab | 现状（头像 + 模块 + 按钮堆叠） | 现状（单栏堆叠） | 分屏（✅ 已落地）：左 = 居中头像（`MosaicAvatar` 96pt）+ 昵称 / 设置（右上角）/ 登录、开发者按钮，右 = 「认识自己」标题 + 四模块（带子标题），左宽 `min(400, 40% 窗口)` |
| create 模态 / MosaicSheet | 现状 | 现状 | 居中卡片（P4） |
| tab 胶囊条 | 现状（铺满） | 现状（铺满） | 底部悬浮 dock：居中，宽 = min(30% 窗口, 560)（✅ 已落地，rail 否决） |

## 6. 分阶段落地

- **P0（前提）**：`app.json` `"orientation": "portrait"` → `"default"`（已拍板）。
  ⚠️ 放开后全部页面需过一轮横屏布局走查（浮层、tab 胶囊、间距）——
  本方案最大的隐性工作量。
- **P1 基础设施**：`breakpoints.ts` + `use-layout.ts` hooks（含单测）、
  `MosaicSplitView` + context、`MosaicScreen contained`、`docs/responsive.md`（本文件）。
- **P2 records 试点**：`RecordsScreen` 拆出可复用 `RecordsMasterPane`、
  `/records/moment/[recordId]` 接分栏、`RecordEntry` 选择语义、详情正文限宽。
  **后续拍板：详情分栏回退**（`[recordId]` 路由的 split 分支已删，任何宽度
  全屏 push）；保留的资产：`RecordsMasterPane`（tab 列表屏）、
  `RecordEntry` 的 `useSplitSelect` 回退语义（当前恒为 push）。
- **P2.5 settings 子树（✅ 已落地）**：`settings/_layout.tsx` 布局层套用
  §3.2.5 变体（菜单作 master + `<Stack>` 作 detail，30+ 路由零改动）、
  index 分栏内默认打开菜单第一项（账户页，渲染时分支不 redirect）、
  菜单行接 `useSplitSelect`、`SettingsPageShell` 加 `contained`。
- **P2.6 records 日历/地图视图分屏（✅ 已落地）**：两视图在 ≥768 自我分栏
  （§3.2.6），左宽 `splitPaneWidth(width, { ratio: 0.4, max: 760 })` = `min(760, 40% 窗口)`，
  header 以 slot 传入左 pane；<768 堆叠路径逐字不变。新增
  `RecordsPageScroll`（两视图 + 分类页共用页面 scroller）与
  `RecordsSplitPanes-test`。
- **P2.7 me tab 分屏（✅ 已落地）**：`MeScreen` 在 ≥768 自我分栏（§3.2.7）——
  左 = 头像 / 按钮，右 = 「认识自己」标题 + 四模块（各带子标题），左宽
  `splitPaneWidth(width, { ratio: 0.4, max: 400 })` = `min(400, 40% 窗口)`；scroller 收进 `MeScroll`
  供单栏与两 pane 共用；新增双语 key `me.modulesTitle` / `me.modulesSubtitle` /
  `me.modules.*Subtitle`，与 `MeSplitPanes-test`。
- **P2.8 book 人生故事分屏（✅ 已落地）**：`BookScreen` 在 ≥768 宽且横屏（`isSplitLandscape`）分三态，竖屏平板即使宽度 ≥768 也保持 pager ——
  入口页全屏；点「进入」后 `BookSplitView` 变成两个整窗跨页（整窗横向
  `pagingEnabled`，`spread` 受控）：**[封面|序言]** ←左滑→ **[目录|章节/结尾]**。
  窄屏里封面、序言是两个 page，宽屏合并为一屏（章节在左滑之前不出现）；
  两屏的分栏宽度不同：**封面|序言 50/50**（`leftWidth="50%"` 交给布局引擎），
  **目录|章节 = master-detail 的 master 宽**（`resolveMasterWidth(windowWidth)`
  = `clamp(320, 34% 窗口, 400)`、封顶半窗，与 settings 分栏同口径；章节吃掉
  余下宽度，行内 `numberOfLines` 截断而非撑宽）——都不是 40% 口径，因为左右
  都是内容；
  `readIndex` 记住右栏章节、`page` 仍是唯一真相，点目录行换右栏、章节
  「下一章」推进到结尾页、封面 openHint 与序言 CTA 在宽屏都表示「翻到阅读
  屏」（不回卷章节滚动位置）；窄屏 pager 路径逐字不变。
  **header 归右栏**：`BookScreen` 仍只造一根 bar，宽屏把它作为 `header`
  prop 交给 `BookSplitView`，渲染在每个跨页右栏顶部（`book-spread-right`，
  绝对定位锚在右栏 → 只盖右半窗），左栏（封面/目录）不再有 bar、封面因此
  依旧出血到分栏线；bar 高度照常上报 `MosaicScreen` 上下文，右栏 scroller
  照旧避让；左栏目录没有 header，`MosaicScrollView` 接收 `headerInset={false}`，
  此时它不再自动加 content 顶部留白，由 `BookContentsPage` 自己给滚动容器加
  顶部安全区的 `marginTop`，这样内容滚动时会在 status bar 下方被裁掉，不与其
  重叠。
  窄屏与门口页仍是窗口级 bar（逐字不变）。
  宽屏横屏 header 还带展开/收起按钮（`story.book.expand` / `story.book.collapse`）：
  展开即回到单页全宽 pager，不再左右分屏；按钮只在 `isSplitLandscape` 为真时出现。
  展开从右栏 header 出发，所以 front spread 展开到序言页；收起时页面归一回该
  spread 的规范页（正面回封面、全屏目录回当前章节），保证 header 与右栏一致。
  章节里内嵌的 moment 与「本章依据」里的记录列表统一使用 `RecordCard`（不再用
  `RecordEntry`）：章节 moment 点击跳 moment 详情，依据卡点击先关 sheet 再跳；
  多图仅以第一张 image 为封面；两处卡片均传 `radius="none"` 呈直角边。
  测试：`BookScreen-test` 分屏 describe（12 例，含 bar 落位与展开/收起断言）。
- **P2.9 布局组件拆分（✅ 已落地）**：原 `MosaicSplitView` 改名
  `MosaicMasterDetailView`（排列 + `useSplitSelect` 路由语义，仅 settings
  子树用），新增 `MosaicSplitView` 承载三处自分屏共用的排列层
  （records 日历/地图、me、book 各省一段手抄 `flex-row` 骨架），
  `MosaicMasterDetailView` 组合它实现（一份排列实现）。
- **P3 推广**：story / portrait / life-events / search / statistics 按 §5 推广接入。
- **P4 大屏形态演进**：sheet→dialog、create 居中、多列网格细化。
  tab 已改 dock 式底部胶囊（几何集中在 `app-tabs/tabChrome.ts` 的
  `resolveTabChrome`，窄屏路径逐字不变；左侧 rail 评估后否决——
  观感不如悬浮胶囊）。

## 7. 验证与风险

- **单测**：`useWindowClass` / `useSplitScreen` 阈值边界（599/600/767/768/840）、
  SplitView 内 `replace` vs 外 `push`、`splitPaneWidth`（内联 40% / 760 封顶）、
  me 分屏左栏（内联 40% / 400 封顶）、
  records 日历/地图 分屏 ↔ 堆叠（scroller 数量 + 左栏宽）、
  me 分屏 ↔ 堆叠（scroller 数量 + 左栏宽 + 标题/子标题归属）；
- **手动矩阵**：iPhone 竖/横、iPad 竖/横 + Stage Manager 拖窗口、Android 平板、
  浏览器 resize、运行时旋转；
- **回归**：手机端 push/back/deep link 行为逐字不变；typed routes 不变（URL 零改动）；
- **风险**：
  1. NativeWind 动态类名限制 → 结构决策全走 hook；
  2. Stage Manager 极窄窗口（<600）自动回落单栏 —— 断点设计必须保证；
  3. 按 AGENTS.md 约定，动手前先查 Expo v58 版本文档（orientation 配置、
     `router.replace`、expo-router/ui `Tabs` 行为）。
