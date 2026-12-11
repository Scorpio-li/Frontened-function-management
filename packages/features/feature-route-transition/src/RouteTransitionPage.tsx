/**
 * 路由过渡演示页。
 * 职责：演示 fade / slide / scale / scale-slide 四种页面切换动画，并说明 React Router 的接入方式。
 * 依赖：@repo/ui（PageHeader / Card / Button / Badge），样式全部写在本文件 <style> 中。
 * 关键实现：
 *   - handleSwitch：参考 Vue transition，先给旧页面挂 leave 动画，结束后替换内容再播 enter 动画；
 *   - timerRef + useEffect：所有 setTimeout 都挂在同一个 ref 上，卸载时统一清除；
 *   - 易踩坑：动画期间必须禁用按钮，否则连续触发会覆盖 timer，出现动画重叠。
 */
import { useEffect, useRef, useState } from 'react';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

/** 动画时长，与 <style> 中的 animation-duration 保持一致。 */
const ANIMATION_MS = 420;

type TransitionKind = 'fade' | 'slide' | 'scale' | 'scale-slide';
type TransitionPhase = 'idle' | 'leaving' | 'entering';
type PageKey = 'A' | 'B';

interface TransitionOption {
  readonly kind: TransitionKind;
  readonly label: string;
  readonly description: string;
}

const TRANSITIONS = [
  { kind: 'fade', label: '淡入淡出', description: '只改变透明度，最克制，适合内容密度高的路由。' },
  {
    kind: 'slide',
    label: '左右滑入',
    description: '旧页面左移淡出、新页面从右侧滑入，适合平级页面切换。',
  },
  { kind: 'scale', label: '缩放', description: '从 0.92 放大到 1，适合弹层或卡片式页面。' },
  {
    kind: 'scale-slide',
    label: '缩放 + 滑入',
    description: '位移与缩放叠加，动感更强，适合演示类页面。',
  },
] as const satisfies readonly TransitionOption[];

interface PageContent {
  readonly badge: string;
  readonly title: string;
  readonly description: string;
  readonly points: readonly string[];
}

const PAGES: Record<PageKey, PageContent> = {
  A: {
    badge: '页面 A',
    title: '产品概览',
    description: '这里代表路由 /demo/a 的内容页，切换时先播放离场动画，动画结束后再替换为页面 B。',
    points: ['注册表驱动路由与导航', '功能包独立构建、按需启用', '事件总线负责跨模块通信'],
  },
  B: {
    badge: '页面 B',
    title: '团队协作',
    description: '这里代表路由 /demo/b 的内容页，返回页面 A 时会再次播放当前选中的过渡动画。',
    points: ['角色化导航与登录守卫', '共享 UI 组件与设计令牌', 'TypeScript 严格模式覆盖全仓'],
  },
};

const NEXT_PAGE: Record<PageKey, PageKey> = { A: 'B', B: 'A' };

const PHASE_LABEL: Record<TransitionPhase, string> = {
  idle: '空闲',
  leaving: '离场',
  entering: '入场',
};

const ROUTER_SNIPPET = `import { Outlet, useLocation } from 'react-router';

export function AnimatedOutlet() {
  const location = useLocation();

  // 路径变化 → key 变化 → 容器重新挂载 → 进入动画重放
  return (
    <div key={location.pathname} className="ffm-route-transition-page">
      <Outlet />
    </div>
  );
}`;

const ROUTER_CSS_SNIPPET = `/* 在宿主的全局样式里声明一次即可 */
.ffm-route-transition-page {
  animation: ffm-route-transition-fade-enter 420ms both;
}`;

/** 订阅系统「减少动态效果」偏好，并在偏好变化时同步。 */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);

    const handleChange = (event: MediaQueryListEvent): void => {
      setReduced(event.matches);
    };

    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  return reduced;
}

export function RouteTransitionPage() {
  const [kind, setKind] = useState<TransitionKind>('fade');
  const [pageKey, setPageKey] = useState<PageKey>('A');
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const reducedMotion = usePrefersReducedMotion();
  const timerRef = useRef<number | null>(null);

  // 卸载时清除所有挂起的定时器，避免对已卸载组件 setState
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const busy = phase !== 'idle';
  const option = TRANSITIONS.find((item) => item.kind === kind) ?? TRANSITIONS[0];
  const page = PAGES[pageKey];

  /** 先播离场动画，结束后替换内容并播放入场动画；减少动效时直接替换。 */
  function handleSwitch(): void {
    if (busy) {
      return;
    }

    if (reducedMotion) {
      setPageKey((previous) => NEXT_PAGE[previous]);
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    setPhase('leaving');
    timerRef.current = window.setTimeout(() => {
      setPageKey((previous) => NEXT_PAGE[previous]);
      setPhase('entering');

      timerRef.current = window.setTimeout(() => {
        setPhase('idle');
        timerRef.current = null;
      }, ANIMATION_MS);
    }, ANIMATION_MS);
  }

  const panelClassName = [
    'ffm-route-transition-panel',
    `ffm-route-transition-panel--${kind}`,
    phase === 'idle' ? '' : `ffm-route-transition-panel--${phase}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <PageHeader
        title="路由过渡"
        description="演示进入 / 离场动画的编排方式：先播放旧页面离场动画，替换内容后再播放新页面进入动画。"
        actions={<Badge tone={busy ? 'warning' : 'success'}>{`状态：${PHASE_LABEL[phase]}`}</Badge>}
      />

      <Card
        title="过渡效果演示"
        description="选择过渡类型后点击「切换页面」，动画期间按钮会被禁用，避免动画重叠。"
      >
        <div className="ffm-route-transition-types">
          {TRANSITIONS.map((item) => (
            <Button
              key={item.kind}
              size="sm"
              variant={item.kind === kind ? 'primary' : 'secondary'}
              disabled={busy}
              onClick={() => setKind(item.kind)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <p className="ffm-route-transition-caption">{option.description}</p>

        <div className="ffm-route-transition-preview">
          <div key={`${pageKey}-${kind}`} className={panelClassName}>
            <div className="ffm-route-transition-content">
              <Badge tone="info">{page.badge}</Badge>
              <h3 className="ffm-route-transition-title">{page.title}</h3>
              <p className="ffm-route-transition-text">{page.description}</p>
              <ul className="ffm-route-transition-list">
                {page.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="ffm-route-transition-toolbar">
          <p className="ffm-route-transition-status">
            当前内容：{page.badge} · 当前过渡：{option.label}
          </p>
          <Button onClick={handleSwitch} disabled={busy}>
            {busy ? '切换中…' : '切换页面'}
          </Button>
        </div>

        <p className="ffm-route-transition-hint">
          动画期间禁止再次触发切换；组件卸载时会清除挂起的定时器。
          {reducedMotion ? ' 已检测到系统「减少动态效果」，将直接替换内容。' : ''}
        </p>
      </Card>

      <Card
        title="React Router 接入方式"
        description="把动画容器包在路由出口外层，用 location.pathname 作为 key，每次跳转都会重新挂载并重放进入动画。"
      >
        <pre className="ffm-route-transition-code">{ROUTER_SNIPPET}</pre>
        <pre className="ffm-route-transition-code">{ROUTER_CSS_SNIPPET}</pre>
        <p className="ffm-route-transition-hint">
          需要离场动画时，改用本页的 enter / leave 状态机：监听 location 变化，先把旧内容标记为
          leaving，等定时器结束再替换内容。
        </p>
      </Card>

      <style>{`
        .ffm-route-transition-types {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .ffm-route-transition-caption {
          margin: 12px 0 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ffm-route-transition-preview {
          position: relative;
          display: grid;
          place-items: center;
          min-height: 260px;
          margin-top: 16px;
          padding: 24px;
          overflow: hidden;
          border: 1px solid var(--ffm-color-border);
          border-radius: var(--ffm-radius-lg);
          background: linear-gradient(135deg, rgba(59, 91, 253, 0.08), rgba(255, 255, 255, 0.4));
        }

        .ffm-route-transition-panel {
          width: 100%;
          max-width: 520px;
          animation-duration: 420ms;
          animation-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
          animation-fill-mode: both;
        }

        .ffm-route-transition-content {
          padding: 20px 24px;
          border-radius: var(--ffm-radius-md);
          background: var(--ffm-color-surface);
          box-shadow: var(--ffm-shadow-md);
        }

        .ffm-route-transition-title {
          margin: 10px 0 0;
          font-size: 20px;
          font-weight: 650;
        }

        .ffm-route-transition-text {
          margin: 8px 0 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
          line-height: 1.8;
        }

        .ffm-route-transition-list {
          margin: 12px 0 0;
          padding-left: 18px;
          font-size: 13px;
          line-height: 1.9;
        }

        .ffm-route-transition-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 16px;
        }

        .ffm-route-transition-status {
          margin: 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
        }

        .ffm-route-transition-hint {
          margin: 12px 0 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ffm-route-transition-code {
          margin: 0 0 12px;
          padding: 16px;
          overflow-x: auto;
          border-radius: var(--ffm-radius-md);
          background: #0f172a;
          color: #e2e8f0;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 12.5px;
          line-height: 1.8;
          white-space: pre;
        }

        .ffm-route-transition-code:last-of-type {
          margin-bottom: 0;
        }

        .ffm-route-transition-panel--fade.ffm-route-transition-panel--entering {
          animation-name: ffm-route-transition-fade-enter;
        }

        .ffm-route-transition-panel--fade.ffm-route-transition-panel--leaving {
          animation-name: ffm-route-transition-fade-leave;
        }

        .ffm-route-transition-panel--slide.ffm-route-transition-panel--entering {
          animation-name: ffm-route-transition-slide-enter;
        }

        .ffm-route-transition-panel--slide.ffm-route-transition-panel--leaving {
          animation-name: ffm-route-transition-slide-leave;
        }

        .ffm-route-transition-panel--scale.ffm-route-transition-panel--entering {
          animation-name: ffm-route-transition-scale-enter;
        }

        .ffm-route-transition-panel--scale.ffm-route-transition-panel--leaving {
          animation-name: ffm-route-transition-scale-leave;
        }

        .ffm-route-transition-panel--scale-slide.ffm-route-transition-panel--entering {
          animation-name: ffm-route-transition-scale-slide-enter;
        }

        .ffm-route-transition-panel--scale-slide.ffm-route-transition-panel--leaving {
          animation-name: ffm-route-transition-scale-slide-leave;
        }

        @keyframes ffm-route-transition-fade-enter {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes ffm-route-transition-fade-leave {
          from { opacity: 1; }
          to { opacity: 0; }
        }

        @keyframes ffm-route-transition-slide-enter {
          from {
            opacity: 0;
            transform: translateX(48px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes ffm-route-transition-slide-leave {
          from {
            opacity: 1;
            transform: translateX(0);
          }
          to {
            opacity: 0;
            transform: translateX(-48px);
          }
        }

        @keyframes ffm-route-transition-scale-enter {
          from {
            opacity: 0;
            transform: scale(0.92);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes ffm-route-transition-scale-leave {
          from {
            opacity: 1;
            transform: scale(1);
          }
          to {
            opacity: 0;
            transform: scale(0.92);
          }
        }

        @keyframes ffm-route-transition-scale-slide-enter {
          from {
            opacity: 0;
            transform: translateX(48px) scale(0.92);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes ffm-route-transition-scale-slide-leave {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(-48px) scale(0.92);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ffm-route-transition-panel {
            animation-duration: 1ms;
          }
        }
      `}</style>
    </div>
  );
}
