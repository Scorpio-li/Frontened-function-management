# 插件管理（Vue 插件实例）Spec

## Why

平台已支持 React 功能包与 CSS 效果平台模块，但缺少「非 React 技术栈插件」的统一入口。需要一个与「功能管理」平级的一级菜单「插件管理」，集中展示并通过 iframe 运行真实的 Vue 3 插件实例，验证异构项目接入路径。

## What Changes

- 新增平台模块 `@repo/plugin-hub`（侧边栏一级菜单「插件管理」，与「CSS 效果」平级），包含：
  - 插件总览页：插件卡片、技术栈标签、版本、打开入口与接入说明。
  - 插件详情页：iframe 运行 Vue 插件，提供刷新、新窗口打开、加载态 / 超时重试。
  - 动态子菜单：总览 + 每个 Vue 插件实例。
- 新增独立 Vue 3 应用 `apps/vue-plugins`（Vite + Vue Router hash 模式），内置 3 个插件实例：
  1. `vue-counter` 响应式计数器（ref / computed / watch）。
  2. `vue-todo` 待办清单（v-model、列表渲染、localStorage 持久化）。
  3. `vue-progress` 数据看板（纯 CSS/SVG 柱状图，响应式数据）。
- Vue 应用构建产物输出到 `apps/web/public/vue-plugins/vue-demo/`，由宿主同源托管；开发态通过 Vite 代理 `/vue-plugins` → `http://localhost:5174`。
- 宿主注册：`apps/web/src/platforms.ts` 增加 `pluginHubPlatform`；`apps/web/vite.config.ts` 增加代理；根 `build` 脚本先构建 Vue 插件产物。
- 同步 README、AGENTS.md、FEATURE_INTEGRATION.md 与 specs 索引。
- 不修改 `FeatureRegistry` 与「功能管理」逻辑；不引入 Vue 到宿主 React 包内。

## Impact

- 影响能力：平台模块注册、侧边栏导航、插件运行与构建流程。
- 影响代码：
  - 新增 `packages/plugin-hub/`、`apps/vue-plugins/`
  - 修改 `apps/web/src/platforms.ts`、`apps/web/src/components/AppShell.tsx`（仅类型/渲染兼容，如需）、`apps/web/vite.config.ts`、`apps/web/package.json`
  - 修改根 `package.json`、`turbo.json`、`pnpm-workspace.yaml`（catalog）、`.gitignore`
  - 文档：`README.md`、`AGENTS.md`、`packages/FEATURE_INTEGRATION.md`、`.trae/specs/README.md`

## ADDED Requirements

### Requirement: 一级菜单「插件管理」

系统 SHALL 在侧边栏提供与「功能管理」「CSS 效果」平级的一级菜单「插件管理」，支持折叠，并包含「插件总览」及各 Vue 插件实例的二级入口。

#### Scenario: 菜单可见与跳转

- **WHEN** 已登录用户打开侧边栏并展开「插件管理」
- **THEN** 可见「插件总览」与 3 个 Vue 插件名称，点击后分别进入 `/plugins` 与 `/plugins/<pluginId>`，当前项高亮

#### Scenario: 未登录访问

- **WHEN** 未登录用户直接访问 `/plugins` 或 `/plugins/<pluginId>`
- **THEN** 按现有认证守卫跳转 `/login`，登录后回跳原地址

### Requirement: 插件总览

系统 SHALL 在 `/plugins` 展示插件卡片，包含名称、说明、技术栈（Vue 3）、版本、标签与「打开插件」按钮，并展示 iframe 接入说明与复用步骤。

#### Scenario: 插件信息完整

- **WHEN** 用户进入插件总览
- **THEN** 每个插件卡片展示名称、说明、版本与 Vue 3 标签，点击「打开插件」进入对应详情页

### Requirement: Vue 插件实例运行

系统 SHALL 在 `/plugins/:pluginId` 通过同源 iframe 运行对应 Vue 插件，iframe 具备固定高度、加载态、超时提示与重试能力。

#### Scenario: 正常加载

- **WHEN** 用户打开任一已注册插件
- **THEN** iframe 加载 `/vue-plugins/vue-demo/#/<view>`，显示 Vue 页面内容，加载态消失

#### Scenario: 通信握手

- **WHEN** Vue 插件挂载完成
- **THEN** 通过 `postMessage` 发送 `ffm:vue-plugin-ready`，宿主校验 `event.origin` 与消息类型后结束加载态

#### Scenario: 加载失败

- **WHEN** iframe 8 秒内未完成握手或加载失败
- **THEN** 展示超时/失败提示，提供「重新加载」与「新窗口打开」按钮

#### Scenario: 未知插件

- **WHEN** 访问不存在的 `pluginId`
- **THEN** 展示空状态与返回插件总览的入口，不渲染空白 iframe

### Requirement: Vue 插件示例应用

系统 SHALL 提供独立 Vue 3 应用，包含 3 个可交互插件实例，构建产物可被宿主同源托管。

#### Scenario: 三个实例可用

- **WHEN** 分别打开 `vue-counter`、`vue-todo`、`vue-progress`
- **THEN** 计数器可增减/重置并显示计算值；待办可新增、勾选、删除且刷新后保留；看板柱状图随数据变化

#### Scenario: 同源与路由隔离

- **WHEN** Vue 应用运行在 iframe 内
- **THEN** 使用 hash 路由，不污染宿主 History；资源均以 `/vue-plugins/vue-demo/` 为 base 加载

### Requirement: 开发与构建集成

系统 SHALL 支持开发态与生产态的插件资源加载，且不将 Vue 打包进宿主 React 产物。

#### Scenario: 开发态

- **WHEN** 执行 `pnpm dev`
- **THEN** 宿主 5173 与 Vue 应用 5174 同时启动，宿主通过代理访问 `/vue-plugins/vue-demo/`

#### Scenario: 生产构建

- **WHEN** 执行 `pnpm build`
- **THEN** 先构建 Vue 应用产物到 `apps/web/public/vue-plugins/vue-demo/`，再构建宿主，`dist` 中包含插件静态资源

#### Scenario: 产物不入库

- **WHEN** 构建完成
- **THEN** `apps/web/public/vue-plugins/` 被 `.gitignore` 忽略，仓库不新增构建产物

### Requirement: iframe 安全约束

系统 SHALL 使用最小权限 sandbox 运行插件，并校验消息来源。

#### Scenario: 安全属性

- **WHEN** 渲染插件 iframe
- **THEN** `sandbox="allow-scripts allow-same-origin allow-forms"`，不授予 top navigation，消息处理校验 `event.origin`

## MODIFIED Requirements

### Requirement: 平台模块注册

`apps/web/src/platforms.ts` SHALL 以统一的 `PlatformModule` 结构注册多个平台模块（`css-effect`、`plugin-hub`），侧边栏与路由按数组顺序渲染，行为与现有 CSS 效果模块一致。

## REMOVED Requirements

无。
