import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

/** 抠图模型：isnet_fp16 体积更小、速度更快，日常抠图质量足够。 */
const MODEL_NAME = 'isnet_fp16';

/** 把库返回的进度 key 翻译成中文，未知 key 直接透出。 */
const PROGRESS_LABELS: Record<string, string> = {
  'fetch:model': '下载模型',
  'compute:inference': '推理抠图',
};

function describeProgressKey(key: string | undefined): string {
  if (!key) return '加载模型';
  return PROGRESS_LABELS[key] ?? key;
}

type Phase = 'idle' | 'processing' | 'done';

interface ProgressState {
  key: string;
  current: number;
  total: number;
}

/** 只依赖 current 字段，兼容 React 19 的 RefObject 与可变 ref 对象。 */
interface ObjectUrlRef {
  current: string;
}

/** 释放旧的 Blob 预览地址，避免内存泄漏。 */
function releaseObjectUrl(ref: ObjectUrlRef): void {
  if (!ref.current) return;
  URL.revokeObjectURL(ref.current);
  ref.current = '';
}

/** 把底层异常转换成面向用户的中文提示。 */
function describeError(reason: unknown): string {
  const message = reason instanceof Error ? reason.message : String(reason);

  if (/cross-origin|cors/i.test(message)) {
    return `跨域请求被拒绝：模型文件需要允许跨域访问，请检查网络代理或 CDN 策略后重试。原始错误：${message}`;
  }

  if (/fetch|network|download|timeout|ERR_/i.test(message)) {
    return `模型下载失败：首次使用需要联网下载模型（约几十 MB），请确认网络可访问 CDN 后重试。原始错误：${message}`;
  }

  if (/image|decode|bitmap|canvas|material/i.test(message)) {
    return `图片解析失败：请确认文件是有效的图片格式（jpg / png / webp 等）。原始错误：${message}`;
  }

  return `抠图失败：${message}`;
}

export function BgRemovalPage() {
  // Object URL 不能直接放进 state 做清理，用 ref 保存当前地址以便 revoke
  const sourceUrlRef = useRef<string>('');
  const resultUrlRef = useRef<string>('');

  const [sourceUrl, setSourceUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState('');
  const [costText, setCostText] = useState('');

  // 组件卸载时释放最后一张预览地址
  useEffect(() => {
    return () => {
      releaseObjectUrl(sourceUrlRef);
      releaseObjectUrl(resultUrlRef);
    };
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0] ?? null;
    // 重置 input，允许再次选择同一个文件
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('仅支持图片文件，请选择 jpg / png / webp 等格式。');
      return;
    }

    releaseObjectUrl(sourceUrlRef);
    releaseObjectUrl(resultUrlRef);

    const nextSourceUrl = URL.createObjectURL(file);
    sourceUrlRef.current = nextSourceUrl;

    setSourceUrl(nextSourceUrl);
    setResultUrl('');
    setSelectedFile(file);
    setFileName(file.name);
    setPhase('idle');
    setProgress(null);
    setError('');
    setCostText('');
  }

  async function handleRemoveBackground(): Promise<void> {
    if (!selectedFile) return;

    setPhase('processing');
    setError('');
    setProgress(null);
    setCostText('');
    const startedAt = performance.now();

    try {
      // 动态 import 做代码分割：抠图库与模型只在点击后才加载
      const { removeBackground } = await import('@imgly/background-removal');
      const blob = await removeBackground(selectedFile, {
        model: MODEL_NAME,
        // 不启用 Worker 代理，规避部分浏览器 / 严格 CSP 下创建 Worker 失败
        proxyToWorker: false,
        progress: (key, current, total) => {
          setProgress({ key, current, total });
        },
      });

      releaseObjectUrl(resultUrlRef);
      const nextResultUrl = URL.createObjectURL(blob);
      resultUrlRef.current = nextResultUrl;

      setResultUrl(nextResultUrl);
      setPhase('done');
      setCostText(`耗时 ${((performance.now() - startedAt) / 1000).toFixed(1)} 秒`);
    } catch (reason) {
      setPhase('idle');
      setError(describeError(reason));
    } finally {
      setProgress(null);
    }
  }

  function handleDownload(): void {
    if (!resultUrl) return;

    const baseName = fileName.replace(/\.[^.]+$/, '') || 'cutout';
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = `${baseName}-透明背景.png`;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  }

  const percent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : 0;
  const processing = phase === 'processing';

  return (
    <div className="page">
      <PageHeader
        title="本地图片抠图"
        description="基于 @imgly/background-removal 的纯浏览器抠图：图片不会上传到服务器，结果可下载为透明背景 PNG。"
      />

      <Card
        title="选择图片"
        description="首次使用会联网下载抠图模型（约几十 MB），请保持网络可用；后续会命中浏览器缓存。"
        action={<Badge tone="info">本地推理</Badge>}
      >
        <div className="ffm-bg-removal-toolbar">
          <label className="ffm-bg-removal-picker">
            <span className="ffm-bg-removal-picker__label">选择本地图片</span>
            <input type="file" accept="image/*" onChange={handleFileChange} />
          </label>
          <Button
            disabled={!selectedFile || processing}
            onClick={() => void handleRemoveBackground()}
          >
            {processing ? '抠图中…' : '开始抠图'}
          </Button>
          <Button variant="secondary" disabled={!resultUrl} onClick={handleDownload}>
            下载透明背景图
          </Button>
        </div>

        {fileName ? (
          <p className="ffm-bg-removal-meta">
            当前文件：{fileName}
            {costText ? ` · ${costText}` : ''}
          </p>
        ) : null}

        {processing ? (
          <div className="ffm-bg-removal-progress" role="status">
            <div className="ffm-bg-removal-progress__head">
              <span>正在处理：{describeProgressKey(progress?.key)}</span>
              <span>
                {progress && progress.total > 0
                  ? `${percent}%（${progress.current}/${progress.total}）`
                  : '准备中…'}
              </span>
            </div>
            <div
              className="ffm-bg-removal-progress__track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress && progress.total > 0 ? percent : undefined}
            >
              <div
                className={
                  progress && progress.total > 0
                    ? 'ffm-bg-removal-progress__bar'
                    : 'ffm-bg-removal-progress__bar ffm-bg-removal-progress__bar--indeterminate'
                }
                style={{ width: progress && progress.total > 0 ? `${percent}%` : '40%' }}
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="ffm-bg-removal-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="ffm-bg-removal-grid">
          <figure className="ffm-bg-removal-panel">
            <figcaption className="ffm-bg-removal-panel__title">原图预览</figcaption>
            <div className="ffm-bg-removal-canvas ffm-bg-removal-canvas--source">
              {sourceUrl ? (
                <img src={sourceUrl} alt="原图预览" />
              ) : (
                <span className="ffm-bg-removal-placeholder">尚未选择图片</span>
              )}
            </div>
          </figure>

          <figure className="ffm-bg-removal-panel">
            <figcaption className="ffm-bg-removal-panel__title">抠图结果（透明背景）</figcaption>
            <div className="ffm-bg-removal-canvas ffm-bg-removal-canvas--result">
              {resultUrl ? (
                <img src={resultUrl} alt="抠图结果" />
              ) : (
                <span className="ffm-bg-removal-placeholder">
                  {processing ? '处理中，请稍候…' : '点击「开始抠图」生成结果'}
                </span>
              )}
            </div>
          </figure>
        </div>

        <p className="ffm-bg-removal-note">
          提示：模型下载失败通常是没有联网或 CDN 被拦截；在严格 CSP、跨域 iframe
          中运行时可能无法加载模型， 此时需要自行部署模型并把 publicPath
          指向模型目录。若提示图片解析失败，请确认所选文件是有效图片。
        </p>
      </Card>

      <style>{`
        .ffm-bg-removal-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
          margin-bottom: 12px;
        }
        .ffm-bg-removal-picker {
          display: inline-flex;
          flex-direction: column;
          gap: 6px;
          padding: 10px 14px;
          border: 1px dashed var(--ffm-color-border);
          border-radius: var(--ffm-radius-md);
          background: var(--ffm-color-primary-soft);
          font-size: 13px;
          color: var(--ffm-color-text);
        }
        .ffm-bg-removal-picker__label { font-weight: 600; }
        .ffm-bg-removal-picker input[type='file'] { font-size: 12px; color: var(--ffm-color-muted); }
        .ffm-bg-removal-meta {
          margin: 0 0 14px;
          font-size: 13px;
          color: var(--ffm-color-muted);
          word-break: break-all;
        }
        .ffm-bg-removal-progress { margin-bottom: 16px; }
        .ffm-bg-removal-progress__head {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 6px;
          font-size: 13px;
          color: var(--ffm-color-muted);
        }
        .ffm-bg-removal-progress__track {
          height: 8px;
          border-radius: 999px;
          background: var(--ffm-color-border);
          overflow: hidden;
        }
        .ffm-bg-removal-progress__bar {
          height: 100%;
          border-radius: 999px;
          background: var(--ffm-color-primary);
          transition: width 0.2s ease;
        }
        .ffm-bg-removal-progress__bar--indeterminate {
          animation: ffm-bg-removal-slide 1.2s ease-in-out infinite;
        }
        @keyframes ffm-bg-removal-slide {
          0% { margin-left: -40%; }
          100% { margin-left: 100%; }
        }
        .ffm-bg-removal-error {
          margin: 0 0 14px;
          padding: 10px 12px;
          border-radius: var(--ffm-radius-sm);
          background: var(--ffm-color-danger-soft);
          color: var(--ffm-color-danger);
          font-size: 13px;
          line-height: 1.7;
        }
        .ffm-bg-removal-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 16px;
        }
        .ffm-bg-removal-panel {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0;
        }
        .ffm-bg-removal-panel__title {
          font-size: 13px;
          font-weight: 600;
          color: var(--ffm-color-text);
        }
        .ffm-bg-removal-canvas {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 240px;
          padding: 12px;
          border: 1px solid var(--ffm-color-border);
          border-radius: var(--ffm-radius-md);
          overflow: hidden;
        }
        .ffm-bg-removal-canvas--source { background: #0f172a; }
        .ffm-bg-removal-canvas--result {
          background-color: #ffffff;
          background-image:
            linear-gradient(45deg, #e5e7eb 25%, transparent 25%),
            linear-gradient(-45deg, #e5e7eb 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #e5e7eb 75%),
            linear-gradient(-45deg, transparent 75%, #e5e7eb 75%);
          background-size: 18px 18px;
          background-position: 0 0, 0 9px, 9px -9px, -9px 0;
        }
        .ffm-bg-removal-canvas img {
          max-width: 100%;
          max-height: 320px;
          object-fit: contain;
        }
        .ffm-bg-removal-canvas--source .ffm-bg-removal-placeholder { color: #94a3b8; }
        .ffm-bg-removal-placeholder { font-size: 13px; color: var(--ffm-color-muted); }
        .ffm-bg-removal-note {
          margin: 14px 0 0;
          font-size: 12px;
          line-height: 1.8;
          color: var(--ffm-color-muted);
        }
      `}</style>
    </div>
  );
}
