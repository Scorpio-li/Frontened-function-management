<!--
  ImageView.vue：library-data-to-image「Canvas 数据转图片」
  依赖：原生 Canvas 2D（绘制细节在 ./canvasChart.ts），无第三方图表库
  关键：draw() 读取容器宽度后交给 drawBarChart 重绘；ResizeObserver 与 watch(activeId) 分别覆盖
        容器变化与数据集切换；exportPng() 用 toDataURL 导出 PNG
  易踩坑：容器宽度在隐藏 iframe 中可能为 0，必须兜底最小宽度，否则画布宽高为 0、导出得到空图
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ChartDataset, ChartItem } from './canvasChart';
import { drawBarChart } from './canvasChart';

const CHANNELS = ['直接访问', '搜索引擎', '社交平台', '邮件推广'] as const;

/** 四组数据共用同一批分类，便于逐列对比 */
function buildItems(values: readonly number[]): ChartItem[] {
  return CHANNELS.map((label, index) => ({ label, value: values[index] ?? 0 }));
}

const WEEK: ChartDataset = {
  id: 'week',
  name: '本周',
  description: '本周各渠道新增访问',
  unit: '次',
  items: buildItems([3200, 5400, 2600, 1480]),
};

const LAST_MONTH: ChartDataset = {
  id: 'last-month',
  name: '上月',
  description: '上月各渠道新增注册',
  unit: '人',
  items: buildItems([860, 1420, 930, 410]),
};

const QUARTER: ChartDataset = {
  id: 'quarter',
  name: '本季度',
  description: '本季度各渠道订单量',
  unit: '单',
  items: buildItems([1240, 2180, 1690, 620]),
};

const datasets: ChartDataset[] = [WEEK, LAST_MONTH, QUARTER];

/** 画布逻辑高度，宽度跟随容器 */
const CHART_HEIGHT = 300;

const stageRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const activeId = ref(WEEK.id);
const errorMessage = ref('');

const currentDataset = computed(
  () => datasets.find((dataset) => dataset.id === activeId.value) ?? WEEK,
);

const total = computed(() => currentDataset.value.items.reduce((sum, item) => sum + item.value, 0));

const peak = computed(() =>
  currentDataset.value.items.reduce(
    (max, item) => (item.value > max.value ? item : max),
    currentDataset.value.items[0] ?? { label: '—', value: 0 },
  ),
);

const average = computed(() =>
  Math.round(total.value / Math.max(currentDataset.value.items.length, 1)),
);

function draw(): void {
  const canvas = canvasRef.value;
  const stage = stageRef.value;
  if (!canvas || !stage) return;
  const width = Math.max(Math.round(stage.clientWidth), 320);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const ok = drawBarChart(canvas, currentDataset.value, {
    width,
    height: CHART_HEIGHT,
    pixelRatio,
  });
  errorMessage.value = ok ? '' : '当前浏览器不支持 Canvas 2D';
}

function exportPng(): void {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `canvas-chart-${currentDataset.value.id}.png`;
  link.click();
}

let observer: ResizeObserver | null = null;

onMounted(() => {
  draw();
  const stage = stageRef.value;
  if (!stage) return;
  observer = new ResizeObserver(() => draw());
  observer.observe(stage);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

watch(activeId, () => {
  void nextTick(draw);
});
</script>

<template>
  <section class="image-view">
    <header class="image-view__head">
      <div>
        <h2 class="image-view__title">Canvas 数据转图片</h2>
        <p class="image-view__desc">
          不依赖图表库，用原生 Canvas 2D 绘制带渐变柱与坐标轴的柱状图，再通过
          <code>toDataURL</code> 导出 PNG，适合生成可存档的报表快照。
        </p>
      </div>
      <span class="image-view__tag">library-data-to-image</span>
    </header>

    <article class="image">
      <div class="image__switch" role="group" aria-label="切换数据集">
        <button
          v-for="dataset in datasets"
          :key="dataset.id"
          type="button"
          class="image__switch-btn"
          :class="{ 'image__switch-btn--active': dataset.id === activeId }"
          @click="activeId = dataset.id"
        >
          {{ dataset.name }}
        </button>
      </div>

      <div ref="stageRef" class="image__stage">
        <canvas ref="canvasRef"></canvas>
      </div>

      <p v-if="errorMessage" class="alert">{{ errorMessage }}</p>

      <p class="image__summary">
        合计 <strong>{{ total.toLocaleString('zh-CN') }}</strong>{{ currentDataset.unit }}
        <span class="image__dot">·</span>
        峰值 {{ peak.label }} <strong>{{ peak.value.toLocaleString('zh-CN') }}</strong>
        {{ currentDataset.unit }}
        <span class="image__dot">·</span>
        平均 <strong>{{ average.toLocaleString('zh-CN') }}</strong>{{ currentDataset.unit }}
      </p>

      <p class="image__note">
        柱高按当前数据集最大值归一化，纵轴 4 段等分；切换数据集或改变窗口宽度都会重绘，
        导出分辨率跟随设备像素比（上限 2 倍）。
      </p>

      <div class="image__toolbar">
        <button type="button" class="btn" @click="exportPng">导出图片</button>
        <span class="image__hint">canvas-chart-{{ currentDataset.id }}.png</span>
      </div>
    </article>
  </section>
</template>

<style scoped>
.image-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.image-view__head {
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

.image-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.image-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.image-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.image-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.image {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.image__switch {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: #f2f4fa;
}

.image__switch-btn {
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
    color 0.15s ease;
}

.image__switch-btn:hover {
  color: #1c2434;
}

.image__switch-btn--active {
  background: #fff;
  color: #3b5bfd;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.08);
}

.image__stage {
  margin-top: 14px;
  border: 1px solid #eef1f7;
  border-radius: 14px;
  background: #f9fafd;
  overflow: hidden;
}

.image__stage canvas {
  display: block;
  width: 100%;
}

.alert {
  margin: 12px 0 0;
  padding: 8px 12px;
  border: 1px solid #f5c6c6;
  border-radius: 8px;
  background: #fdecec;
  color: #c02626;
  font-size: 13px;
}

.image__summary {
  margin: 12px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.image__summary strong {
  color: #1c2434;
  font-variant-numeric: tabular-nums;
}

.image__dot {
  margin: 0 6px;
  color: #c3c8d6;
}

.image__note {
  margin: 8px 0 0;
  color: #9aa2b5;
  font-size: 12px;
}

.image__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #eef1f7;
}

.btn {
  padding: 8px 18px;
  border: none;
  border-radius: 8px;
  background: #3b5bfd;
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(59, 91, 253, 0.22);
  transition: background-color 0.15s ease;
}

.btn:hover {
  background: #2c49e0;
}

.image__hint {
  color: #9aa2b5;
  font-size: 12px;
}

@media (max-width: 640px) {
  .image-view__head,
  .image {
    padding: 14px;
    border-radius: 14px;
  }

  .image__toolbar .btn {
    flex: 1 1 auto;
  }
}
</style>
