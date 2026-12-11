import { defineFeature } from '@repo/core';

import { FullPageScrollPage } from './FullPageScrollPage';

export const fullPageScrollFeature = defineFeature({
  id: 'fullpage-scroll',
  name: '全屏滚动与分屏切换',
  description:
    '固定高度的分屏容器，通过 translateY 位移在 4 屏内容间切换，支持滚轮、触摸、键盘与指示点导航。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '容器固定高度并隐藏溢出，内部用 translateY 位移切换分屏。',
      code: `<div className="viewport"> {/* height: 560px; overflow: hidden */}
  <div
    style={{
      height: '100%',
      transition: 'transform 700ms',
      transform: \`translateY(-\${index * 100}%)\`,
    }}
  >
    {sections.map((item) => (
      <section key={item.id} style={{ height: '100%' }}>
        {item.title}
      </section>
    ))}
  </div>
</div>`,
    },
    {
      text: '用原生 wheel / touch 监听驱动切屏，并做 700ms 节流锁定。',
      code: `// React 的 onWheel 是 passive 监听，preventDefault 无效，必须用原生 addEventListener
container.addEventListener('wheel', handleWheel, { passive: false });
container.addEventListener('touchstart', handleTouchStart, { passive: true });
container.addEventListener('touchend', handleTouchEnd, { passive: true });
window.addEventListener('keydown', handleKeyDown);

// 清理函数中逐个移除，避免内存泄漏
return () => {
  container.removeEventListener('wheel', handleWheel);
  container.removeEventListener('touchstart', handleTouchStart);
  container.removeEventListener('touchend', handleTouchEnd);
  window.removeEventListener('keydown', handleKeyDown);
};

function step(direction: 1 | -1) {
  if (Date.now() - lastNavRef.current < 700) return; // 过渡期间锁定
  const next = indexRef.current + direction;
  if (next < 0 || next >= sections.length) return; // 首屏向上 / 末屏向下直接返回
  lastNavRef.current = Date.now();
  indexRef.current = next;
  setIndex(next);
}`,
    },
    {
      text: '尊重 prefers-reduced-motion：去掉过渡时长但仍保留切换能力。',
      code: `const query = window.matchMedia('(prefers-reduced-motion: reduce)');

<div
  style={{
    transform: \`translateY(-\${index * 100}%)\`,
    transitionDuration: query.matches ? '0ms' : '700ms',
  }}
/>`,
    },
    {
      text: '在宿主注册功能。',
      code: `// apps/web/package.json
"@repo/feature-fullpage-scroll": "workspace:*"

// apps/web/src/features.ts
export const featureRegistry = new FeatureRegistry([fullPageScrollFeature]);

pnpm install`,
    },
    {
      text: '运行全量检查验证接入结果。',
      code: 'pnpm check',
    },
  ],
  routes: [{ path: '', label: '全屏滚动', element: FullPageScrollPage }],
});
