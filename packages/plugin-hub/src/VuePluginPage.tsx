/**
 * @file 职责：插件详情页，在 iframe 中运行指定 Vue 插件，负责加载态、握手校验与超时重试。
 * 依赖：react（useCallback / useEffect / useRef / useState）、react-router-dom（useParams / useNavigate）、
 *       @repo/ui（PageHeader / Card / Button / Badge / EmptyState）、./plugins。
 * 关键函数：VuePluginPage（页面组件）、handleLoad（iframe 加载完成启动握手计时）、
 *           reload（重建 iframe 并复位加载态）。
 * 易踩坑：
 *   1. ready 消息可能早于 iframe 的 onLoad，超时回调必须用函数式 setState 判重，避免误报超时；
 *   2. 消息监听与计时器必须在 effect 清理函数里移除，重新加载时也要先清理旧计时器；
 *   3. 切换 pluginId 时必须复位加载态，否则会沿用上一个插件的「已就绪」状态。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Badge, Button, EmptyState, PageHeader } from '@repo/ui';

import { getVuePlugin, isVuePluginReadyMessage } from './plugins';

/** 等待 iframe 上报 ready 消息的最长时间。 */
const READY_TIMEOUT_MS = 8000;

type LoadPhase = 'loading' | 'ready' | 'timeout';

const DETAIL_CSS = `
.ffm-plugin-hub-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ffm-plugin-hub-detail__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-detail__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-detail__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ffm-plugin-hub-stage {
  position: relative;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}
.ffm-plugin-hub-stage__frame {
  display: block;
  width: 100%;
  height: calc(100vh - 280px);
  min-height: 480px;
  border: 0;
  background: #ffffff;
}
.ffm-plugin-hub-overlay {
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
.ffm-plugin-hub-overlay--loading {
  background: rgba(255, 255, 255, 0.94);
  pointer-events: none;
}
.ffm-plugin-hub-overlay--error {
  background: rgba(255, 255, 255, 0.97);
}
.ffm-plugin-hub-overlay__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #b91c1c;
}
.ffm-plugin-hub-overlay__desc {
  margin: 0 0 6px;
  max-width: 520px;
  line-height: 1.7;
  color: #4b5563;
}
.ffm-plugin-hub-overlay__desc code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}
.ffm-plugin-hub-spinner {
  width: 22px;
  height: 22px;
  border: 2px solid #d1d5db;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: ffm-plugin-hub-spin 0.8s linear infinite;
}
@keyframes ffm-plugin-hub-spin {
  to {
    transform: rotate(360deg);
  }
}
.ffm-plugin-hub-detail__hint {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
  word-break: break-all;
}
.ffm-plugin-hub-detail__hint code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
`;

export function VuePluginPage() {
  const params = useParams<{ pluginId: string }>();
  const navigate = useNavigate();
  const plugin = params.pluginId === undefined ? undefined : getVuePlugin(params.pluginId);

  const [phase, setPhase] = useState<LoadPhase>('loading');
  /** 递增后作为 iframe 的 key，强制浏览器重新加载以重试。 */
  const [frameKey, setFrameKey] = useState(0);
  const timeoutRef = useRef<number | null>(null);

  const pluginId = plugin?.id;

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const currentPluginId = pluginId;
    if (currentPluginId === undefined) return;

    // 切换插件时复位加载态，避免沿用上一个插件的「已就绪」状态。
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
  }, [pluginId, clearTimer]);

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
    if (plugin === undefined) return;
    window.open(plugin.iframeSrc, '_blank', 'noopener,noreferrer');
  }

  if (plugin === undefined) {
    return (
      <div className="ffm-plugin-hub-detail">
        <style>{DETAIL_CSS}</style>
        <PageHeader title="插件详情" description="未找到对应的插件实例。" />
        <EmptyState
          title="插件不存在"
          description={`未注册 id 为「${params.pluginId ?? ''}」的插件，请从插件总览重新选择。`}
          action={<Button onClick={() => navigate('/plugins')}>返回插件总览</Button>}
        />
      </div>
    );
  }

  return (
    <div className="ffm-plugin-hub-detail">
      <style>{DETAIL_CSS}</style>

      <div className="ffm-plugin-hub-detail__topbar">
        <Button variant="ghost" size="sm" onClick={() => navigate('/plugins')}>
          ← 返回插件总览
        </Button>
        <div className="ffm-plugin-hub-detail__actions">
          <Button variant="secondary" size="sm" onClick={reload}>
            刷新
          </Button>
          <Button size="sm" onClick={openInNewWindow}>
            新窗口打开
          </Button>
        </div>
      </div>

      <PageHeader
        title={plugin.name}
        description={plugin.description}
        actions={
          <div className="ffm-plugin-hub-detail__meta">
            <Badge tone="info">v{plugin.version}</Badge>
            {plugin.tags.map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))}
          </div>
        }
      />

      <div className="ffm-plugin-hub-stage">
        <iframe
          key={frameKey}
          className="ffm-plugin-hub-stage__frame"
          src={plugin.iframeSrc}
          title={`${plugin.name} 插件预览`}
          sandbox="allow-scripts allow-same-origin allow-forms"
          onLoad={handleLoad}
        />

        {phase === 'loading' ? (
          <div className="ffm-plugin-hub-overlay ffm-plugin-hub-overlay--loading" role="status">
            <span className="ffm-plugin-hub-spinner" aria-hidden="true" />
            <p>正在加载插件，等待握手信号（最长 {READY_TIMEOUT_MS / 1000} 秒）…</p>
          </div>
        ) : null}

        {phase === 'timeout' ? (
          <div className="ffm-plugin-hub-overlay ffm-plugin-hub-overlay--error" role="alert">
            <p className="ffm-plugin-hub-overlay__title">插件加载超时</p>
            <p className="ffm-plugin-hub-overlay__desc">
              {READY_TIMEOUT_MS / 1000} 秒内未收到 ready 消息。请确认 Vue 插件产物已构建到{' '}
              <code>/vue-plugins/vue-demo/</code>，或检查 iframe 是否被安全策略拦截。
            </p>
            <Button size="sm" onClick={reload}>
              重新加载
            </Button>
          </div>
        ) : null}
      </div>

      <p className="ffm-plugin-hub-detail__hint">
        插件以同源 iframe 运行，当前地址：<code>{plugin.iframeSrc}</code>
      </p>
    </div>
  );
}
