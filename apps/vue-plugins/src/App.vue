<!--
  App.vue：Vue 插件实例的外壳（标题、技术栈徽标、分组导航、当前插件说明）
  依赖：vue（computed/watch/onMounted）、vue-router（useRoute）、./router 的 pluginViews 与 VuePluginGroup
  关键：notifyReady 向宿主发送 ffm:vue-plugin-ready 握手；watch(route.fullPath) 在路由切换后重发；
        navGroups 按 view.group 把导航分成「Vue 插件 / 组件库插件」两组
  易踩坑：消息 targetOrigin 必须是 window.location.origin（同源 iframe），不要用 '*'；
         新增路由必须写进 pluginViews，否则 activeView 为空、握手消息不会发送
-->
<script setup lang="ts">
import { computed, nextTick, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { VuePluginGroup } from './router';
import { pluginViews } from './router';

const route = useRoute();

/** 导航分组顺序：与 router.ts 中的 VuePluginGroup 联合类型保持一致 */
const GROUP_ORDER: readonly VuePluginGroup[] = ['Vue 插件', '组件库插件'];

/** 当前 hash 路由对应的插件实例信息 */
const activeView = computed(() => pluginViews.find((view) => view.path === route.path));

/** 分组后的导航数据，空分组自动隐藏 */
const navGroups = computed(() =>
  GROUP_ORDER.map((group) => ({
    group,
    views: pluginViews.filter((view) => view.group === group),
  })).filter((entry) => entry.views.length > 0),
);

/** 向宿主发送握手消息：宿主校验 event.origin 与 type 后结束加载态 */
function notifyReady(pluginId: string): void {
  if (typeof window === 'undefined') return;
  window.parent.postMessage({ type: 'ffm:vue-plugin-ready', pluginId }, window.location.origin);
}

watch(
  () => route.fullPath,
  () => {
    const pluginId = activeView.value?.pluginId;
    if (!pluginId) return;
    // 等本次路由渲染完成再通知，宿主收到消息时页面内容已可见。
    void nextTick(() => {
      notifyReady(pluginId);
    });
  },
  { immediate: true },
);

// 兜底：挂载完成后补发一次，避免首屏路由在 watch 建立前就已解析完成
onMounted(() => {
  const pluginId = activeView.value?.pluginId;
  if (pluginId) notifyReady(pluginId);
});
</script>

<template>
  <div class="vue-app">
    <header class="vue-app__header">
      <div class="vue-app__brand">
        <h1 class="vue-app__title">Vue 3 插件实例</h1>
        <ul class="vue-app__badges">
          <li>Vue 3</li>
          <li>Vue Router 4</li>
          <li>Vite 7</li>
          <li>TypeScript</li>
        </ul>
      </div>
      <p class="vue-app__hint">
        以同源 iframe 嵌入宿主，使用 hash 路由与独立资源 base，与 React 宿主运行时完全隔离。
      </p>
      <nav class="vue-app__nav" aria-label="插件实例导航">
        <div v-for="entry in navGroups" :key="entry.group" class="vue-app__nav-group">
          <span class="vue-app__nav-group-title">{{ entry.group }}</span>
          <div class="vue-app__nav-links">
            <RouterLink
              v-for="view in entry.views"
              :key="view.pluginId"
              :to="view.path"
              class="vue-app__nav-link"
              active-class="vue-app__nav-link--active"
            >
              {{ view.label }}
            </RouterLink>
          </div>
        </div>
      </nav>
      <p class="vue-app__current">
        当前插件：<strong>{{ activeView?.title ?? '加载中…' }}</strong>
        <span class="vue-app__sep">·</span>
        <code>{{ activeView?.pluginId ?? '—' }}</code>
      </p>
      <p class="vue-app__summary">{{ activeView?.summary ?? '' }}</p>
    </header>

    <main class="vue-app__main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
/* 仅重置本 iframe 文档的 body，避免白边；不会影响宿主页面。 */
:global(html),
:global(body) {
  margin: 0;
  padding: 0;
  background: #f5f6fa;
}

.vue-app {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 22px 24px 28px;
  background: #f5f6fa;
  color: #1c2434;
  font-family:
    'Inter',
    'PingFang SC',
    'Hiragino Sans GB',
    'Microsoft YaHei',
    system-ui,
    -apple-system,
    sans-serif;
  font-size: 14px;
  line-height: 1.6;
}

.vue-app__header {
  padding: 18px 20px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.06);
}

.vue-app__brand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.vue-app__title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.vue-app__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vue-app__badges li {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.vue-app__hint {
  margin: 8px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.vue-app__nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.vue-app__nav-link {
  padding: 7px 14px;
  border: 1px solid #e3e6ef;
  border-radius: 999px;
  background: #fff;
  color: #6b7488;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.vue-app__nav-link:hover {
  border-color: #c9cfe0;
  background: #fafbff;
  color: #1c2434;
}

.vue-app__nav-link--active,
.vue-app__nav-link--active:hover {
  border-color: transparent;
  background: #3b5bfd;
  color: #fff;
  box-shadow: 0 6px 16px rgba(59, 91, 253, 0.22);
}

.vue-app__current {
  margin: 12px 0 0;
  color: #1c2434;
  font-size: 13px;
}

.vue-app__current code {
  padding: 1px 6px;
  border-radius: 6px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
}

.vue-app__sep {
  margin: 0 6px;
  color: #c3c8d6;
}

.vue-app__summary {
  margin: 4px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.vue-app__main {
  margin-top: 16px;
}

@media (max-width: 640px) {
  .vue-app {
    padding: 14px;
  }

  .vue-app__header {
    padding: 14px;
    border-radius: 14px;
  }

  .vue-app__title {
    font-size: 17px;
  }

  .vue-app__nav {
    gap: 6px;
  }

  .vue-app__nav-link {
    flex: 1 1 auto;
    padding: 7px 10px;
    text-align: center;
  }
}
</style>
