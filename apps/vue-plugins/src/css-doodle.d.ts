/**
 * css-doodle 没有官方类型声明，这里只做最小兜底。
 * 用法：在组件顶部 `import 'css-doodle'` 触发自定义元素注册，
 * 页面通过模板里的 <css-doodle> 渲染（vite 已配置 isCustomElement），
 * 组件只使用元素的 textContent 与 update()，不直接使用其导出。
 */
declare module 'css-doodle';
