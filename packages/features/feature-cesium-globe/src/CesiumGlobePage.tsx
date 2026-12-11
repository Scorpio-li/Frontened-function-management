import { useEffect, useRef, useState } from 'react';

import type * as CesiumModule from 'cesium';
import type { Viewer } from 'cesium';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

/** Cesium 版本与静态资源根目录，Worker、Assets 与 widgets.css 都从这里读取。 */
const CESIUM_VERSION = '1.148.1';
const CESIUM_BASE_URL = `https://cdn.jsdelivr.net/npm/cesium@${CESIUM_VERSION}/Build/Cesium/`;

type CesiumNamespace = typeof CesiumModule;
type CesiumViewer = Viewer;

type GlobeStatus = 'loading' | 'ready' | 'error';

interface CityTarget {
  readonly id: string;
  readonly name: string;
  readonly longitude: number;
  readonly latitude: number;
}

const CITIES: readonly CityTarget[] = [
  { id: 'beijing', name: '北京', longitude: 116.39, latitude: 39.9 },
  { id: 'shanghai', name: '上海', longitude: 121.47, latitude: 31.23 },
  { id: 'new-york', name: '纽约', longitude: -74.0, latitude: 40.71 },
];

/** 相机在城市上方的观察高度（米）。 */
const CITY_HEIGHT = 800_000;

/** 读取 Ion Token：只从环境变量读，禁止硬编码。 */
function readIonToken(): string {
  // Vite 会把 import.meta.env 注入为对象；这里显式收窄类型，避免依赖 vite/client
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_CESIUM_ION_TOKEN?.trim() ?? '';
}

/**
 * 配置了 Ion Token 时额外加载全球地形与 OSM 建筑。
 * 没有 Token、Token 无效或网络失败时静默降级，保留 OSM 底图地球。
 */
async function enableIonLayers(Cesium: CesiumNamespace, viewer: CesiumViewer): Promise<void> {
  try {
    viewer.scene.setTerrain(Cesium.Terrain.fromWorldTerrain());
    const buildings = await Cesium.createOsmBuildingsAsync();
    viewer.scene.primitives.add(buildings);
  } catch {
    // 忽略地形/建筑加载失败，不影响基础地球浏览
  }
}

/** 用临时 canvas 探测浏览器是否支持 WebGL。 */
function supportsWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** 把加载异常转换成面向用户的中文提示。 */
function describeError(reason: unknown): string {
  const message = reason instanceof Error ? reason.message : String(reason);
  if (/webgl|context/i.test(message)) {
    return `WebGL 初始化失败，请开启浏览器硬件加速或更换浏览器后重试。原始错误：${message}`;
  }
  return `Cesium 加载失败，请确认网络可访问 cdn.jsdelivr.net 后重试。原始错误：${message}`;
}

export function CesiumGlobePage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<CesiumViewer | null>(null);
  const cesiumRef = useRef<CesiumNamespace | null>(null);

  const [status, setStatus] = useState<GlobeStatus>('loading');
  const [error, setError] = useState('');

  const hasIonToken = readIonToken().length > 0;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // StrictMode 下 effect 会执行两次，用 cancelled 标记避免重复初始化与竞态
    let cancelled = false;
    let viewer: CesiumViewer | null = null;
    let styleLink: HTMLLinkElement | null = null;

    async function boot(): Promise<void> {
      if (!container) return;
      if (!supportsWebGl()) {
        setStatus('error');
        setError('当前浏览器不支持 WebGL，无法渲染 Cesium 3D 地球。请更换浏览器或开启硬件加速。');
        return;
      }

      try {
        // 必须在加载 Cesium 之前设置，否则 Worker 与 Assets 会 404
        (window as unknown as { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = CESIUM_BASE_URL;

        // 动态注入 Cesium 样式，避免在功能包里静态 import 第三方 CSS
        styleLink = document.createElement('link');
        styleLink.rel = 'stylesheet';
        styleLink.href = `${CESIUM_BASE_URL}Widgets/widgets.css`;
        document.head.append(styleLink);

        const Cesium = await import('cesium');
        if (cancelled) return;
        cesiumRef.current = Cesium;

        const ionToken = readIonToken();
        if (ionToken) {
          Cesium.Ion.defaultAccessToken = ionToken;
        }

        const instance = new Cesium.Viewer(container, {
          // OpenStreetMap 影像作底图，不依赖 Cesium Ion Token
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
        });

        // 初始化期间组件已卸载：立刻销毁，避免泄漏 WebGL 上下文
        if (cancelled) {
          instance.destroy();
          return;
        }

        viewer = instance;
        viewerRef.current = instance;
        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(116.39, 39.9, CITY_HEIGHT),
        });
        setStatus('ready');

        // Token 可用时再加载地形与建筑，失败自动降级
        if (ionToken) {
          void enableIonLayers(Cesium, instance);
        }
      } catch (reason) {
        if (cancelled) return;
        setStatus('error');
        setError(describeError(reason));
      }
    }

    void boot();

    return () => {
      cancelled = true;
      viewerRef.current = null;
      cesiumRef.current = null;
      if (viewer) {
        viewer.destroy();
      }
      if (styleLink) {
        styleLink.remove();
      }
    };
  }, []);

  function flyToCity(city: CityTarget): void {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium) return;

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(city.longitude, city.latitude, CITY_HEIGHT),
      duration: 2,
    });
  }

  return (
    <div className="page">
      <PageHeader
        title="Cesium 3D 地球"
        description="动态加载 Cesium，使用 OpenStreetMap 影像图层渲染三维地球，切换视角、缩放与旋转都不需要 Cesium Ion Token。"
        actions={
          <Badge tone={hasIonToken ? 'success' : 'warning'}>
            {hasIonToken ? '已配置 Ion Token' : '未配置 Ion Token'}
          </Badge>
        }
      />

      <Card
        title="三维地球"
        description="首次进入需要联网加载 Cesium 脚本与样式（约几 MB），加载完成后可离线交互。"
      >
        <div className="ffm-cesium-globe-toolbar">
          {CITIES.map((city) => (
            <Button
              key={city.id}
              size="sm"
              variant="secondary"
              disabled={status !== 'ready'}
              onClick={() => flyToCity(city)}
            >
              飞往{city.name}
            </Button>
          ))}
          <span className="ffm-cesium-globe-hint">
            {hasIonToken
              ? '已读取 VITE_CESIUM_ION_TOKEN。'
              : '未配置 VITE_CESIUM_ION_TOKEN：地形与建筑图层不可用，地球仍可正常浏览。'}
          </span>
        </div>

        {status === 'loading' ? (
          <p className="ffm-cesium-globe-status" role="status">
            正在加载 Cesium…
          </p>
        ) : null}

        {error ? (
          <p className="ffm-cesium-globe-error" role="alert">
            {error}
          </p>
        ) : null}

        <div ref={containerRef} className="ffm-cesium-globe-viewer" />

        <p className="ffm-cesium-globe-note">
          提示：Ion Token 只能通过环境变量 VITE_CESIUM_ION_TOKEN
          注入，禁止硬编码到源码或提交到仓库； 使用自建部署时，把 CESIUM_BASE_URL 指向本地 Cesium
          静态资源目录即可离线运行。
        </p>
      </Card>

      <style>{`
        .ffm-cesium-globe-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
          margin-bottom: 12px;
        }

        .ffm-cesium-globe-hint {
          font-size: 12px;
          line-height: 1.7;
          color: var(--ffm-color-muted);
        }

        .ffm-cesium-globe-status {
          margin: 0 0 10px;
          font-size: 13px;
          color: var(--ffm-color-info);
          animation: ffm-cesium-globe-pulse 1.4s ease-in-out infinite;
        }

        @keyframes ffm-cesium-globe-pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.45;
          }
        }

        .ffm-cesium-globe-error {
          margin: 0 0 12px;
          padding: 10px 12px;
          border-radius: var(--ffm-radius-sm);
          background: var(--ffm-color-danger-soft);
          color: var(--ffm-color-danger);
          font-size: 13px;
          line-height: 1.7;
        }

        .ffm-cesium-globe-viewer {
          width: 100%;
          height: calc(100vh - 260px);
          min-height: 420px;
          border-radius: var(--ffm-radius-md);
          overflow: hidden;
          background: #0b1220;
        }

        .ffm-cesium-globe-note {
          margin: 12px 0 0;
          font-size: 12px;
          line-height: 1.8;
          color: var(--ffm-color-muted);
        }
      `}</style>
    </div>
  );
}
