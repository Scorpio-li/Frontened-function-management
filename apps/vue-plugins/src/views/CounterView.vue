<!--
  CounterView.vue：vue-counter「Vue 响应式计数器」
  依赖：vue（ref/computed/watch），无外部库
  关键：step 计算属性兜底非法步长、watch(count) 写入 changeLog、reset 清空记录
  易踩坑：input 在 v-model.number 下可能得到字符串，需 Number() 后再判断
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

/** 输入框在 v-model.number 下可能是数字或未解析的字符串 */
type StepInput = number | string;

const count = ref(0);
const stepInput = ref<StepInput>(1);
const changeLog = ref<string[]>([]);

/** 非法或为 0 的步长回退为 1，避免计数卡死 */
const step = computed(() => {
  const value = Number(stepInput.value);
  return Number.isFinite(value) && value !== 0 ? Math.trunc(value) : 1;
});

/** computed 带缓存：只有 count 变化时才重新求值 */
const doubled = computed(() => count.value * 2);
const parity = computed(() => (Math.abs(count.value) % 2 === 0 ? '偶数' : '奇数'));

// watch 记录每一次计数变化，只保留最近 6 条
watch(count, (next, previous) => {
  const delta = next - previous;
  const sign = delta >= 0 ? '+' : '';
  changeLog.value = [`${previous} → ${next}（${sign}${delta}）`, ...changeLog.value].slice(0, 6);
});

function increase(): void {
  count.value += step.value;
}

function decrease(): void {
  count.value -= step.value;
}

function reset(): void {
  count.value = 0;
  changeLog.value = [];
}
</script>

<template>
  <section class="counter-view">
    <header class="counter-view__head">
      <div>
        <h2 class="counter-view__title">Vue 响应式计数器</h2>
        <p class="counter-view__desc">
          用 <code>ref</code> 保存计数、<code>computed</code> 派生双倍值、<code>watch</code>
          记录最近变化，展示 Vue 3 组合式 API 的响应式数据流。
        </p>
      </div>
      <span class="counter-view__tag">vue-counter</span>
    </header>

    <article class="counter">
      <p class="counter__caption">当前计数</p>
      <p class="counter__value">{{ count }}</p>
      <p class="counter__meta">
        双倍值 <strong>{{ doubled }}</strong>
        <span class="counter__dot">·</span>
        当前为{{ parity }}
      </p>

      <div class="counter__actions">
        <button type="button" class="counter__btn" @click="decrease">− {{ step }}</button>
        <button type="button" class="counter__btn counter__btn--primary" @click="increase">
          + {{ step }}
        </button>
        <button type="button" class="counter__btn counter__btn--ghost" @click="reset">重置</button>
      </div>

      <label class="counter__step">
        <span>步长</span>
        <input v-model.number="stepInput" type="number" min="1" step="1" inputmode="numeric" />
      </label>
    </article>

    <div class="counter-view__grid">
      <article class="panel">
        <h3 class="panel__title">最近变化</h3>
        <ul v-if="changeLog.length" class="panel__list">
          <li v-for="(item, index) in changeLog" :key="`${item}-${index}`">{{ item }}</li>
        </ul>
        <p v-else class="panel__muted">还没有变化记录，点击 + / − 试试。</p>
      </article>

      <article class="panel">
        <h3 class="panel__title">响应式要点</h3>
        <ul class="panel__list panel__list--plain">
          <li><code>ref()</code> 包装基础类型，模板中自动解包。</li>
          <li><code>computed()</code> 基于依赖缓存，避免重复计算。</li>
          <li><code>watch()</code> 监听 count，记录每次变化。</li>
          <li><code>&lt;script setup&gt;</code> 顶层变量直接暴露给模板。</li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
.counter-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.counter-view__head {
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

.counter-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.counter-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.counter-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.counter {
  padding: 22px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
  text-align: center;
}

.counter__caption {
  margin: 0;
  color: #6b7488;
  font-size: 12px;
  letter-spacing: 0.4px;
}

.counter__value {
  margin: 4px 0 0;
  font-size: 52px;
  font-weight: 700;
  line-height: 1.15;
  color: #3b5bfd;
  font-variant-numeric: tabular-nums;
  transition: transform 0.2s ease;
}

.counter__meta {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.counter__meta strong {
  color: #1c2434;
  font-variant-numeric: tabular-nums;
}

.counter__dot {
  margin: 0 8px;
  color: #c3c8d6;
}

.counter__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
}

.counter__btn {
  box-sizing: border-box;
  height: 38px;
  min-width: 76px;
  padding: 0 16px;
  border: 1px solid #e3e6ef;
  border-radius: 8px;
  background: #fff;
  color: #1c2434;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.counter__btn:hover {
  border-color: #c9cfe0;
  background: #fafbff;
}

.counter__btn--primary {
  border-color: transparent;
  background: #3b5bfd;
  color: #fff;
  box-shadow: 0 6px 16px rgba(59, 91, 253, 0.22);
}

.counter__btn--primary:hover {
  background: #2c49e0;
}

.counter__btn--ghost {
  border-color: transparent;
  background: transparent;
  color: #6b7488;
}

.counter__btn--ghost:hover {
  background: #f0f2f8;
  color: #1c2434;
}

.counter__step {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  color: #6b7488;
  font-size: 13px;
}

.counter__step input {
  box-sizing: border-box;
  width: 88px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid #e3e6ef;
  border-radius: 8px;
  background: #fff;
  color: #1c2434;
  font-family: inherit;
  font-size: 13px;
  outline: none;
}

.counter__step input:focus {
  border-color: #3b5bfd;
  box-shadow: 0 0 0 3px rgba(59, 91, 253, 0.14);
}

.counter-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}

.panel {
  padding: 16px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 14px;
  background: #fff;
}

.panel__title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 700;
}

.panel__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: #4a5570;
  font-size: 13px;
}

.panel__list li {
  padding: 6px 10px;
  border-radius: 8px;
  background: #f7f8fc;
  font-variant-numeric: tabular-nums;
}

.panel__list--plain li {
  border-radius: 0;
  background: transparent;
  padding: 0;
}

.panel__list code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.panel__muted {
  margin: 0;
  color: #6b7488;
  font-size: 13px;
}

@media (max-width: 640px) {
  .counter__value {
    font-size: 42px;
  }

  .counter-view__head,
  .counter {
    padding: 14px;
    border-radius: 14px;
  }
}
</style>
