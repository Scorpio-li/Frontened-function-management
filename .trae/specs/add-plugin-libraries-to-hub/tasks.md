# Tasks

- [x] Task 1: 扩充 Vue 插件应用，新增 6 个可运行组件库实例
  - [x] SubTask 1.1: 在 `pnpm-workspace.yaml` catalog 增加 `html2canvas`、`qrcode`、`@types/qrcode`、`fabric`、`css-doodle`、`three`、`@types/three`，并在 `apps/vue-plugins/package.json` 以 `catalog:` 引用
  - [x] SubTask 1.2: 新增 `/libraries/snapshot`（html2canvas：区域截图、预览、下载 PNG）
  - [x] SubTask 1.3: 新增 `/libraries/qrcode`（输入文本生成二维码，支持中文，重新生成/清空）
  - [x] SubTask 1.4: 新增 `/libraries/signature`（fabric 画布签名，清除、导出 PNG，卸载 dispose）
  - [x] SubTask 1.5: 新增 `/libraries/css-doodle`（css-doodle 动画图案，局部样式隔离）
  - [x] SubTask 1.6: 新增 `/libraries/three`（Three.js 立方体场景，自适应尺寸，卸载释放 renderer/geometry）
  - [x] SubTask 1.7: 新增 `/libraries/image`（Canvas 绘制柱状图并导出 PNG）
  - [x] SubTask 1.8: 更新 `router.ts` 与 `App.vue` 导航/说明，确保每个视图切换后发送 `ffm:vue-plugin-ready` 且 pluginId 正确

- [x] Task 2: 扩充 `packages/plugin-hub` 的组件库插件能力
  - [x] SubTask 2.1: 在 `src/plugins.ts` 新增 `LibraryPluginEntry`（id/name/description/sourceVersion/tags/sourcePath/command/snippets/runnable/view/iframeSrc）与 11 个注册项
  - [x] SubTask 2.2: 新增 `src/LibraryPluginsPage.tsx` 列表页：11 张卡片、可运行/说明标识、来源版本、按钮跳转详情、接入说明
  - [x] SubTask 2.3: 新增 `src/LibraryPluginPage.tsx` 详情页：可运行模块复用 iframe 握手/超时/刷新/新窗口；不可运行模块展示说明、源码路径、运行命令、代码片段与「需本地运行」提示；未知 id 空状态
  - [x] SubTask 2.4: 更新 `src/index.ts` 路由与 `useNavItems`：新增 `/plugins/libraries`（静态项）与 `/plugins/libraries/:libraryId`（hidden），保持现有 Vue 插件路由不变
  - [x] SubTask 2.5: 更新 `src/PluginHubPage.tsx` 总览：增加「组件库插件」入口卡片与数量统计
  - [x] SubTask 2.6: 样式全部组件内 `<style>`、`ffm-plugin-hub-` 前缀，复用 `@repo/ui` 组件，无全局 CSS

- [x] Task 3: 安装依赖并验证构建
  - [x] SubTask 3.1: `pnpm install`，确认新增依赖不升级既有版本
  - [x] SubTask 3.2: `pnpm --filter @repo/vue-plugins typecheck` 与 `pnpm --filter @repo/plugin-hub typecheck`
  - [x] SubTask 3.3: `pnpm build`，确认 6 个实例产物位于 `apps/web/public/vue-plugins/vue-demo/`，宿主主包无 html2canvas/qrcode/fabric/three 大包

- [x] Task 4: 文档同步
  - [x] SubTask 4.1: README 的「插件管理模块」补充组件库插件说明与 11 个模块清单
  - [x] SubTask 4.2: AGENTS.md 平台模块说明补充组件库插件注册方式
  - [x] SubTask 4.3: FEATURE_INTEGRATION.md 说明旧工程「重建实例 + 元数据登记」的接入方式
  - [x] SubTask 4.4: `.trae/specs/README.md` 登记本需求

- [x] Task 5: 端到端验证
  - [x] SubTask 5.1: `pnpm dev` 下进入 `/plugins/libraries`，11 张卡片完整
  - [x] SubTask 5.2: 逐一验证 6 个可运行实例（截图、二维码、签名、css-doodle、Three.js、导出图片），iframe 无报错
  - [x] SubTask 5.3: 验证 5 个说明页展示源码路径/命令/片段且无 iframe
  - [x] SubTask 5.4: 验证未知 libraryId、8 秒超时重试、页面刷新后行为正常
  - [x] SubTask 5.5: 运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check` 与 `pnpm format:check`

# Task Dependencies

- Task 2 依赖 Task 1 的路由 view 与 ready 消息约定
- Task 3 依赖 Task 1、Task 2 完成后执行
- Task 4 可与 Task 2 并行，Task 5 依赖 Task 1–4
- Task 1 的 6 个视图彼此独立，可并行开发
