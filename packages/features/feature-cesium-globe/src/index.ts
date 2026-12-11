import { defineFeature } from '@repo/core';

import { CesiumGlobePage } from './CesiumGlobePage';

export const cesiumGlobeFeature = defineFeature({
  id: 'cesium-globe',
  name: 'Cesium 3D 地球',
  description: '动态加载 Cesium，用 OpenStreetMap 影像渲染可交互的三维地球，无需 Ion Token。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '在功能包中安装 Cesium。',
      code: 'pnpm add cesium',
    },
    {
      text: '在加载 Cesium 之前设置静态资源根目录，让 Worker、Assets 与 widgets.css 从同一版本目录读取。',
      code: `const BASE = 'https://cdn.jsdelivr.net/npm/cesium@1.148.1/Build/Cesium/';
(window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = BASE;`,
    },
    {
      text: '动态 import 并初始化 Viewer：用 OpenStreetMap 影像作底图，关闭全部默认控件。',
      code: `const Cesium = await import('cesium');

const viewer = new Cesium.Viewer(container, {
  baseLayer: new Cesium.ImageryLayer(
    new Cesium.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' }),
  ),
  animation: false,
  timeline: false,
  baseLayerPicker: false,
  geocoder: false,
  homeButton: false,
  sceneModePicker: false,
  navigationHelpButton: false,
  fullscreenButton: false,
  infoBox: false,
  selectionIndicator: false,
});`,
    },
    {
      text: 'Ion Token 只能从环境变量读取（VITE_CESIUM_ION_TOKEN），禁止硬编码到源码或提交到仓库；未配置时地形与建筑图层不可用，地球仍可浏览。',
      code: `const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
if (token) {
  Cesium.Ion.defaultAccessToken = token;
}`,
    },
    {
      text: '相机飞行到目标城市（经纬度 + 高度，单位米）。',
      code: `viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(116.39, 39.9, 800000),
  duration: 2,
});`,
    },
    {
      text: '组件卸载时销毁 viewer 并移除动态注入的样式，避免 WebGL 上下文泄漏。',
      code: `viewer.destroy();`,
    },
    {
      text: '在宿主注册该功能，并运行全量检查。',
      code: `// apps/web/src/features.ts
export const featureRegistry = new FeatureRegistry([cesiumGlobeFeature]);

pnpm check`,
    },
  ],
  routes: [{ path: '', label: '3D 地球', element: CesiumGlobePage }],
});
