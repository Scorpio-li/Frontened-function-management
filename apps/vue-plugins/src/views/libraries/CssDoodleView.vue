<!--
  CssDoodleView.vue：library-css-doodle「CSS-Doodle 动画」
  依赖：css-doodle（import 'css-doodle' 即注册 <css-doodle> 自定义元素）
  关键：patterns 里放 3 套规则文本，模板用 :key + 插值把规则作为元素文本渲染；
        切换图案时 Vue 重建元素，新元素在插入文档前后即带有规则，css-doodle 连接时直接解析
  易踩坑：<css-doodle> 必须通过 vite 的 isCustomElement 声明，否则 Vue 会当成未注册组件；
         元素属性会被 css-doodle 当作 CSS 规则解析，所以除了组件自身 class 外不要加无关属性
-->
<script setup lang="ts">
import 'css-doodle';
import { computed, ref } from 'vue';

interface DoodlePattern {
  id: string;
  name: string;
  description: string;
  rules: string;
}

const AURORA: DoodlePattern = {
  id: 'aurora',
  name: '极光网格',
  description: '14 × 14 网格里的随机渐变方块，缩放与透明度错峰呼吸。',
  rules: `:doodle {
  @grid: 14x14;
  @size: 100% 100%;
  background: #0f1424;
}
border-radius: 4px;
background: linear-gradient(@r(120deg, 240deg), hsl(@r(200, 280), 88%, 68%), hsl(@r(180, 250), 90%, 46%));
opacity: @r(0.35, 1);
animation: breathe 3.2s ease-in-out infinite @r(0s, 2s) alternate;

@keyframes breathe {
  to {
    transform: scale(0.55) rotate(45deg);
    opacity: 0.12;
  }
}`,
};

const DOTS: DoodlePattern = {
  id: 'dots',
  name: '圆点涟漪',
  description: '9 × 9 圆点按各自节奏缩放，叠加出持续扩散的涟漪。',
  rules: `:doodle {
  @grid: 9x9;
  @size: 100% 100%;
  background: #0f1424;
}
border-radius: 50%;
background: radial-gradient(circle at 35% 30%, #fff 0%, hsl(@r(210, 330), 92%, 62%) 72%);
animation: ripple 2.6s ease-in-out infinite @r(0s, 2.4s);

@keyframes ripple {
  0%, 100% {
    transform: scale(0.18);
    opacity: 0.25;
  }
  50% {
    transform: scale(1);
    opacity: 1;
  }
}`,
};

const SPIRAL: DoodlePattern = {
  id: 'spiral',
  name: '旋转条纹',
  description: '16 × 16 细长条各自旋转，叠出缓慢流动的螺旋纹理。',
  rules: `:doodle {
  @grid: 16x16;
  @size: 100% 100%;
  background: #0f1424;
}
background: linear-gradient(@r(0deg, 360deg), hsl(@r(150, 210), 85%, 60%), hsl(@r(250, 300), 85%, 55%));
border-radius: @r(2px, 8px);
animation: twist 5s linear infinite;
animation-delay: @r(-5s, 0s);

@keyframes twist {
  to {
    transform: rotate(360deg) scale(0.5);
  }
}`,
};

const patterns: DoodlePattern[] = [AURORA, DOTS, SPIRAL];

const activeId = ref(AURORA.id);
const activePattern = computed(
  () => patterns.find((pattern) => pattern.id === activeId.value) ?? AURORA,
);
</script>

<template>
  <section class="doodle-view">
    <header class="doodle-view__head">
      <div>
        <h2 class="doodle-view__title">CSS-Doodle 动画</h2>
        <p class="doodle-view__desc">
          css-doodle 用 <code>@grid</code>、<code>@r</code> 这类函数把一段 CSS 规则展开成
          大量图形，图案在 Shadow DOM 内运行，不会污染宿主样式。
        </p>
      </div>
      <span class="doodle-view__tag">library-css-doodle</span>
    </header>

    <article class="doodle">
      <div class="doodle__switch" role="group" aria-label="切换图案">
        <button
          v-for="pattern in patterns"
          :key="pattern.id"
          type="button"
          class="doodle__switch-btn"
          :class="{ 'doodle__switch-btn--active': pattern.id === activeId }"
          @click="activeId = pattern.id"
        >
          {{ pattern.name }}
        </button>
      </div>

      <p class="doodle__caption">{{ activePattern.description }}</p>

      <div class="doodle__frame">
        <!-- :key 变化即重建自定义元素，规则文本随元素一起就绪，卸载时元素被移除、动画随之停止 -->
        <css-doodle :key="activePattern.id">{{ activePattern.rules }}</css-doodle>
      </div>

      <details class="doodle__code">
        <summary>查看当前规则</summary>
        <pre>{{ activePattern.rules }}</pre>
      </details>
    </article>
  </section>
</template>

<style scoped>
.doodle-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.doodle-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 16px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.06);
}

.doodle-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.doodle-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.doodle-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.doodle-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.doodle {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.doodle__switch {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: #f2f4fa;
}

.doodle__switch-btn {
  padding: 6px 14px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #6b7488;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.doodle__switch-btn:hover {
  color: #1c2434;
}

.doodle__switch-btn--active {
  background: #fff;
  color: #3b5bfd;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.08);
}

.doodle__caption {
  margin: 12px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.doodle__frame {
  height: 340px;
  margin-top: 14px;
  padding: 10px;
  border: 1px solid #eef1f7;
  border-radius: 14px;
  background: #0f1424;
  overflow: hidden;
}

/* 自定义元素铺满容器；元素内部尺寸由 css-doodle 的 :doodle 规则接管 */
.doodle__frame css-doodle {
  display: block;
  width: 100%;
  height: 100%;
}

.doodle__code {
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px dashed #e3e6ef;
  border-radius: 10px;
  background: #f9fafd;
}

.doodle__code summary {
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.doodle__code pre {
  overflow: auto;
  max-height: 220px;
  margin: 8px 0 0;
  color: #4a5570;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre;
}

@media (max-width: 640px) {
  .doodle-view__head,
  .doodle {
    padding: 14px;
    border-radius: 14px;
  }

  .doodle__frame {
    height: 260px;
  }
}
</style>
