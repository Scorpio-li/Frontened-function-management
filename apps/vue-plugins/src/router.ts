import type { Component } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import CounterView from './views/CounterView.vue';
import ProgressView from './views/ProgressView.vue';
import TodoView from './views/TodoView.vue';
import CssDoodleView from './views/libraries/CssDoodleView.vue';
import ImageView from './views/libraries/ImageView.vue';
import QrcodeView from './views/libraries/QrcodeView.vue';
import SignatureView from './views/libraries/SignatureView.vue';
import SnapshotView from './views/libraries/SnapshotView.vue';
import ThreeView from './views/libraries/ThreeView.vue';

/** 导航分组：App.vue 按此顺序渲染两组子菜单，新增分组只需扩展此联合类型 */
export type VuePluginGroup = 'Vue 插件' | '组件库插件';

/** 单个 Vue 插件实例的路由与展示信息 */
export interface VuePluginView {
  /** 插件 id，需与宿主插件注册表一致，用于 ready 握手消息 */
  pluginId: string;
  path: string;
  label: string;
  title: string;
  summary: string;
  /** 导航分组，避免基础示例与组件库示例混在一排 */
  group: VuePluginGroup;
  component: Component;
}

export const pluginViews: VuePluginView[] = [
  {
    pluginId: 'vue-counter',
    path: '/counter',
    label: '计数器',
    title: 'Vue 响应式计数器',
    summary: 'ref 管理状态、computed 派生双倍值、watch 记录每次变化，演示组合式 API 的数据流。',
    group: 'Vue 插件',
    component: CounterView,
  },
  {
    pluginId: 'vue-todo',
    path: '/todo',
    label: '待办清单',
    title: 'Vue 待办清单',
    summary: 'v-model 双向绑定、列表渲染与 localStorage 持久化，刷新 iframe 后数据依然保留。',
    group: 'Vue 插件',
    component: TodoView,
  },
  {
    pluginId: 'vue-progress',
    path: '/progress',
    label: '数据看板',
    title: 'Vue 数据看板',
    summary: '响应式数据驱动纯 CSS 柱状图，切换数据集与数值变化都有过渡动画，不依赖图表库。',
    group: 'Vue 插件',
    component: ProgressView,
  },
  {
    pluginId: 'library-html2canvas',
    path: '/libraries/snapshot',
    label: '截图',
    title: 'html2canvas 前端截图',
    summary: '把 DOM 卡片按像素重绘到 canvas，实时预览并导出 PNG，全程在浏览器内完成。',
    group: '组件库插件',
    component: SnapshotView,
  },
  {
    pluginId: 'library-qrcode',
    path: '/libraries/qrcode',
    label: '二维码',
    title: '二维码生成',
    summary: 'qrcode 的 toCanvas 把文本编码为二维码，支持重新生成、清空与下载 PNG。',
    group: '组件库插件',
    component: QrcodeView,
  },
  {
    pluginId: 'library-fabric',
    path: '/libraries/signature',
    label: '签名',
    title: 'fabric 可视化签名',
    summary: 'fabric 画布的 freeDrawingMode 实现鼠标与触摸手写，可调笔迹粗细并导出透明底 PNG。',
    group: '组件库插件',
    component: SignatureView,
  },
  {
    pluginId: 'library-css-doodle',
    path: '/libraries/css-doodle',
    label: 'CSS-Doodle',
    title: 'CSS-Doodle 动画',
    summary: '运行时动态创建 css-doodle 自定义元素，用网格函数生成可切换的生成式图案。',
    group: '组件库插件',
    component: CssDoodleView,
  },
  {
    pluginId: 'library-three',
    path: '/libraries/three',
    label: '3D 场景',
    title: 'Three.js 3D 场景',
    summary: 'Three.js 搭建场景、相机与灯光，立方体自动旋转，尺寸随容器变化自适应。',
    group: '组件库插件',
    component: ThreeView,
  },
  {
    pluginId: 'library-data-to-image',
    path: '/libraries/image',
    label: '图表转图片',
    title: 'Canvas 数据转图片',
    summary: '不依赖图表库，原生 Canvas 2D 绘制带渐变柱与坐标轴的柱状图，一键导出 PNG。',
    group: '组件库插件',
    component: ImageView,
  },
];

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/counter' },
  ...pluginViews.map<RouteRecordRaw>((view) => ({
    path: view.path,
    name: view.pluginId,
    component: view.component,
    meta: { pluginId: view.pluginId },
  })),
  // 未知地址统一回到计数器，避免 iframe 内出现空白页。
  { path: '/:pathMatch(.*)*', redirect: '/counter' },
];

export const router = createRouter({
  // hash 路由：不与宿主 History 路由冲突，iframe 内刷新也不会 404。
  history: createWebHashHistory(),
  routes,
});
