/**
 * @file 职责：组件库插件列表页，按「可运行实例 / 本地运行说明」分区展示外部仓库登记的全部模块。
 * 依赖：react-router-dom（跳转）、@repo/ui（PageHeader / Card / Button / Badge）、./libraryPlugins。
 * 关键函数：LibraryPluginsPage（页面组件）、LibraryCard（单张模块卡片，两个分区复用）。
 * 易踩坑：样式全部写在组件内 <style>，类名统一 ffm-plugin-hub- 前缀；
 *         源码路径可能很长，必须单行省略并保留 title 属性，否则卡片会被撑破。
 */
import { useNavigate } from 'react-router-dom';

import { Badge, Button, Card, PageHeader } from '@repo/ui';

import { DOCS_LIBRARY_PLUGINS, LIBRARY_PLUGINS, RUNNABLE_LIBRARY_PLUGINS } from './libraryPlugins';
import type { LibraryPluginEntry } from './libraryPlugins';

const PAGE_CSS = `
.ffm-plugin-hub-libraries {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.ffm-plugin-hub-libraries__grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.ffm-plugin-hub-libraries__card {
  height: 100%;
}
.ffm-plugin-hub-libraries__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ffm-plugin-hub-libraries__path {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 12px 0 0;
  font-size: 12px;
  color: #6b7280;
  min-width: 0;
}
.ffm-plugin-hub-libraries__path code {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  padding: 1px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  color: #1f2937;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
}
.ffm-plugin-hub-libraries__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}
.ffm-plugin-hub-libraries__section-title {
  margin: 0 0 2px;
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}
.ffm-plugin-hub-libraries__note {
  margin: 0 0 12px;
  font-size: 12px;
  line-height: 1.7;
  color: #6b7280;
}
`;

/** 单张模块卡片的入参。 */
interface LibraryCardProps {
  readonly plugin: LibraryPluginEntry;
  readonly onOpen: (id: string) => void;
}

/** 单张模块卡片：版本、类型标识、标签、源码路径与详情入口。 */
function LibraryCard({ plugin, onOpen }: LibraryCardProps) {
  const runnable = plugin.kind === 'runnable';

  return (
    <Card
      className="ffm-plugin-hub-libraries__card"
      title={plugin.name}
      description={plugin.description}
      action={<Badge tone="info">{plugin.sourceVersion}</Badge>}
    >
      <div className="ffm-plugin-hub-libraries__tags">
        <Badge tone={runnable ? 'success' : 'neutral'}>
          {runnable ? '可运行实例' : '未嵌入预览'}
        </Badge>
        {plugin.tags.map((tag) => (
          <Badge key={tag} tone="neutral">
            {tag}
          </Badge>
        ))}
      </div>

      <p className="ffm-plugin-hub-libraries__path" title={plugin.sourcePath}>
        源码：<code title={plugin.sourcePath}>{plugin.sourcePath}</code>
      </p>

      <div className="ffm-plugin-hub-libraries__footer">
        <Button size="sm" onClick={() => onOpen(plugin.id)}>
          {runnable ? '运行示例' : '查看说明'}
        </Button>
      </div>
    </Card>
  );
}

export function LibraryPluginsPage() {
  const navigate = useNavigate();

  /** 进入模块详情：可运行项打开 iframe 实例，说明项打开说明页。 */
  function openDetail(id: string): void {
    navigate(`/plugins/libraries/${id}`);
  }

  return (
    <div className="ffm-plugin-hub-libraries">
      <style>{PAGE_CSS}</style>

      <PageHeader
        title="组件库插件"
        description="登记外部仓库 feature-plugins-libraries 中的前端常用库与工具链示例：可运行模块以同源 iframe 运行，构建 / Node / CLI 类模块提供说明页。"
        actions={
          <div className="ffm-plugin-hub-libraries__tags">
            <Badge tone="info">
              {LIBRARY_PLUGINS.length} 个模块 · {RUNNABLE_LIBRARY_PLUGINS.length} 个可运行
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => navigate('/plugins')}>
              ← 返回插件总览
            </Button>
          </div>
        }
      />

      <section>
        <p className="ffm-plugin-hub-libraries__section-title">
          可运行实例（{RUNNABLE_LIBRARY_PLUGINS.length}）
        </p>
        <p className="ffm-plugin-hub-libraries__note">
          已在 Vue 插件应用中重建为可交互实例，通过同源 iframe 直接体验，不引入宿主主包。
        </p>
        <div className="ffm-plugin-hub-libraries__grid">
          {RUNNABLE_LIBRARY_PLUGINS.map((plugin) => (
            <LibraryCard key={plugin.id} plugin={plugin} onOpen={openDetail} />
          ))}
        </div>
      </section>

      <section>
        <p className="ffm-plugin-hub-libraries__section-title">
          本地运行说明（{DOCS_LIBRARY_PLUGINS.length}）
        </p>
        <p className="ffm-plugin-hub-libraries__note">
          构建工具、测试与 Node
          脚本无法在浏览器内运行，仅登记元数据、源码路径、运行命令与核心代码片段。
        </p>
        <div className="ffm-plugin-hub-libraries__grid">
          {DOCS_LIBRARY_PLUGINS.map((plugin) => (
            <LibraryCard key={plugin.id} plugin={plugin} onOpen={openDetail} />
          ))}
        </div>
      </section>
    </div>
  );
}
