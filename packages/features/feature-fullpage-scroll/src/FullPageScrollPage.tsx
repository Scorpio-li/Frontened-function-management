/**
 * 全屏滚动与分屏切换演示页。
 * 职责：提供固定高度的分屏容器，用 translateY 在 4 屏内容间切换。
 * 依赖：@repo/ui（PageHeader / Card / Button / Badge），样式全部写在本文件 <style> 中。
 * 关键实现：
 *   - step / goTo：统一的切屏入口，负责 700ms 节流锁与首末屏边界判断；
 *   - 第 2 个 useEffect：注册 wheel / touchstart / touchend / keydown 原生监听，卸载时全部移除；
 *   - 易踩坑：React 的 onWheel 是 passive 监听，preventDefault 无效，必须用原生
 *     addEventListener 且传 { passive: false }。
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

/** 过渡时长，与 <style> 中的 transition-duration 保持一致。 */
const TRANSITION_MS = 700;
/** 滚轮最小位移，过滤触控板的细微抖动。 */
const WHEEL_THRESHOLD = 4;
/** 触发切屏所需的最小触摸滑动距离。 */
const TOUCH_THRESHOLD = 40;

interface ScrollSection {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly gradient: string;
}

const SECTIONS = [
  {
    id: 'brand',
    eyebrow: 'Brand Story',
    title: '品牌叙事',
    description:
      '把前端能力拆成一个个可独立演进的功能包，宿主只负责注册、导航与启停，让业务迭代不再牵一发动全身。',
    tags: ['插件化宿主', '独立构建', '按需启停'],
    gradient: 'linear-gradient(135deg, #1e3a8a 0%, #0ea5e9 100%)',
  },
  {
    id: 'capability',
    eyebrow: 'Core Capability',
    title: '核心能力',
    description:
      '统一注册表负责路由、导航与启停状态，功能包只需声明自己的页面与交互；跨模块通信统一走事件总线。',
    tags: ['注册表驱动', '事件总线', '共享 UI 组件'],
    gradient: 'linear-gradient(135deg, #312e81 0%, #7c3aed 100%)',
  },
  {
    id: 'metrics',
    eyebrow: 'Data Highlight',
    title: '数据亮点',
    description:
      '当前仓库已沉淀十余个功能包，覆盖 React 原生、静态资源与独立服务三类接入方式，全部运行在 TypeScript 严格模式下。',
    tags: ['12 个功能包', '3 类接入方式', '严格模式'],
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #f59e0b 100%)',
  },
  {
    id: 'start',
    eyebrow: 'Get Started',
    title: '立即体验',
    description:
      '滚动到这一屏说明分屏逻辑已经跑通：继续向下会停在末屏，向上可以回到任意一屏，也可以点击右侧指示点直接跳转。',
    tags: ['滚轮 / 触摸 / 键盘', '指示点跳转', '减少动效友好'],
    gradient: 'linear-gradient(135deg, #065f46 0%, #10b981 100%)',
  },
] as const satisfies readonly ScrollSection[];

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

export function FullPageScrollPage() {
  const [index, setIndex] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  const containerRef = useRef<HTMLDivElement | null>(null);
  /** 与 index 同步的引用，供只注册一次的原生监听读取最新值，避免闭包过期。 */
  const indexRef = useRef(0);
  /** 上一次切屏时间戳，用于 700ms 节流锁。 */
  const lastNavRef = useRef(0);
  /** 触摸起点纵坐标，touchend 时对比计算滑动方向。 */
  const touchStartYRef = useRef<number | null>(null);

  /** 相对切屏：越界时直接返回，保证不会从首屏直接跳到末屏。 */
  const step = useCallback((direction: 1 | -1): void => {
    if (Date.now() - lastNavRef.current < TRANSITION_MS) {
      return;
    }

    const next = indexRef.current + direction;
    if (next < 0 || next >= SECTIONS.length) {
      return;
    }

    lastNavRef.current = Date.now();
    indexRef.current = next;
    setIndex(next);
  }, []);

  /** 绝对跳转：供指示点与 Home / End 使用。 */
  const goTo = useCallback((target: number): void => {
    if (target < 0 || target >= SECTIONS.length || target === indexRef.current) {
      return;
    }

    if (Date.now() - lastNavRef.current < TRANSITION_MS) {
      return;
    }

    lastNavRef.current = Date.now();
    indexRef.current = target;
    setIndex(target);
  }, []);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    function handleWheel(event: WheelEvent): void {
      // 原生监听 + passive: false 才能阻止页面默认滚动
      event.preventDefault();

      if (Math.abs(event.deltaY) < WHEEL_THRESHOLD) {
        return;
      }

      step(event.deltaY > 0 ? 1 : -1);
    }

    function handleTouchStart(event: TouchEvent): void {
      const touch = event.touches[0];
      touchStartYRef.current = touch ? touch.clientY : null;
    }

    function handleTouchEnd(event: TouchEvent): void {
      const startY = touchStartYRef.current;
      const touch = event.changedTouches[0];
      touchStartYRef.current = null;

      if (startY === null || !touch) {
        return;
      }

      const delta = startY - touch.clientY;
      if (Math.abs(delta) < TOUCH_THRESHOLD) {
        return;
      }

      step(delta > 0 ? 1 : -1);
    }

    function handleKeyDown(event: KeyboardEvent): void {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      switch (event.key) {
        case 'ArrowDown':
        case 'PageDown':
          event.preventDefault();
          step(1);
          break;
        case 'ArrowUp':
        case 'PageUp':
          event.preventDefault();
          step(-1);
          break;
        case 'Home':
          event.preventDefault();
          goTo(0);
          break;
        case 'End':
          event.preventDefault();
          goTo(SECTIONS.length - 1);
          break;
        default:
          break;
      }
    }

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [goTo, step]);

  const section = SECTIONS[index] ?? SECTIONS[0];
  const isFirst = index === 0;
  const isLast = index === SECTIONS.length - 1;

  return (
    <div>
      <PageHeader
        title="全屏滚动与分屏切换"
        description="固定高度的分屏容器，通过 translateY 在 4 屏内容间切换；支持滚轮、触摸、键盘与右侧指示点导航。"
        actions={<Badge tone="info">{`${index + 1} / ${SECTIONS.length}`}</Badge>}
      />

      <Card
        title="分屏演示"
        description="滚动一次切换一屏，700ms 过渡期间锁定；首屏向上、末屏向下都不会越界。"
      >
        <div className="ffm-fullpage-viewport" ref={containerRef}>
          <div
            className="ffm-fullpage-track"
            style={{
              transform: `translateY(-${index * 100}%)`,
              transitionDuration: reducedMotion ? '0ms' : `${TRANSITION_MS}ms`,
            }}
          >
            {SECTIONS.map((item) => (
              <section
                key={item.id}
                className="ffm-fullpage-section"
                style={{ background: item.gradient }}
              >
                <p className="ffm-fullpage-eyebrow">{item.eyebrow}</p>
                <h3 className="ffm-fullpage-title">{item.title}</h3>
                <p className="ffm-fullpage-description">{item.description}</p>
                <div className="ffm-fullpage-tags">
                  {item.tags.map((tag) => (
                    <span key={tag} className="ffm-fullpage-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="ffm-fullpage-dots" aria-label="分屏指示点">
            {SECTIONS.map((item, dotIndex) => (
              <button
                key={item.id}
                type="button"
                className={`ffm-fullpage-dot${dotIndex === index ? ' ffm-fullpage-dot--active' : ''}`}
                aria-label={`跳转到第 ${dotIndex + 1} 屏：${item.title}`}
                aria-current={dotIndex === index}
                onClick={() => goTo(dotIndex)}
              />
            ))}
          </div>
        </div>

        <div className="ffm-fullpage-toolbar">
          <p className="ffm-fullpage-progress">
            当前第 <strong>{index + 1}</strong> / {SECTIONS.length} 屏 · {section.title}
          </p>
          <div className="ffm-fullpage-actions">
            <Button variant="secondary" size="sm" onClick={() => step(-1)} disabled={isFirst}>
              上一屏
            </Button>
            <Button size="sm" onClick={() => step(1)} disabled={isLast}>
              下一屏
            </Button>
          </div>
        </div>

        <p className="ffm-fullpage-hint">
          操作方式：鼠标滚轮、触摸上下滑动、方向键 ↑ / ↓（PageUp / PageDown 翻屏，Home / End
          直达首末屏），或点击右侧指示点。
          {reducedMotion ? ' 已检测到系统「减少动态效果」，过渡时长已置为 0。' : ''}
        </p>
      </Card>

      <style>{`
        .ffm-fullpage-viewport {
          position: relative;
          height: 560px;
          max-height: calc(100vh - 300px);
          overflow: hidden;
          border-radius: var(--ffm-radius-lg);
          box-shadow: var(--ffm-shadow-md);
        }

        .ffm-fullpage-track {
          height: 100%;
          transition-property: transform;
          transition-timing-function: cubic-bezier(0.33, 0, 0.2, 1);
          transition-duration: 700ms;
          will-change: transform;
        }

        .ffm-fullpage-section {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 14px;
          height: 100%;
          padding: 48px 72px 48px 48px;
          color: #ffffff;
        }

        .ffm-fullpage-eyebrow {
          margin: 0;
          font-size: 13px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          opacity: 0.75;
        }

        .ffm-fullpage-title {
          margin: 0;
          font-size: 34px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }

        .ffm-fullpage-description {
          margin: 0;
          max-width: 560px;
          font-size: 15px;
          line-height: 1.8;
          opacity: 0.92;
        }

        .ffm-fullpage-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 4px;
        }

        .ffm-fullpage-tag {
          padding: 4px 12px;
          border: 1px solid rgba(255, 255, 255, 0.4);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          font-size: 12px;
        }

        .ffm-fullpage-dots {
          position: absolute;
          top: 50%;
          right: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          transform: translateY(-50%);
        }

        .ffm-fullpage-dot {
          width: 10px;
          height: 10px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.8);
          border-radius: 50%;
          background: transparent;
          cursor: pointer;
          transition:
            transform 200ms ease,
            background-color 200ms ease;
        }

        .ffm-fullpage-dot--active {
          background: #ffffff;
          transform: scale(1.35);
        }

        .ffm-fullpage-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 16px;
        }

        .ffm-fullpage-progress {
          margin: 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
        }

        .ffm-fullpage-actions {
          display: flex;
          gap: 8px;
        }

        .ffm-fullpage-hint {
          margin: 12px 0 0;
          color: var(--ffm-color-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        @media (max-width: 640px) {
          .ffm-fullpage-section {
            padding: 32px 52px 32px 24px;
          }

          .ffm-fullpage-title {
            font-size: 26px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ffm-fullpage-dot {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
