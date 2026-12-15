/**
 * @file 职责：组件库插件详情页。可运行模块在 iframe 中运行 Vue 实例并复用 ready 握手；
 *       不可运行模块（构建 / Node / CLI）只展示说明、源码路径、运行命令与核心代码片段。
 * 依赖：react（useCallback / useEffect / useRef / useState）、react-router-dom（useParams / useNavigate）、
 *       @repo/ui（PageHeader / Card / Button / Badge / EmptyState）、./libraryPlugins、./plugins。
 * 关键函数：LibraryPluginPage（页面组件）、handleLoad（iframe 加载完成启动握手计时）、
 *           reload（重建 iframe 并复位加载态）、renderSnippets（代码片段区）。
 * 易踩坑：
 *   1. docs 模块没有 iframeSrc，握手 effect 必须先判空直接返回，否则会挂空监听；
 *   2. ready 消息可能早于 iframe 的 onLoad，超时回调要用函数式 setState 判重，避免误报超时；
 *   3. 切换 libraryId 时必须复位加载态并清理旧计时器，否则沿用上一个模块的「已就绪」状态。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Badge, Button, Card, EmptyState, PageHeader } from '@repo/ui';

import { getLibraryPlugin } from './libraryPlugins';
import type { LibraryPluginEntry, LibrarySnippet } from './libraryPlugins';
import { isVuePluginReadyMessage } from './plugins';

/** 等待 iframe 上报 ready 消息的最长时间。 */
const READY_TIMEOUT_MS = 8000;

type LoadPhase = 'loading' | 'ready' | 'timeout';

const DETAIL_CSS = `
.ffm-plugin-hub-library-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ffm-plugin-hub-library-detail__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-library-detail__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-library-detail__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-library-stage {
  position: relative;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}
.ffm-plugin-hub-library-stage__frame {
  display: block;
  width: 100%;
  height: calc(100vh - 280px);
  min-height: 480px;
  border: 0;
  background: #ffffff;
}
.ffm-plugin-hub-library-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  text-align: center;
  font-size: 13px;
  color: #4b5563;
}
.ffm-plugin-hub-library-overlay--loading {
  background: rgba(255, 255, 255, 0.94);
  pointer-events: none;
}
.ffm-plugin-hub-library-overlay--error {
  background: rgba(255, 255, 255, 0.97);
}
.ffm-plugin-hub-library-overlay__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #b91c1c;
}
.ffm-plugin-hub-library-overlay__desc {
  margin: 0 0 6px;
  max-width: 520px;
  line-height: 1.7;
  color: #4b5563;
}
.ffm-plugin-hub-library-overlay__desc code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}
.ffm-plugin-hub-library-spinner {
  width: 22px;
  height: 22px;
  border: 2px solid #d1d5db;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: ffm-plugin-hub-library-spin 0.8s linear infinite;
}
@keyframes ffm-plugin-hub-library-spin {
  to {
    transform: rotate(360deg);
  }
}
.ffm-plugin-hub-library-detail__hint {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
  word-break: break-all;
}
.ffm-plugin-hub-library-detail__hint code,
.ffm-plugin-hub-library-meta__value code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  word-break: break-all;
}
.ffm-plugin-hub-library-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  font-size: 13px;
  color: #374151;
}
.ffm-plugin-hub-library-meta__row {
  display: flex;
  gap: 8px;
  align-items: baseline;
}
.ffm-plugin-hub-library-meta__label {
  flex: 0 0 72px;
  color: #6b7280;
}
.ffm-plugin-hub-library-meta__value code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  font-size: 12px;
}
.ffm-plugin-hub-library-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #fde68a;
  background: #fffbeb;
  font-size: 13px;
  line-height: 1.7;
  color: #92400e;
}
.ffm-plugin-hub-library-note + .ffm-plugin-hub-library-detail__hint {
  margin-top: 8px;
}
.ffm-plugin-hub-library-snippets {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ffm-plugin-hub-library-snippets__label {
  margin: 0 0 6px;
  font-size: 12px;
  color: #6b7280;
}
.ffm-plugin-hub-library-snippets__code {
  margin: 0;
  padding: 14px 16px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
}
.ffm-plugin-hub-library-snippets__code code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre;
}
`;

/** 代码片段区：label 说明用途，代码块可横向滚动。 */
function renderSnippets(snippets: readonly LibrarySnippet[]) {
  return (
    <div className="ffm-plugin-hub-library-snippets">
      {snippets.map((snippet) => (
        <div key={snippet.label}>
          <p className="ffm-plugin-hub-library-snippets__label">{snippet.label}</p>
          <pre className="ffm-plugin-hub-library-snippets__code">
            <code>{snippet.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}

/** 源码路径与运行命令，可运行与说明页共用。 */
function renderSourceMeta(plugin: LibraryPluginEntry) {
  return (
    <div className="ffm-plugin-hub-library-meta">
      <div className="ffm-plugin-hub-library-meta__row">
        <span className="ffm-plugin-hub-library-meta__label">源码路径</span>
        <span className="ffm-plugin-hub-library-meta__value">
          <code>{plugin.sourcePath}</code>
        </span>
      </div>
      <div className="ffm-plugin-hub-library-meta__row">
        <span className="ffm-plugin-hub-library-meta__label">运行命令</span>
        <span className="ffm-plugin-hub-library-meta__value">
          <code>{plugin.command}</code>
        </span>
      </div>
    </div>
  );
}

export function LibraryPluginPage() {
  const params = useParams<{ libraryId: string }>();
  const navigate = useNavigate();
  const plugin = params.libraryId === undefined ? undefined : getLibraryPlugin(params.libraryId);

  const pluginId = plugin?.id;
  const iframeSrc = plugin?.iframeSrc;

  const [phase, setPhase] = useState<LoadPhase>('loading');
  /** 递增后作为 iframe 的 key，强制浏览器重新加载以重试。 */
  const [frameKey, setFrameKey] = useState(0);
  const timeoutRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const currentPluginId = pluginId;
    // 说明页没有 iframe，无需握手监听。
    if (currentPluginId === undefined || iframeSrc === undefined) return;

    // 切换模块时复位加载态，避免沿用上一个模块的「已就绪」状态。
    setPhase('loading');
    clearTimer();

    const handleMessage = (event: MessageEvent): void => {
      if (event.origin !== window.location.origin) return;
      if (!isVuePluginReadyMessage(event.data, currentPluginId)) return;
      clearTimer();
      setPhase('ready');
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimer();
    };
  }, [pluginId, iframeSrc, clearTimer]);

  /** iframe 加载完成：开始 8 秒握手计时；已收到 ready 时不再覆盖状态。 */
  function handleLoad(): void {
    clearTimer();
    timeoutRef.current = window.setTimeout(() => {
      setPhase((current) => (current === 'ready' ? current : 'timeout'));
    }, READY_TIMEOUT_MS);
  }

  /** 重新加载：清理旧计时器、复位加载态并重建 iframe。 */
  const reload = useCallback(() => {
    clearTimer();
    setPhase('loading');
    setFrameKey((key) => key + 1);
  }, [clearTimer]);

  function openInNewWindow(): void {
    if (iframeSrc === undefined) return;
    window.open(iframeSrc, '_blank', 'noopener,noreferrer');
  }

  if (plugin === undefined) {
    return (
      <div className="ffm-plugin-hub-library-detail">
        <style>{DETAIL_CSS}</style>
        <PageHeader title="组件库插件" description="未找到对应的模块。" />
        <EmptyState
          title="模块不存在"
          description={`未登记 id 为「${params.libraryId ?? ''}」的组件库模块，请从组件库插件列表重新选择。`}
          action={<Button onClick={() => navigate('/plugins/libraries')}>返回组件库插件</Button>}
        />
      </div>
    );
  }

  const runnable = plugin.iframeSrc !== undefined;

  return (
    <div className="ffm-plugin-hub-library-detail">
      <style>{DETAIL_CSS}</style>

      <div className="ffm-plugin-hub-library-detail__topbar">
        <Button variant="ghost" size="sm" onClick={() => navigate('/plugins/libraries')}>
          ← 返回组件库插件
        </Button>
        {runnable ? (
          <div className="ffm-plugin-hub-library-detail__actions">
            <Button variant="secondary" size="sm" onClick={reload}>
              刷新
            </Button>
            <Button size="sm" onClick={openInNewWindow}>
              新窗口打开
            </Button>
          </div>
        ) : null}
      </div>

      <PageHeader
        title={plugin.name}
        description={plugin.description}
        actions={
          <div className="ffm-plugin-hub-library-detail__meta">
            <Badge tone="info">v{plugin.sourceVersion}</Badge>
            <Badge tone={runnable ? 'success' : 'neutral'}>
              {runnable ? '可运行实例' : '未嵌入预览'}
            </Badge>
            {plugin.tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))}
          </div>
        }
      />

      {iframeSrc === undefined ? (
        <Card
          title="运行说明"
          description="此模块依赖构建工具或 Node 运行时，无法在浏览器内直接执行。"
        >
          <p className="ffm-plugin-hub-library-note">此模块需在本地运行，未嵌入预览。</p>
          <p className="ffm-plugin-hub-library-detail__hint">
            技术栈：{plugin.tags.join(' / ')}；请按下方源码路径进入外部仓库，在本地执行运行命令。
          </p>
        </Card>
      ) : (
        <>
          <div className="ffm-plugin-hub-library-stage">
            <iframe
              key={frameKey}
              className="ffm-plugin-hub-library-stage__frame"
              src={iframeSrc}
              title={`${plugin.name} 预览`}
              sandbox="allow-scripts allow-same-origin allow-forms"
              onLoad={handleLoad}
            />

            {phase === 'loading' ? (
              <div
                className="ffm-plugin-hub-library-overlay ffm-plugin-hub-library-overlay--loading"
                role="status"
              >
                <span className="ffm-plugin-hub-library-spinner" aria-hidden="true" />
                <p>正在加载插件实例，等待握手信号（最长 {READY_TIMEOUT_MS / 1000} 秒）…</p>
              </div>
            ) : null}

            {phase === 'timeout' ? (
              <div
                className="ffm-plugin-hub-library-overlay ffm-plugin-hub-library-overlay--error"
                role="alert"
              >
                <p className="ffm-plugin-hub-library-overlay__title">插件加载超时</p>
                <p className="ffm-plugin-hub-library-overlay__desc">
                  {READY_TIMEOUT_MS / 1000} 秒内未收到 ready 消息。请确认 Vue 插件产物已构建到{' '}
                  <code>/vue-plugins/vue-demo/</code>，或检查 iframe 是否被安全策略拦截。
                </p>
                <Button size="sm" onClick={reload}>
                  重新加载
                </Button>
              </div>
            ) : null}
          </div>

          <p className="ffm-plugin-hub-library-detail__hint">
            实例以同源 iframe 运行，当前地址：<code>{iframeSrc}</code>
          </p>
        </>
      )}

      <Card
        title="源码与运行"
        description="源码位于外部仓库 feature-plugins-libraries，本仓库只登记元数据与重建后的 Vue 实例。"
      >
        {renderSourceMeta(plugin)}
      </Card>

      <Card title="核心代码片段" description="摘自外部仓库真实源码，标注了文件位置与用途。">
        {renderSnippets(plugin.snippets)}
      </Card>
    </div>
  );
}
