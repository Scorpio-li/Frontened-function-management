/**
 * 职责：图片懒加载演示页，用 IntersectionObserver 演示「进入视口后再写入真实地址」。
 * 依赖：@repo/ui（PageHeader / Card / Button / Badge），无第三方库。
 * 关键逻辑：createImageSource 生成内联 SVG；useEffect 内创建观察器并在卸载时 disconnect。
 * 易踩坑：图片 src 由命令式写入，重置时必须更换元素 key（重新生成 id），否则 React 不会把 src 改回占位图。
 */
import { useEffect, useRef, useState } from 'react';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

/** 单张演示图片。 */
interface LazyImageItem {
  readonly id: string;
  /** 图片编号，参与渐变配色与文案。 */
  readonly index: number;
  /** 真实图片地址，滚动进入视口后才写入 src。 */
  readonly src: string;
}

/** 首屏渲染的图片数量。 */
const INITIAL_COUNT = 40;
/** 每次追加的图片数量。 */
const APPEND_COUNT = 12;
/** 视口交叉阈值。 */
const OBSERVER_THRESHOLD = 0.1;

/** 渐变色对，按图片编号循环取用。 */
const GRADIENT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['#3b5bfd', '#7c3aed'],
  ['#0ea5e9', '#22d3ee'],
  ['#f97316', '#facc15'],
  ['#16a34a', '#4ade80'],
  ['#db2777', '#f472b6'],
  ['#4f46e5', '#22d3ee'],
  ['#b45309', '#f59e0b'],
  ['#0f766e', '#2dd4bf'],
  ['#7c3aed', '#e879f9'],
  ['#1d4ed8', '#38bdf8'],
  ['#be123c', '#fb7185'],
  ['#4338ca', '#818cf8'],
];

/** 灰色占位图，避免首屏请求外网资源。 */
const PLACEHOLDER_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#e3e6ef"/>
  <text x="320" y="208" text-anchor="middle" fill="#9aa3b8" font-family="sans-serif" font-size="28">图片待加载</text>
</svg>`,
)}`;

/** 生成第 index 张图片的内联 SVG data URL（渐变底 + 编号文字）。 */
function createImageSource(index: number): string {
  const pair = GRADIENT_PAIRS[index % GRADIENT_PAIRS.length];
  const from = pair?.[0] ?? '#3b5bfd';
  const to = pair?.[1] ?? '#7c3aed';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="ffm-lazy-load-gradient-${index}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#ffm-lazy-load-gradient-${index})"/>
  <text x="320" y="220" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="96" font-weight="700">${index}</text>
  <text x="320" y="290" text-anchor="middle" fill="#ffffff" opacity="0.85" font-family="sans-serif" font-size="24">第 ${index} 张示例图</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * 生成图片列表。
 * generation 参与 id 生成，重置时递增即可让旧元素卸载、新元素重新从占位图开始。
 */
function createItems(count: number, offset: number, generation: number): LazyImageItem[] {
  return Array.from({ length: count }, (_, position) => {
    const index = offset + position + 1;
    return { id: `ffm-lazy-load-${generation}-${index}`, index, src: createImageSource(index) };
  });
}

export function LazyLoadPage() {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  /** 记录每个 id 对应的真实 DOM，列表变化后据此重新 observe。 */
  const elementsRef = useRef(new Map<string, HTMLImageElement>());
  /** 已加载的 id，避免重复 observe 与重复计数。 */
  const loadedRef = useRef(new Set<string>());
  const [generation, setGeneration] = useState(1);
  const [items, setItems] = useState<LazyImageItem[]>(() => createItems(INITIAL_COUNT, 0, 1));
  const [loadedIds, setLoadedIds] = useState<ReadonlySet<string>>(() => new Set<string>());

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const newlyLoaded: string[] = [];

        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const target = entry.target;
          if (!(target instanceof HTMLImageElement)) {
            return;
          }

          const id = target.dataset.ffmId;
          const realSrc = target.dataset.src;
          if (!id || !realSrc || loadedRef.current.has(id)) {
            return;
          }

          target.src = realSrc;
          observer.unobserve(target);
          loadedRef.current.add(id);
          newlyLoaded.push(id);
        });

        if (newlyLoaded.length === 0) {
          return;
        }

        setLoadedIds((previous) => {
          const next = new Set(previous);
          newlyLoaded.forEach((id) => next.add(id));
          return next;
        });
      },
      { root, threshold: OBSERVER_THRESHOLD },
    );

    // 列表变化（重置 / 追加）后重建观察器，只 observe 仍在列表中且尚未加载的图片。
    const activeIds = new Set(items.map((item) => item.id));
    elementsRef.current.forEach((image, id) => {
      if (activeIds.has(id) && !loadedRef.current.has(id)) {
        observer.observe(image);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [items]);

  function handleReset(): void {
    const nextGeneration = generation + 1;
    loadedRef.current.clear();
    elementsRef.current.clear();
    setLoadedIds(new Set<string>());
    setGeneration(nextGeneration);
    setItems(createItems(INITIAL_COUNT, 0, nextGeneration));
    scrollRef.current?.scrollTo({ top: 0 });
  }

  function handleAppend(): void {
    setItems((previous) => [
      ...previous,
      ...createItems(APPEND_COUNT, previous.length, generation),
    ]);
  }

  return (
    <>
      <div className="ffm-lazy-load-page">
        <PageHeader
          title="图片懒加载"
          description="用 IntersectionObserver 监听图片进入视口后再写入真实地址，减少首屏请求与解码压力。"
          actions={<Badge tone="info">{`已加载 ${loadedIds.size} / ${items.length}`}</Badge>}
        />

        <Card
          title="滚动容器演示"
          description='容器固定高度 480px，向下滚动即触发加载；图片仍保留 loading="lazy" 作为兜底。'
          action={
            <div className="ffm-lazy-load-actions">
              <Button size="sm" onClick={handleReset}>
                重新开始
              </Button>
              <Button size="sm" variant="secondary" onClick={handleAppend}>
                追加 12 张
              </Button>
            </div>
          }
        >
          <div ref={scrollRef} className="ffm-lazy-load-scroll">
            <div className="ffm-lazy-load-grid">
              {items.map((item) => {
                const loaded = loadedIds.has(item.id);

                return (
                  <figure key={item.id} className="ffm-lazy-load-item">
                    <img
                      ref={(node) => {
                        if (node) {
                          elementsRef.current.set(item.id, node);
                        } else {
                          elementsRef.current.delete(item.id);
                        }
                      }}
                      className={
                        loaded
                          ? 'ffm-lazy-load-image ffm-lazy-load-image--loaded'
                          : 'ffm-lazy-load-image'
                      }
                      data-ffm-id={item.id}
                      data-src={item.src}
                      src={PLACEHOLDER_IMAGE}
                      alt={`示例图片 ${item.index}`}
                      loading="lazy"
                      width={640}
                      height={400}
                    />
                    <figcaption className="ffm-lazy-load-caption">
                      <span>第 {item.index} 张</span>
                      {loaded ? <span className="ffm-lazy-load-tag">已加载</span> : null}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      <style>{`
        .ffm-lazy-load-page {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .ffm-lazy-load-actions {
          display: flex;
          gap: 8px;
        }

        .ffm-lazy-load-scroll {
          height: 480px;
          overflow-y: auto;
          padding: 4px;
          border: 1px solid var(--ffm-color-border);
          border-radius: var(--ffm-radius-md);
          background: var(--ffm-color-bg);
        }

        .ffm-lazy-load-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 12px;
          padding: 8px;
        }

        .ffm-lazy-load-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin: 0;
          padding: 8px;
          border-radius: var(--ffm-radius-sm);
          background: var(--ffm-color-surface);
          box-shadow: var(--ffm-shadow-sm);
        }

        .ffm-lazy-load-image {
          display: block;
          width: 100%;
          aspect-ratio: 8 / 5;
          object-fit: cover;
          border-radius: 6px;
          background: var(--ffm-color-border);
        }

        .ffm-lazy-load-image--loaded {
          animation: ffm-lazy-load-fade-in 0.4s ease;
        }

        .ffm-lazy-load-caption {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          color: var(--ffm-color-muted);
        }

        .ffm-lazy-load-tag {
          font-weight: 600;
          color: var(--ffm-color-success);
        }

        @keyframes ffm-lazy-load-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
}
