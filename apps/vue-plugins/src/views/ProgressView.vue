<!--
  ProgressView.vue：vue-progress「Vue 数据看板」
  依赖：vue（ref/computed），图表为纯 CSS 柱状图，禁止引入 ECharts 等图表库
  关键：datasets 三组数据共用同一批分类、maxValue 归一化、percent/barHeight 计算柱高
  易踩坑：v-for 的 key 必须保持稳定（用分类名），否则切换数据集时过渡动画失效
-->
<script setup lang="ts">
import { computed, ref } from 'vue';

interface ChartItem {
  label: string;
  value: number;
}

interface Dataset {
  id: string;
  name: string;
  description: string;
  items: ChartItem[];
}

/** 三组数据共用同一批分类，切换数据集时柱子高度可以平滑过渡 */
const CHANNELS = ['直接访问', '搜索引擎', '社交平台', '邮件推广', '合作站点', '线下活动'] as const;

function buildItems(values: readonly number[]): ChartItem[] {
  return CHANNELS.map((label, index) => ({ label, value: values[index] ?? 0 }));
}

const WEEK_DATASET: Dataset = {
  id: 'week',
  name: '本周',
  description: '本周各渠道访问量（示例数据，单位：次）',
  items: buildItems([3200, 5400, 2600, 1480, 960, 720]),
};

const LAST_WEEK_DATASET: Dataset = {
  id: 'last-week',
  name: '上周',
  description: '上周各渠道访问量（示例数据，单位：次）',
  items: buildItems([2800, 4600, 3100, 1200, 860, 940]),
};

const MONTH_DATASET: Dataset = {
  id: 'month',
  name: '本月',
  description: '本月各渠道访问量累计（示例数据，单位：次）',
  items: buildItems([12800, 21400, 10600, 5600, 4200, 2900]),
};

const datasets: Dataset[] = [WEEK_DATASET, LAST_WEEK_DATASET, MONTH_DATASET];

const activeId = ref(WEEK_DATASET.id);

const currentDataset = computed(
  () => datasets.find((dataset) => dataset.id === activeId.value) ?? WEEK_DATASET,
);

/** 柱状图以当前数据集的最大值为 100% */
const maxValue = computed(() =>
  currentDataset.value.items.reduce((max, item) => Math.max(max, item.value), 1),
);

const total = computed(() => currentDataset.value.items.reduce((sum, item) => sum + item.value, 0));

const average = computed(() =>
  Math.round(total.value / Math.max(currentDataset.value.items.length, 1)),
);

const peak = computed(() => {
  const first = currentDataset.value.items[0] ?? { label: '—', value: 0 };
  return currentDataset.value.items.reduce(
    (max, item) => (item.value > max.value ? item : max),
    first,
  );
});

/** 峰值渠道在合计中的占比 */
const peakShare = computed(() => Math.round((peak.value.value / Math.max(total.value, 1)) * 100));

function percent(value: number): number {
  return Math.round((value / maxValue.value) * 100);
}

/** 极小值也保留可见高度，避免柱子被压成一条线 */
function barHeight(value: number): string {
  return `${Math.max(percent(value), 4)}%`;
}
</script>

<template>
  <section class="board">
    <header class="board__head">
      <div>
        <h2 class="board__title">Vue 数据看板</h2>
        <p class="board__desc">
          响应式数据驱动纯 CSS 柱状图，切换数据集时柱高带过渡动画，不引入任何图表库。
        </p>
      </div>
      <span class="board__tag">vue-progress</span>
    </header>

    <article class="board__body">
      <div class="board__switch" role="group" aria-label="切换数据集">
        <button
          v-for="dataset in datasets"
          :key="dataset.id"
          type="button"
          class="board__switch-btn"
          :class="{ 'board__switch-btn--active': dataset.id === currentDataset.id }"
          @click="activeId = dataset.id"
        >
          {{ dataset.name }}
        </button>
      </div>

      <p class="board__caption">{{ currentDataset.description }}</p>

      <div class="board__stats">
        <div class="stat">
          <span class="stat__label">合计</span>
          <strong class="stat__value">{{ total.toLocaleString('zh-CN') }}</strong>
        </div>
        <div class="stat">
          <span class="stat__label">峰值 · {{ peak.label }}</span>
          <strong class="stat__value">{{ peak.value.toLocaleString('zh-CN') }}</strong>
        </div>
        <div class="stat">
          <span class="stat__label">平均值</span>
          <strong class="stat__value">{{ average.toLocaleString('zh-CN') }}</strong>
        </div>
        <div class="stat">
          <span class="stat__label">峰值占比</span>
          <strong class="stat__value">{{ peakShare }}%</strong>
        </div>
      </div>

      <div class="chart" role="img" :aria-label="`${currentDataset.name}各渠道访问量柱状图`">
        <div v-for="item in currentDataset.items" :key="item.label" class="chart__col">
          <span class="chart__value">{{ item.value.toLocaleString('zh-CN') }}</span>
          <div class="chart__track">
            <div class="chart__bar" :style="{ height: barHeight(item.value) }"></div>
          </div>
          <span class="chart__label">{{ item.label }}</span>
          <span class="chart__pct">{{ percent(item.value) }}%</span>
        </div>
      </div>

      <p class="board__note">百分比为该分类相对当前数据集最大值的占比，数值为示例数据。</p>
    </article>
  </section>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.board__head {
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

.board__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.board__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.board__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.board__body {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.board__switch {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: #f2f4fa;
}

.board__switch-btn {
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

.board__switch-btn:hover {
  color: #1c2434;
}

.board__switch-btn--active {
  background: #fff;
  color: #3b5bfd;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.08);
}

.board__caption {
  margin: 12px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.board__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid #eef1f7;
  border-radius: 10px;
  background: #f9fafd;
}

.stat__label {
  overflow: hidden;
  color: #6b7488;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stat__value {
  overflow: hidden;
  color: #1c2434;
  font-size: 16px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.chart {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 260px;
  margin-top: 18px;
  padding: 8px 4px 0;
}

.chart__col {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 100%;
}

.chart__value {
  color: #1c2434;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.chart__track {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  border-radius: 10px;
  background: #f2f4fa;
  overflow: hidden;
}

.chart__bar {
  width: 100%;
  max-width: 72px;
  min-height: 4px;
  border-radius: 10px 10px 0 0;
  background: linear-gradient(180deg, #7d96ff 0%, #3b5bfd 100%);
  transition: height 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.chart__label {
  overflow: hidden;
  max-width: 100%;
  color: #4a5570;
  font-size: 12px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chart__pct {
  color: #9aa2b5;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.board__note {
  margin: 14px 0 0;
  color: #9aa2b5;
  font-size: 12px;
}

@media (max-width: 640px) {
  .board__head,
  .board__body {
    padding: 14px;
    border-radius: 14px;
  }

  .chart {
    gap: 6px;
    height: 210px;
  }

  .chart__value {
    font-size: 11px;
  }
}
</style>
