# Tasks

- [x] Task 1: 搭建 Vue 插件示例应用 `apps/vue-plugins`
  - [x] SubTask 1.1: 创建 `@repo/vue-plugins`（Vite + Vue 3），`vite.config.ts` 设置 `base: '/vue-plugins/vue-demo/'`、dev 端口 5174、`outDir: '../web/public/vue-plugins/vue-demo'`（`emptyOutDir: true`）
  - [x] SubTask 1.2: 使用 vue-router hash 模式实现 `/counter`、`/todo`、`/progress` 三个视图与统一布局（导航、标题、技术栈标识）
  - [x] SubTask 1.3: 实现 `vue-counter`（ref/computed/watch、增减/重置）、`vue-todo`（新增/勾选/删除、localStorage）、`vue-progress`（纯 CSS/SVG 柱状图 + 数据切换）
  - [x] SubTask 1.4: 挂载完成后 `postMessage({ type: 'ffm:vue-plugin-ready', pluginId })` 到 `window.location.origin`
  - [x] SubTask 1.5: 补充 `package.json`（`dev`、`build:assets`、`typecheck`、`lint`）、`tsconfig.json`、`index.html`

- [x] Task 2: 创建插件管理平台模块 `packages/plugin-hub`
  - [x] SubTask 2.1: 定义 `VuePluginEntry`（id/name/description/version/view/tags）与 `plugins.ts` 注册 3 个插件，iframe 地址统一为 `/vue-plugins/vue-demo/#/<view>`
  - [x] SubTask 2.2: 实现 `PluginHubPage` 总览页（卡片、标签、打开按钮、iframe 接入说明）
  - [x] SubTask 2.3: 实现 `VuePluginPage` 详情页（返回、刷新、新窗口打开、iframe sandbox、8 秒超时重试、ready 消息校验、未知插件空状态）
  - [x] SubTask 2.4: 实现 `usePluginNavItems` 与 `pluginHubPlatform`（id `plugin-hub`、basePath `/plugins`、总览与隐藏的详情路由）
  - [x] SubTask 2.5: 样式全部组件内 `<style>`，类名以 `ffm-plugin-hub-` 前缀，复用 `@repo/ui` 的 PageHeader/Card/Button/Badge/EmptyState

- [x] Task 3: 宿主接入与构建/开发流程
  - [x] SubTask 3.1: `apps/web/src/platforms.ts` 注册 `pluginHubPlatform`，抽出统一 `PlatformModule` 类型
  - [x] SubTask 3.2: `apps/web/package.json` 增加 `"@repo/plugin-hub": "workspace:*"`
  - [x] SubTask 3.3: `apps/web/vite.config.ts` 增加 `/vue-plugins` → `http://localhost:5174` 代理
  - [x] SubTask 3.4: 根 `package.json` 的 `build` 改为先执行 `pnpm --filter @repo/vue-plugins build:assets` 再 `turbo run build`；`dev` 保持 turbo（Vue 应用自带 dev 任务）
  - [x] SubTask 3.5: `pnpm-workspace.yaml` catalog 增加 `vue`、`vue-router`、`@vitejs/plugin-vue`；`.gitignore` 增加 `apps/web/public/vue-plugins/`
  - [x] SubTask 3.6: 执行 `pnpm install`，确认 workspace 链接与锁文件更新

- [x] Task 4: 文档与索引同步
  - [x] SubTask 4.1: README 目录结构、常用命令与插件管理说明
  - [x] SubTask 4.2: AGENTS.md 目录结构与平台模块说明补充 `plugin-hub`、`apps/vue-plugins`
  - [x] SubTask 4.3: `packages/FEATURE_INTEGRATION.md` 的 Vue 章节补充本仓库真实示例路径与构建/代理要求
  - [x] SubTask 4.4: `.trae/specs/README.md` 登记本需求

- [x] Task 5: 验证
  - [x] SubTask 5.1: `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build` 全部通过
  - [x] SubTask 5.2: `pnpm dev` 下登录访问 `/plugins`，菜单、总览、3 个插件详情、刷新/新窗口、超时重试均正常，控制台无报错
  - [x] SubTask 5.3: 生产产物验证：`apps/web/dist/vue-plugins/vue-demo/index.html` 存在且可加载

# Task Dependencies

- Task 2 依赖 Task 1 的插件 id、view 与 ready 消息格式
- Task 3 依赖 Task 1（构建输出路径）与 Task 2（模块导出）
- Task 4、Task 5 依赖 Task 1–3 完成
- Task 1 与 Task 2 的类型/注册表可先按约定并行开发，联调在 Task 3 完成
