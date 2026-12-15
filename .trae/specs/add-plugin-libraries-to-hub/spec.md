# 组件库插件接入插件管理 Spec

## Why

`/Users/lizhiliang/Desktop/Gitee/feature-plugins-libraries` 收集了 html2canvas、二维码、fabric、css-doodle、Three.js、webpack 插件、Jest、mock、plop、Node CLI 等前端常用能力，但分散在多个旧工程中，无法在平台内直接体验。需要把它们登记到「插件管理」，并为可浏览器运行的能力提供内置实例。

## What Changes

- 在插件管理中新增「组件库插件」入口（`/plugins/libraries`）与详情页（`/plugins/libraries/:libraryId`），登记外部项目全部 11 个模块。
- 6 个可运行模块在 `apps/vue-plugins` 中重建为 Vue 3 可交互实例，以 iframe 运行：
  - `html2canvas`：DOM 截图并下载
  - `qrcode`：输入文本生成中文二维码
  - `fabric`：画布签名 / 签章、清除与导出
  - `css-doodle`：CSS 动画图案
  - `three`：Three.js 3D 立方体 / 纹理展示
  - `dataToImage`：Canvas 绘制数据图并导出图片
- 5 个构建 / Node / CLI 类模块只做说明页：`webpackPlugin`、`jestDemo`、`mockDemo`、`plop`、`nodeCli`，展示元数据、本地源码路径、运行命令、核心代码片段与适用场景，不渲染 iframe。
- 插件总览增加「组件库插件」数量与入口；新增平台路由与侧边栏二级入口。
- 新增依赖：`html2canvas`、`qrcode`、`fabric`、`css-doodle`、`three` 及其类型，统一加入 catalog。
- 不复制外部仓库代码到本仓库；外部模块以元数据 + 重建实例的方式接入，源码路径仅作说明。

## Impact

- 影响能力：插件管理（插件注册、总览、详情、iframe 运行）、Vue 插件应用、依赖目录。
- 影响代码：
  - `packages/plugin-hub/src/plugins.ts`（新增 library 注册表与类型）
  - `packages/plugin-hub/src/LibraryPluginsPage.tsx`、`LibraryPluginPage.tsx`（新增）
  - `packages/plugin-hub/src/PluginHubPage.tsx`、`src/index.ts`（总览与路由/导航）
  - `apps/vue-plugins/src/router.ts`、`src/App.vue`、`src/views/libraries/*`（6 个实例）
  - `pnpm-workspace.yaml`（catalog）、文档 README / AGENTS / FEATURE_INTEGRATION / specs 索引

## ADDED Requirements

### Requirement: 组件库插件登记

系统 SHALL 在插件管理中登记外部项目的 11 个功能模块，并提供「组件库插件」列表页与详情页。

#### Scenario: 列表完整

- **WHEN** 用户进入 `/plugins/libraries`
- **THEN** 展示 11 张模块卡片，包含名称、说明、来源版本或「—」、标签，以及「运行示例」或「查看说明」按钮

#### Scenario: 侧边栏入口

- **WHEN** 用户展开侧边栏「插件管理」
- **THEN** 存在「组件库插件」入口，点击进入 `/plugins/libraries`，当前项高亮

#### Scenario: 未知模块

- **WHEN** 访问不存在的 `libraryId`
- **THEN** 展示空状态与返回「组件库插件」的按钮，不渲染 iframe

### Requirement: 可运行模块实例

系统 SHALL 为 6 个可在浏览器运行的模块提供内置 Vue 3 实例，并通过同源 iframe 运行。

#### Scenario: html2canvas 截图

- **WHEN** 用户点击「生成截图」
- **THEN** 页面指定区域被绘制为图片并展示预览，可下载 PNG

#### Scenario: 二维码生成

- **WHEN** 用户输入中文/英文文本并点击生成
- **THEN** 展示对应二维码，清空或修改文本后可重新生成

#### Scenario: fabric 签名

- **WHEN** 用户按住鼠标在画布上绘制
- **THEN** 显示笔迹，可「清除」与「导出 PNG」

#### Scenario: css-doodle 动画

- **WHEN** 打开实例页
- **THEN** 展示持续运行的 CSS-Doodle 图案动画，且不污染宿主样式

#### Scenario: Three.js 3D

- **WHEN** 打开实例页
- **THEN** 展示可旋转的 3D 立方体/纹理场景，组件卸载时释放渲染器

#### Scenario: 数据转图片

- **WHEN** 用户切换数据并点击「导出图片」
- **THEN** 使用 Canvas 绘制柱状图并触发 PNG 下载

### Requirement: 不可运行模块说明页

系统 SHALL 为构建 / Node / CLI 类模块提供说明页，不渲染 iframe。

#### Scenario: 说明信息完整

- **WHEN** 打开 `webpackPlugin`、`jestDemo`、`mockDemo`、`plop`、`nodeCli` 任一详情
- **THEN** 展示模块说明、技术栈、外部源码路径、本地运行命令与核心代码片段，并提示「此模块需在本地运行，未嵌入预览」

### Requirement: 运行与安全复用

系统 SHALL 复用现有插件的 iframe 安全与握手机制。

#### Scenario: iframe 约束

- **WHEN** 运行可运行模块
- **THEN** iframe 使用 `sandbox="allow-scripts allow-same-origin allow-forms"`，具备 8 秒超时、重新加载、新窗口打开

#### Scenario: 依赖隔离

- **WHEN** 构建宿主
- **THEN** html2canvas、qrcode、fabric、css-doodle、three 只存在于 Vue 插件应用产物中，不进入宿主主包

## MODIFIED Requirements

### Requirement: 插件管理总览

`/plugins` SHALL 同时展示「Vue 插件」与「组件库插件」两类入口，统计数量随注册表变化；原有 3 个 Vue 插件的行为保持不变。

## REMOVED Requirements

无。
