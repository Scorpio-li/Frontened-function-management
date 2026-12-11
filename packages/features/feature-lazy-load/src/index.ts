import { defineFeature } from '@repo/core';

import { LazyLoadPage } from './LazyLoadPage';

export const lazyLoadFeature = defineFeature({
  id: 'lazy-load',
  name: '图片懒加载',
  description:
    '基于 IntersectionObserver 的图片懒加载：进入视口后再写入真实地址，支持动态追加列表。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '用 IntersectionObserver 观察图片，进入视口后把 data-src 写入 src 并 unobserve。',
      code: `const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const image = entry.target as HTMLImageElement;
      const realSrc = image.dataset.src;
      if (!realSrc) return;
      image.src = realSrc;
      observer.unobserve(image);
    });
  },
  { root: scrollContainerRef.current, threshold: 0.1 },
);

// 组件卸载时释放观察器
return () => observer.disconnect();`,
    },
    {
      text: '列表变化（追加 / 重置）后重新 observe 新元素，已加载的元素跳过以免重复处理。',
      code: `useEffect(() => {
  const observer = new IntersectionObserver(handleIntersect, { root, threshold: 0.1 });

  elementsRef.current.forEach((image, id) => {
    if (!loadedRef.current.has(id)) observer.observe(image);
  });

  return () => observer.disconnect();
}, [items]);`,
    },
    {
      text: '保留原生 loading="lazy" 作为兜底，并在图片上预留固定宽高比避免布局抖动。',
      code: `<img
  data-src={realSrc}
  src={PLACEHOLDER_IMAGE}
  loading="lazy"
  width={640}
  height={400}
  alt="示例图片"
/>`,
    },
    {
      text: '在宿主注册功能。',
      code: `// apps/web/src/features.ts
import { lazyLoadFeature } from '@repo/feature-lazy-load';
export const featureRegistry = new FeatureRegistry([..., lazyLoadFeature]);`,
    },
    {
      text: '添加工作区依赖并安装。',
      code: `// apps/web/package.json
"@repo/feature-lazy-load": "workspace:*"

pnpm install`,
    },
    {
      text: '运行全量检查验证接入结果。',
      code: 'pnpm check',
    },
  ],
  routes: [{ path: '', label: '图片懒加载', element: LazyLoadPage }],
});
