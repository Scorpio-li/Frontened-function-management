import { Link } from 'react-router-dom';

import { resolveFeaturePath, useFeatures } from '@repo/core';
import { LIBRARY_PLUGINS, VUE_PLUGINS } from '@repo/plugin-hub';
import { Card, PageHeader } from '@repo/ui';

import { useAuth } from '../auth/useAuth';

const ROLE_LABELS = {
  admin: '管理员',
  viewer: '查看者',
} as const;

const PLUGIN_COUNT = VUE_PLUGINS.length + LIBRARY_PLUGINS.length;

/** 首页快捷跳转项，adminOnly 用于过滤仅管理员可见的入口。 */
interface QuickLink {
  readonly to: string;
  readonly label: string;
  readonly description: string;
  readonly adminOnly?: boolean;
}

const QUICK_LINKS: readonly QuickLink[] = [
  {
    to: '/css-effect',
    label: 'CSS 效果',
    description: '分类管理、效果预览与图片素材',
  },
  {
    to: '/plugins',
    label: '插件管理',
    description: 'Vue 插件实例与组件库示例',
  },
  {
    to: '/plugins/libraries',
    label: '组件库插件',
    description: '11 个第三方库模块与可运行实例',
  },
  {
    to: '/features',
    label: '功能配置',
    description: '启用或停用功能模块',
    adminOnly: true,
  },
  {
    to: '/accounts',
    label: '账号管理',
    description: '维护查看者账号',
    adminOnly: true,
  },
];

export function HomePage() {
  const { user } = useAuth();
  const entries = useFeatures();
  const enabledEntries = entries.filter((entry) => entry.enabled);
  const routeCount = enabledEntries.reduce(
    (total, entry) => total + entry.feature.routes.length,
    0,
  );
  const isAdmin = user?.role === 'admin';
  const quickLinks = QUICK_LINKS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="page">
      <PageHeader
        title={`欢迎，${user?.username ?? '访客'}`}
        description="这里汇总了功能模块、CSS 效果与插件管理，可从下方卡片快速进入。"
      />

      <div className="stat-grid">
        <div className="stat-card">
          <p className="stat-card__label">当前角色</p>
          <p className="stat-card__value">{user ? ROLE_LABELS[user.role] : '未知'}</p>
          <p className="stat-card__hint">查看者仅可浏览，管理员可管理账号与功能</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">已启用功能</p>
          <p className="stat-card__value">{enabledEntries.length}</p>
          <p className="stat-card__hint">共 {entries.length} 个功能模块</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">可访问路由</p>
          <p className="stat-card__value">{routeCount}</p>
          <p className="stat-card__hint">来自已启用功能声明的路由</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">插件实例</p>
          <p className="stat-card__value">{PLUGIN_COUNT}</p>
          <p className="stat-card__hint">
            {VUE_PLUGINS.length} 个 Vue 插件 · {LIBRARY_PLUGINS.length} 个组件库模块
          </p>
        </div>
      </div>

      <div className="card-stack">
        <Card title="快捷跳转" description="常用模块入口，点击直接进入。">
          <div className="home-quick-grid">
            {quickLinks.map((item) => (
              <Link key={item.to} className="home-quick" to={item.to}>
                <span className="home-quick__label">{item.label}</span>
                <span className="home-quick__desc">{item.description}</span>
                <span className="home-quick__arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </Card>

        <div className="home-module-grid">
          <Card title="CSS 效果" description="与功能管理平级的平台模块。">
            <p className="home-module__text">
              按分类管理 CSS 动画、视觉效果与 ECharts
              资产，支持上传图片素材、编辑代码并在线运行预览。
            </p>
            <ul className="home-module__list">
              <li>分类管理：新增分类、排序与效果归属</li>
              <li>效果编辑：HTML / CSS / JS、CDN 链接与图片素材</li>
              <li>运行预览：同源 iframe 即时查看代码效果</li>
            </ul>
            <div className="home-module__actions">
              <Link className="ffm-button ffm-button--secondary ffm-button--sm" to="/css-effect">
                进入分类管理
              </Link>
            </div>
          </Card>

          <Card title="插件管理" description="异构技术栈插件的统一入口。">
            <p className="home-module__text">
              以同源 iframe 运行独立构建的插件：{VUE_PLUGINS.length} 个 Vue 3 实例， 以及{' '}
              {LIBRARY_PLUGINS.length} 个组件库模块（
              {LIBRARY_PLUGINS.filter((item) => item.kind === 'runnable').length} 个可运行）。
            </p>
            <div className="home-chip-row">
              {VUE_PLUGINS.map((plugin) => (
                <Link key={plugin.id} className="home-chip" to={`/plugins/${plugin.id}`}>
                  {plugin.name}
                </Link>
              ))}
            </div>
            <div className="home-module__actions">
              <Link className="ffm-button ffm-button--secondary ffm-button--sm" to="/plugins">
                插件总览
              </Link>
              <Link
                className="ffm-button ffm-button--secondary ffm-button--sm"
                to="/plugins/libraries"
              >
                组件库插件
              </Link>
            </div>
          </Card>
        </div>

        <Card
          title="功能模块"
          description={`已启用 ${enabledEntries.length} / ${entries.length} 个，停用的模块不生成路由。`}
        >
          <div className="home-feature-grid">
            {entries.map(({ feature, enabled }) => {
              const firstRoute = feature.routes[0];

              return (
                <article key={feature.id} className="home-feature" data-enabled={enabled}>
                  <div className="home-feature__head">
                    <h3>{feature.name}</h3>
                    <span
                      className={`home-badge ${enabled ? 'home-badge--on' : 'home-badge--off'}`}
                    >
                      {enabled ? '已启用' : '已停用'}
                    </span>
                  </div>
                  <p className="home-feature__desc">{feature.description ?? '暂无描述'}</p>
                  <p className="home-feature__meta">
                    v{feature.version ?? '0.0.0'} · {feature.routes.length} 个路由
                  </p>
                  <div className="home-feature__foot">
                    {enabled && firstRoute ? (
                      <Link
                        className="ffm-button ffm-button--secondary ffm-button--sm"
                        to={resolveFeaturePath(feature.id, firstRoute.path)}
                      >
                        进入
                      </Link>
                    ) : isAdmin ? (
                      <Link className="ffm-button ffm-button--ghost ffm-button--sm" to="/features">
                        去启用
                      </Link>
                    ) : (
                      <span className="home-feature__disabled">请联系管理员启用</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
