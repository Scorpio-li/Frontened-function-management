import { defineFeature } from '@repo/core';

import { RouteTransitionPage } from './RouteTransitionPage';

export const routeTransitionFeature = defineFeature({
  id: 'route-transition',
  name: '路由过渡',
  description:
    '演示 fade / slide / scale / scale-slide 四种页面过渡动画，并给出 React Router 的接入方式。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '用 useLocation 取当前路径，并把 location.pathname 作为动画容器的 key。',
      code: `import { Outlet, useLocation } from 'react-router';

export function AnimatedOutlet() {
  const location = useLocation();

  // 路径变化 → key 变化 → 容器重新挂载 → 进入动画重放
  return (
    <div key={location.pathname} className="ffm-route-transition-page">
      <Outlet />
    </div>
  );
}`,
    },
    {
      text: '在样式表中声明过渡类与关键帧，离场 / 入场各一条。',
      code: `.ffm-route-transition-page {
  animation: ffm-route-transition-fade-enter 420ms both;
}

@keyframes ffm-route-transition-fade-enter {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes ffm-route-transition-fade-leave {
  from { opacity: 1; }
  to { opacity: 0; }
}`,
    },
    {
      text: '手动编排 enter / leave 时，先播离场动画再替换内容，并清理定时器。',
      code: `setPhase('leaving');
timerRef.current = window.setTimeout(() => {
  setPageKey((previous) => (previous === 'A' ? 'B' : 'A'));
  setPhase('entering');
  timerRef.current = window.setTimeout(() => setPhase('idle'), 420);
}, 420);

useEffect(() => () => {
  if (timerRef.current !== null) window.clearTimeout(timerRef.current);
}, []);`,
    },
    {
      text: '尊重 prefers-reduced-motion：匹配时直接切换内容，不播放动画。',
      code: `const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduced) {
  setPageKey((previous) => (previous === 'A' ? 'B' : 'A'));
  return;
}`,
    },
    {
      text: '在宿主注册功能并运行全量检查。',
      code: `// apps/web/package.json
"@repo/feature-route-transition": "workspace:*"

// apps/web/src/features.ts
export const featureRegistry = new FeatureRegistry([routeTransitionFeature]);

pnpm install
pnpm check`,
    },
  ],
  routes: [{ path: '', label: '路由过渡', element: RouteTransitionPage }],
});
