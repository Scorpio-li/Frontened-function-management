import { defineFeature } from '@repo/core';

import { BgRemovalPage } from './BgRemovalPage';

export const bgRemovalFeature = defineFeature({
  id: 'bg-removal',
  name: '本地图片抠图',
  description: '基于 @imgly/background-removal 在浏览器内完成去背景，图片不上传服务器。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '在功能包中安装抠图依赖（模型通过 CDN 按需下载，不进包体）。',
      code: 'pnpm add @imgly/background-removal',
    },
    {
      text: '用动态 import 加载抠图库，避免首屏引入体积较大的推理运行时。',
      code: `const { removeBackground } = await import('@imgly/background-removal');

const blob = await removeBackground(file, {
  model: 'isnet_fp16',
  proxyToWorker: false,
  progress: (key, current, total) => {
    console.log(key, current, total);
  },
});`,
    },
    {
      text: 'model 决定模型精度与体积（isnet_fp16 更轻量）；不传 publicPath 时使用库默认的 CDN 模型地址，离线部署时把 publicPath 指向自建模型目录。',
      code: `// 离线部署：把模型文件放到宿主 public 目录下再指过去
await removeBackground(file, {
  publicPath: '/models/bg-removal/',
  model: 'isnet_fp16',
});`,
    },
    {
      text: '用 URL.createObjectURL 生成预览地址，替换结果或组件卸载时 revoke 旧地址，避免内存泄漏。',
      code: `const url = URL.createObjectURL(blob);
// 替换预览或组件卸载时
URL.revokeObjectURL(url);`,
    },
    {
      text: '在宿主注册该功能。',
      code: `// apps/web/src/features.ts
export const featureRegistry = new FeatureRegistry([bgRemovalFeature]);`,
    },
    {
      text: '运行全量检查验证接入结果。',
      code: 'pnpm check',
    },
  ],
  routes: [{ path: '', label: '抠图', element: BgRemovalPage }],
});
