# Checklist

- [x] 侧边栏「插件管理」下新增「组件库插件」入口，路由 `/plugins/libraries` 可访问
- [x] 列表页展示 11 个模块卡片，名称、说明、来源版本/「—」、标签齐全
- [x] 可运行模块显示「运行示例」，构建/CLI 模块显示「查看说明」
- [x] `html2canvas` 实例可生成截图、预览并下载 PNG
- [x] `qrcode` 实例可对中文输入生成二维码并重新生成
- [x] `fabric` 实例支持绘制签名、清除、导出 PNG
- [x] `css-doodle` 实例动画正常，样式不影响宿主
- [x] `three` 实例渲染 3D 场景，切换路由后无残留 canvas/RAF
- [x] `dataToImage` 实例用 Canvas 绘图并成功导出图片
- [x] 5 个说明页展示源码路径、运行命令、代码片段与「未嵌入预览」提示
- [x] 未知 libraryId 展示空状态与返回入口，不渲染 iframe
- [x] iframe 带 sandbox、8 秒超时、重新加载、新窗口打开
- [x] 宿主生产主包不含 html2canvas/qrcode/fabric/three 依赖
- [x] `pnpm build` 产物包含 6 个实例页面，`apps/web/dist/vue-plugins/vue-demo/index.html` 可加载
- [x] README、AGENTS.md、FEATURE_INTEGRATION.md、specs 索引已同步
- [x] `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check`、`pnpm format:check` 全部通过
- [x] viewer 账号可访问组件库插件列表与可运行实例（只读）
