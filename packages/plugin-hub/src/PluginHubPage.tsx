/**
 * @file 职责：插件总览页，展示已注册的 Vue 插件卡片、组件库插件入口与 iframe 接入说明。
 * 依赖：react-router-dom（跳转）、@repo/ui（PageHeader / Card / Button / Badge）、./plugins、./libraryPlugins。
 * 关键函数：PluginHubPage（页面组件）、handleCopy（复制 iframe 接入片段）。
 * 易踩坑：样式全部写在组件内 <style>，类名统一 ffm-plugin-hub- 前缀，避免污染宿主全局样式。
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

import { VUE_PLUGINS } from './plugins';
import { DOCS_LIBRARY_PLUGINS, LIBRARY_PLUGINS, RUNNABLE_LIBRARY_PLUGINS } from './libraryPlugins';

/** 提供给其他项目复用的 iframe 片段。 */
const IFRAME_SNIPPET = `<iframe
  src="/vue-plugins/vue-demo/#/counter"
  title="Vue 插件示例"
  sandbox="allow-scripts allow-same-origin allow-forms"
  style="width: 100%; height: calc(100vh - 280px); min-height: 480px; border: 0"
></iframe>`;

/** 插件挂载完成后应上报的 ready 消息体。 */
const READY_MESSAGE_SNIPPET = "{ type: 'ffm:vue-plugin-ready', pluginId }";

const PAGE_CSS = `
.ffm-plugin-hub-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.ffm-plugin-hub-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.ffm-plugin-hub-card {
  height: 100%;
}
.ffm-plugin-hub-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ffm-plugin-hub-card__src {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: #6b7280;
  word-break: break-all;
}
.ffm-plugin-hub-card__src code,
.ffm-plugin-hub-guide__steps code,
.ffm-plugin-hub-guide__code code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.ffm-plugin-hub-card__src code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  color: #1f2937;
  font-size: 12px;
}
.ffm-plugin-hub-card__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}
.ffm-plugin-hub-libraries__list {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.9;
  color: #374151;
}
.ffm-plugin-hub-guide__steps {
  margin: 0 0 16px;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.9;
  color: #374151;
}
.ffm-plugin-hub-guide__steps code {
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  font-size: 12px;
  word-break: break-all;
}
.ffm-plugin-hub-guide__code {
  margin: 0;
  padding: 14px 16px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
}
.ffm-plugin-hub-guide__code code {
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre;
}
`;

type CopyState = 'idle' | 'copied' | 'failed';

const COPY_LABEL: Record<CopyState, string> = {
  idle: '复制代码',
  copied: '已复制',
  failed: '复制失败',
};

export function PluginHubPage() {
  const navigate = useNavigate();
  const [copyState, setCopyState] = useState<CopyState>('idle');

  /** 复制 iframe 片段；浏览器不支持剪贴板时提示失败，不阻塞页面。 */
  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(IFRAME_SNIPPET);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <div className="ffm-plugin-hub-page">
      <style>{PAGE_CSS}</style>

      <PageHeader
        title="插件管理"
        description="面向非 React 技术栈的统一入口：Vue 插件构建为静态产物后由宿主同源托管，并以 iframe 运行。"
        actions={<Badge tone="info">{VUE_PLUGINS.length} 个 Vue 插件</Badge>}
      />

      <div className="ffm-plugin-hub-grid">
        {VUE_PLUGINS.map((plugin) => (
          <Card
            key={plugin.id}
            className="ffm-plugin-hub-card"
            title={plugin.name}
            description={plugin.description}
            action={<Badge tone="info">v{plugin.version}</Badge>}
          >
            <div className="ffm-plugin-hub-card__tags">
              {plugin.tags.map((tag) => (
                <Badge key={tag} tone="neutral">
                  {tag}
                </Badge>
              ))}
            </div>

            <p className="ffm-plugin-hub-card__src">
              iframe 地址：<code>{plugin.iframeSrc}</code>
            </p>

            <div className="ffm-plugin-hub-card__footer">
              <Button size="sm" onClick={() => navigate(`/plugins/${plugin.id}`)}>
                打开插件
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card
        className="ffm-plugin-hub-libraries"
        title="组件库插件"
        description="登记外部仓库 feature-plugins-libraries 中的前端常用库与工具链模块：可运行实例以同源 iframe 运行，构建 / Node / CLI 类模块提供说明页。"
        action={<Badge tone="success">{LIBRARY_PLUGINS.length} 个模块</Badge>}
      >
        <ul className="ffm-plugin-hub-libraries__list">
          <li>
            可运行实例（{RUNNABLE_LIBRARY_PLUGINS.length}
            ）：html2canvas、qrcode、fabric、CSS-Doodle、 Three.js、dataToImage
          </li>
          <li>
            本地运行说明（{DOCS_LIBRARY_PLUGINS.length}）：Webpack、Jest、Mock、Plop、Node CLI
          </li>
        </ul>

        <div className="ffm-plugin-hub-card__footer">
          <Button size="sm" onClick={() => navigate('/plugins/libraries')}>
            查看组件库插件
          </Button>
        </div>
      </Card>

      <Card
        className="ffm-plugin-hub-guide"
        title="接入说明"
        description="任何非 React 前端项目都按同一路径接入：构建静态产物，放入宿主 public 目录，再由 iframe 同源加载。"
        action={
          <Button variant="secondary" size="sm" onClick={() => void handleCopy()}>
            {COPY_LABEL[copyState]}
          </Button>
        }
      >
        <ol className="ffm-plugin-hub-guide__steps">
          <li>
            Vue 用 Vite 构建，<code>base</code> 固定为 <code>/vue-plugins/vue-demo/</code>，路由使用
            hash 模式。
          </li>
          <li>
            产物放到 <code>apps/web/public/vue-plugins/vue-demo/</code>，开发态由 Vite 代理{' '}
            <code>/vue-plugins</code>。
          </li>
          <li>
            iframe 最小权限 <code>sandbox</code>，同源即可复用宿主 Cookie 与静态资源。
          </li>
          <li>
            插件挂载后上报 <code>{READY_MESSAGE_SNIPPET}</code>，宿主校验 origin 后结束加载态。
          </li>
        </ol>

        <pre className="ffm-plugin-hub-guide__code">
          <code>{IFRAME_SNIPPET}</code>
        </pre>
      </Card>
    </div>
  );
}
