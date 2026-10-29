# Memory

## react-native-css 行高 bug：px fallback 被当成倍数（已通过升级修复）

**`react-native-css <= 4.0.0-rc.1`（含 3.1.0-rc.0）把 `line-height: var(--tw-leading, 36px)` 的 px fallback 当无单位倍数乘以字号 → 行高放大 10 倍以上。**

### 问题

- Tailwind v4 编译 `.text-display { line-height: var(--tw-leading, 36px) }`；元素上没有 `leading-*` 类时走 fallback
- 旧运行时 `line-height.js` 无条件 `value × __rn-css-em`：`text-display` → 36 × 28 = **1008**；`text-tiny` → 18 × 12 = **216**
- 受影响点：任何**不带 `leading-*` 的裸 `text-*` 类**（`MosaicBarChart`、`MosaicInputBar` 等）
- `leading-none`（`--tw-leading: 1`，无单位）恰好算对，所以旧代码靠它「绕过」了这个 bug

### 解决方案（2026-12 已升级）

- `react-native-css` **3.1.0-rc.0 → 4.0.0-rc.2**、`nativewind` **5.0.0-rc.0 → 5.0.0-rc.2**
  - 4.0.0-rc.2 的编译器 `keepLengthUnit()` 保留 `"36px"` 字符串，运行时识别 px 直接使用，不再相乘；无单位值仍按 CSS 语义乘字号
  - rc.1 **没有**这个修复，必须 ≥ rc.2
  - 预期告警：`nativewind@5.0.0-rc.2` 的 peer 写的是 `react-native-css@4.0.0-rc.1`，装 rc.2 会有一条 unmet peer，可忽略
- 回归测试：`src/__tests__/rn-css-line-height-test.ts`（真实 compiler + 真实 `resolveValue`，降级/行为变化会挂）
- 升级后裸 `text-*` 的行高自动正确，不再需要任何 workaround

### 注意

- jest 不走 nativewind 的 className 运行时（className 原样透传），**行高这类问题只能靠 metro 编译链（postcss → react-native-css/compiler）或真机验证**
- 内联 `style` 永远压过 `className`（NativeWind v5 `deepMergeConfig(..., inline, true)`），是可靠的逃生口

## `leading-none` 禁用：iOS 字形裁剪的根因

**`MosaicText` 曾给每个 variant 加 `leading-none`（行高 = 1em），行盒比字体 ascent+descent 矮 → iOS 裁字（portrait 页 `personaNameKey` 显示不全就是这个）。**

- 1em 行高：Georgia ≈ 1.14em、PingFang ≈ 1.3–1.4em → 顶部/底部被裁，CJK 最严重
- `--text-*--line-height` token（display 36/28、body 24/16…，均 ≥1.29em）被 `leading-none` 完全架空
- 现状：`MosaicText` 的 `variantClassName` **只有 `text-*`，没有任何 `leading-none`**（文件里有注释警告，勿加回）
- `MosaicInput` 同样已移除 `leading-none`，行高由 `text-body` token 提供
- 裸 `<Text className="text-*">` 已替换为 `MosaicText`：`MosaicStat`、`MosaicHeatmap`、`MosaicBarChart`、`MosaicInputBar`、`MosaicIconBadge`、`MosaicChip`、`TodayFragments`、`LifeEventDetailScreen`
  - **保留裸 `Text` 的地方是有意的**：`ui/calendar`（ui 层不能反向依赖 mosaic）、`app/dev/theme-test`（专门测裸类名）、测试文件
- 多行文本如需额外行高，仍可用内联 `style={{ lineHeight: n }}`（`TraitRow`、`MomentEntryBody` 等已有先例）

## RN 版本必须锁 0.88.x（Expo SDK 58）

**`react-native` 升到 0.89.1 后 Expo Go 报 `runtime not ready: Javascript version 0.89.1 / Native version 0.88.2`。**

- 项目没有 `ios/` 目录，`expo start --ios` 走 **Expo Go**，其原生 RN 版本锁死（SDK 58 → 0.88.2；`expo/bundledNativeModules.json` → 0.88.0）
- JS 侧 `react-native` 只能是 **0.88.x**（major.minor 必须一致）；`react-native-reanimated@4.7.1` / `worklets` 的 peer 也只支持 0.86–0.88
- 要用 RN 0.89 只能放弃 Expo Go：`expo prebuild -p ios` + `expo run:ios`（未验证）
- 已回退：`pnpm add react-native@0.88.0 --save-exact`

## NativeWind v5 + TextInput 样式问题

**NativeWind 对 `<TextInput>` 的 `@theme` 自定义工具类支持不完整（早期 preview.4 版本；rc.2 尚未真机复测）。**

### 问题

- `className="text-title text-text"` 在 `<TextInput>` 上不生效（font-size、line-height、font-weight 均不应用）
- 在 `<Text>` 组件上正常工作
- 原因：NativeWind 预览版对 TextInput 的样式处理有 bug

### 解决方案

**TextInput 必须使用显式 `style` prop 设置字体样式，不能依赖 Tailwind 类名。**

```tsx
// ❌ 不生效
<TextInput className="text-title text-text" />

// ✅ 正确做法
<TextInput
  className="... text-text"
  style={{ fontSize: 20, lineHeight: 28, fontWeight: '600', padding: 0 }}
/>
```

### 注意事项

- TextInput 有默认 padding，需要 `padding: 0` 避免文字被裁剪
- 行高需要与容器高度匹配：`lineHeight: 28` 需要至少 `h-12`（48px）
- `MosaicInput` 现在直接用 `className`（`text-body` token 提供行高，不再用 `leading-none`）；若 TextInput 上 font 类仍不生效，就在 `style` 里显式给 `fontSize/lineHeight/fontWeight`，不要依赖 `leading-*`（见上一节：`leading-none` 会导致 iOS 裁字）

## React Compiler 会缓存 `t()` 的翻译结果

**`app.json` 开启了 `experiments.reactCompiler`，组件里的 `t('key')` 会被编译期 memo。**

### 问题

- memo 的依赖是 `t` 的函数身份；`useCallback([], ...)` 让 `t` 永远稳定，切换语言后缓存的字符串不会失效
- 表现：语言切换后，列表行（依赖 `languagePreference` 等其它 state）会刷新，但页面标题、已挂载页面的文案保持旧语言
- 只在 React 重渲染时才会暴露，重启/重新进入页面后文案又正常

### 解决方案

让 `t` 真正依赖当前语言，并显式用它解析：

```tsx
const t = useCallback(
  (key: string, options?: Record<string, unknown>) =>
    i18n.t(key, { ...options, locale }), // i18n-js 的 lookup 支持 options.locale
  [locale],
);
```

### 注意

- `void locale;` 之类的“假装依赖”会被编译器 DCE 掉，等于没加依赖
- 新文案函数/标题的缓存只要依赖 `t`，就会随着语言切换自动失效

## Android 底部 Sheet 里的输入框会被键盘挡住

**RN `Modal` + `KeyboardAvoidingView` 在 Android 上不会把底部 sheet 顶起来 → 已改用 `react-native-keyboard-controller`。**

- 现象：点开带 `autoFocus` 输入框的 `MosaicSheet` 后，键盘覆盖输入区域，看不到正在输入的内容
- 原因：RN 的键盘避让只在同一 window 内量位移，`Modal` 是独立 window；`statusBarTranslucent` 也救不了
- 解决：`react-native-keyboard-controller`（SDK 58 的 bundled native module，Expo Go 里就有，不需要 dev build）
  - `KeyboardProvider` 挂在 `src/app/_layout.tsx` 根部：Android 原生端 `ModalAttachedWatcher` 会监听 RN Modal 的 `topShow`，把键盘 insets 回调接到 modal window 上，并给该 window 设 `SOFT_INPUT_ADJUST_NOTHING`
  - `MosaicSheet` / `MosaicActionSheet` 换用库里的 `KeyboardAvoidingView`，且必须做成**全高 host**（`components/mosaic/sheetKeyboard.ts` 的 `sheetAvoiderStyle`：`flex-1` + `justify-end` + `pointerEvents="box-none"`）
    - 库按「自身 layout 相对父容器」算 `relativeKeyboardHeight`：若 avoider 包在内容高度的动画容器里，短 sheet 算出的位移是 0，等于没修
    - `box-none` 是必需的，否则全高 host 会吃掉背景的点击关闭
  - `useSheetMaxHeight()` 让面板 `maxHeight` 随键盘收缩，顶起后头部不会被挤出屏幕顶部
  - Jest：`jest.setup.js` 里 `jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'))`（测试环境没有该 TurboModule，`getEnforcing` 会直接抛）
- 整屏表单页（`SettingsTextForm`）仍是可选方案，但 sheet 现在也能放输入框了

## NativeWind：CSS 变量颜色不支持透明度修饰符

**`bg-danger/60` 这类「变量色 + 透明度」在 NativeWind 原生端解析失败，样式会被丢弃。**

- 现象：`@gluestack-ui/button` 的 destructive 基础样式含 `dark:bg-destructive/60`，深色模式下按钮背景变透明，只剩下标签颜色
- 原因：Tailwind 对变量色使用 `color-mix()` 计算透明度，NativeWind 原生端不支持，最终没有背景色
- 解决方案：在组件层显式给出不带 `/xx` 的颜色类覆盖，如 `bg-danger dark:bg-danger`
  - 参考：`src/components/mosaic/MosaicButton.tsx` 的 `destructive` 配置
- 排查技巧：如果某个元素在浅色正常、深色“消失”，先检查基础样式里的 `dark:*-<color>/<alpha>`

## MosaicTextArea 的 containerClassName 不能画边框/背景

**`MosaicTextArea` 内部会给 gluestack `Textarea` 传 `style={{ borderWidth: 0, backgroundColor: 'transparent' }}`，className 里的边框和背景会被这个 style 覆盖。**

- 现象：`containerClassName="rounded-md border border-border bg-surface p-3"` 在页面上看不出任何卡片效果，只剩输入区本身
- 需要带边框/底色的多行输入时，把它包一层容器，例如：
  ```tsx
  <View className="rounded-lg border border-border bg-surface p-[18px]">
    <MosaicTextArea value={value} onChangeText={setValue} />
  </View>
  ```
- `containerClassName` 只适合控制布局（`mt-5`、`flex-1`）
