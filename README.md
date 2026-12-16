# Frontend Function Management

可拓展的前端功能管理 Monorepo 基座：以「宿主应用 + 独立功能包」的方式组织前端功能，支持新模块即插即用、运行时启停、模块间事件通信与共享基础设施。

当前已内置账号登录与权限的最小体系（P0）：账号登录、账号管理与角色隔离，以及首页与功能管理入口，为后续承载更多功能项目提供统一入口；暂不含多管理员、注册、找回密码与功能级细粒度权限。

## 技术栈

- pnpm 10 Workspace + Catalog、Turborepo 2
- React 19 + React Router 7、Vite 7
- Node.js 24 + Fastify 5（`@fastify/cookie`）后端，本地 JSON 文件存储 + scrypt 密码哈希
- TypeScript 5.9（严格模式）、ESLint 9、Prettier 3
- Vitest 3、Changesets、husky + lint-staged

## 快速开始

```bash
pnpm install
cp apps/server/.env.example apps/server/.env.local   # 然后把 FFM_ADMIN_PASSWORD 改成自己的本地密码
pnpm dev
```

`pnpm dev` 会同时启动前端（http://localhost:5173）、后端（http://localhost:3001）与 Vue 插件应用（http://localhost:5174），前端通过 Vite 代理访问 `/api` 与 `/vue-plugins`。

打开 http://localhost:5173 会跳转到登录页。管理员用户名默认 `admin`，密码由本地 `apps/server/.env.local` 中的 `FFM_ADMIN_PASSWORD` 决定——**请不要把真实密码写入仓库中的任何文件**。

「邮件发送」功能需要额外的 SMTP 配置：在 `apps/server/.env.local` 中设置 `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM`（示例见 `apps/server/.env.example`）。未配置时页面会展示引导提示，发送与测试连接按钮不可用。

## CSS 效果模块

- 按分类浏览 CSS / 动画 / ECharts 效果，点击卡片可查看完整源码并一键复制。
- 管理员在新增或编辑效果时，可点击「运行代码」直接用当前 HTML / CSS / JS 生成预览（修改代码后重新运行即可）；可填写 CDN 链接（每行一个，`.css` 或 `<link>` 作为样式引入，其余作为脚本引入）。
- 需要图片的效果可在表单中上传素材（PNG / JPEG / GIF / WebP，单张 ≤ 5MB），素材只属于当前效果，可重命名、删除，并可一键插入到 HTML / CSS 代码；图片与索引保存在 `apps/server/data/css-effect-assets/`，属本地数据，不入库。

## 插件管理模块

- 与「功能管理」「CSS 效果」平级的一级菜单，入口为 `/plugins`，集中展示非 React 技术栈插件。
- 当前内置 3 个 Vue 3 插件实例：响应式计数器（`/plugins/vue-counter`）、待办清单（`/plugins/vue-todo`）、数据看板（`/plugins/vue-progress`）。
- Vue 插件由独立的 `apps/vue-plugins`（Vite + Vue Router hash 模式）构建为静态产物，放在 `apps/web/public/vue-plugins/vue-demo/`，宿主通过同源 iframe 加载；开发态由 Vite 代理 `/vue-plugins` → `http://localhost:5174`。
- iframe 使用最小权限 sandbox，加载完成后由插件发送 `ffm:vue-plugin-ready` 消息，宿主校验来源与 `pluginId` 后结束加载态；8 秒未握手会展示重试提示。
- 构建产物目录已被 `.gitignore` 忽略；单独构建插件产物可执行 `pnpm --filter @repo/vue-plugins build:assets`。

### 组件库插件

「插件管理 → 组件库插件」（`/plugins/libraries`）登记了外部仓库 `feature-plugins-libraries` 的 11 个模块：

- 可运行实例（同源 iframe）：html2canvas 截图、qrcode 二维码、fabric 签名、CSS-Doodle 动画、Three.js 3D、Canvas 数据转图片。
- 本地运行说明：webpackPlugin、jestDemo、mockDemo、plop、nodeCli，只展示元数据、源码路径、运行命令与核心代码片段。
- 可运行实例在 `apps/vue-plugins/src/views/libraries/` 中重建，外部旧工程代码不复制进本仓库。

## 目录结构

```text
apps/
  web/                     # 插件化宿主应用（首页、功能管理、账号管理）
  server/                  # 本地 Node 后端：认证与账号 API（data/ 为本地数据，不入库）
  vue-plugins/             # 独立 Vue 3 插件实例应用（构建产物由宿主 iframe 托管）
packages/
  core/                    # 功能注册表、事件总线、React 运行时
  contracts/               # 前后端共享的角色、账号 DTO、错误码与校验常量
  ui/                      # 共享组件与设计令牌
  utils/                   # 通用工具
  css-effect/              # 平台模块：CSS 效果 / 动画 / ECharts 资产库（与功能管理平级）
  plugin-hub/              # 平台模块：插件管理（Vue 插件注册、iframe 运行与握手）
  features/                # 所有功能包（feature-*）统一收在此目录
    feature-dashboard/       # 示例功能：概览
    feature-activity/        # 示例功能：活动流
    feature-demo/            # 示例功能：示例页
    feature-relationship/    # 示例功能：中文亲戚关系计算器
    feature-heatmap/         # 示例功能：Heat.js 数据热力图
    feature-annotation/      # 示例功能：Fabric.js 图片标注
    feature-pdf-export/      # 示例功能：dompdf.js 网页转 PDF
    feature-infographic/     # 示例功能：AntV 信息图
    feature-guide/           # 示例功能：intro.js 新手引导
    feature-i18n-converter/  # 示例功能：JSON 与 Excel 国际化数据互转
    feature-mail/            # 示例功能：Nodemailer 邮件发送（需配置 SMTP）
   feature-bg-removal/      # 示例功能：@imgly 本地图片抠图（浏览器端去背景）
   feature-cesium-globe/    # 示例功能：Cesium 3D 地球（OSM 底图，无需 Ion Token）
   feature-fullpage-scroll/ # 示例功能：全屏滚动与分屏切换
   feature-lazy-load/       # 示例功能：IntersectionObserver 图片懒加载
   feature-route-transition/# 示例功能：路由/页面切换过渡动画
   feature-local-storage/   # 示例功能：localforage 本地存储与 TTL 封装
  eslint-config/           # 共享 ESLint 配置
  FEATURE_INTEGRATION.md   # 功能接入文档（新增功能前必读）
```

## 常用命令

| 命令                              | 说明                                        |
| --------------------------------- | ------------------------------------------- |
| `pnpm dev`                        | 同时启动前后端（5173 / 3001）               |
| `pnpm build`                      | 构建全部包与应用（先构建 Vue 插件静态产物） |
| `pnpm lint`                       | ESLint 检查                                 |
| `pnpm typecheck`                  | TypeScript 类型检查                         |
| `pnpm test`                       | Vitest 单元测试                             |
| `pnpm check`                      | lint + typecheck + test + build             |
| `pnpm format`                     | Prettier 格式化                             |
| `pnpm --filter @repo/server dev`  | 只启动后端（读取 `.env.local`）             |
| `pnpm --filter @repo/server test` | 只运行后端测试                              |
| `pnpm --filter @repo/web dev`     | 只启动前端宿主                              |
| `pnpm changeset`                  | 创建变更记录                                |

## 账号与权限

- 角色分为 `admin`（管理员）与 `viewer`（查看者）。
- 管理员：可新增、编辑、删除账号，并可访问「功能管理」启停功能模块。
- 查看者：只能浏览账号列表与各功能页面，看不到也无法访问「功能管理」。
- 内置管理员由 `FFM_ADMIN_USERNAME`（默认 `admin`）指定，密码只从本地环境变量 `FFM_ADMIN_PASSWORD` 读取；管理员账号不落盘、不可编辑或删除。
- 登录状态由 HttpOnly Cookie 维持，会话保存在后端内存中，服务重启后需要重新登录（P0 预期行为）。
- 登录成功后进入首页 `/`：展示角色、功能与插件统计，提供 CSS 效果、插件管理、账号管理等快捷入口，并列出全部功能模块；侧边栏展示各已启用功能，账号管理固定在菜单最底部。

安全提示：`apps/server/.env.local` 与 `apps/server/data/` 均已被 `.gitignore` 忽略，仓库只提供占位用的 `apps/server/.env.example`；请不要提交真实密码或账号数据文件。

## 扩展功能

新增功能模块前必须先阅读 [packages/FEATURE_INTEGRATION.md](./packages/FEATURE_INTEGRATION.md)，其中说明了 React 原生接入方式，以及 HTML/CSS/JS、Vue、ECharts、Node 项目如何通过静态资源、iframe 或独立服务接入。

React 功能的标准流程：新建 `packages/features/feature-*` 包并导出 `defineFeature` 契约、在 `apps/web/src/features.ts` 注册、在 `apps/web/package.json` 添加工作区依赖。

更完整的架构契约、编码规范与 AI 协作约定见 [AGENTS.md](./AGENTS.md)。
