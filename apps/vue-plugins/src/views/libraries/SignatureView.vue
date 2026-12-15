<!--
  SignatureView.vue：library-fabric「fabric 可视化签名」
  依赖：fabric v7（ESM 命名导出 Canvas / PencilBrush）
  关键：onMounted 里命令式创建 <canvas> 再 new Canvas(el, { isDrawingMode: true })，
        freeDrawingBrush = new PencilBrush(canvas)；resize 时 setDimensions 保持满宽；
        onBeforeUnmount 调 canvas.dispose() 释放 fabric 生成的包裹节点与事件
  易踩坑：fabric 会把 canvas 包进自己创建的 .canvas-container，不要在 template 里放 canvas ref，
         否则 dispose 后 Vue 卸载会操作已被移除的节点；尺寸必须按容器宽度实时同步
-->
<script setup lang="ts">
import { Canvas, PencilBrush } from 'fabric';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

/** 可选笔迹颜色，深色 / 品牌蓝 / 印章红 */
const STROKE_COLORS: readonly string[] = ['#1c2434', '#2c49e0', '#c02626'];
/** 可选笔迹粗细（px） */
const STROKE_WIDTHS: readonly number[] = [2, 4, 7];

const wrapperRef = ref<HTMLDivElement | null>(null);
const strokeColor = ref(STROKE_COLORS[0] ?? '#1c2434');
const strokeWidth = ref(STROKE_WIDTHS[1] ?? 4);
const isEmpty = ref(true);

let canvas: Canvas | null = null;
let brush: PencilBrush | null = null;

function syncEmpty(): void {
  isEmpty.value = (canvas?.getObjects().length ?? 0) === 0;
}

/** 画布宽度跟随卡片，高度按比例限制在 200~340px，避免窄屏过高 */
function resizeCanvas(): void {
  const wrapper = wrapperRef.value;
  if (!canvas || !wrapper) return;
  const width = Math.max(Math.round(wrapper.clientWidth), 240);
  const height = Math.round(Math.min(Math.max(width * 0.42, 200), 340));
  // setDimensions 内部会同步重算画布偏移，指针事件坐标不会错位
  canvas.setDimensions({ width, height });
  canvas.requestRenderAll();
}

onMounted(() => {
  const wrapper = wrapperRef.value;
  if (!wrapper) return;
  const element = document.createElement('canvas');
  wrapper.appendChild(element);

  canvas = new Canvas(element, { isDrawingMode: true });
  brush = new PencilBrush(canvas);
  brush.color = strokeColor.value;
  brush.width = strokeWidth.value;
  canvas.freeDrawingBrush = brush;
  canvas.on('path:created', syncEmpty);

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  syncEmpty();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCanvas);
  // dispose 移除 fabric 生成的包裹节点并解绑事件（部分版本返回 Promise，这里无需等待）
  void canvas?.dispose();
  canvas = null;
  brush = null;
});

watch([strokeColor, strokeWidth], () => {
  if (!brush) return;
  brush.color = strokeColor.value;
  brush.width = strokeWidth.value;
});

function clearCanvas(): void {
  if (!canvas) return;
  canvas.clear();
  canvas.requestRenderAll();
  syncEmpty();
}

function exportPng(): void {
  if (!canvas || isEmpty.value) return;
  const dataUrl = canvas.toDataURL({ format: 'png', multiplier: 2 });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'fabric-signature.png';
  link.click();
}
</script>

<template>
  <section class="signature-view">
    <header class="signature-view__head">
      <div>
        <h2 class="signature-view__title">fabric 可视化签名</h2>
        <p class="signature-view__desc">
          fabric 开启 <code>isDrawingMode</code> 后由 <code>PencilBrush</code> 接管手写笔迹，
          支持鼠标与触摸；画布尺寸随容器宽度自适应，卸载时调用 <code>dispose()</code> 释放资源。
        </p>
      </div>
      <span class="signature-view__tag">library-fabric</span>
    </header>

    <article class="signature">
      <div class="signature__settings">
        <div class="field">
          <span class="field__label">笔迹颜色</span>
          <div class="swatches">
            <button
              v-for="color in STROKE_COLORS"
              :key="color"
              type="button"
              class="swatch"
              :class="{ 'swatch--active': color === strokeColor }"
              :style="{ backgroundColor: color }"
              :aria-label="`笔迹颜色 ${color}`"
              @click="strokeColor = color"
            ></button>
          </div>
        </div>
        <div class="field">
          <span class="field__label">笔迹粗细</span>
          <div class="segmented">
            <button
              v-for="width in STROKE_WIDTHS"
              :key="width"
              type="button"
              class="segmented__btn"
              :class="{ 'segmented__btn--active': width === strokeWidth }"
              @click="strokeWidth = width"
            >
              {{ width }}px
            </button>
          </div>
        </div>
        <span class="signature__hint">按住鼠标或手指即可书写</span>
      </div>

      <div ref="wrapperRef" class="signature__canvas"></div>

      <div class="signature__toolbar">
        <button type="button" class="btn" :disabled="isEmpty" @click="exportPng">导出 PNG</button>
        <button type="button" class="btn btn--ghost" :disabled="isEmpty" @click="clearCanvas">
          清除
        </button>
        <span class="signature__state">{{ isEmpty ? '画布为空' : '已记录笔迹' }}</span>
      </div>
    </article>
  </section>
</template>

<style scoped>
.signature-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.signature-view__head {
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

.signature-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.signature-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.signature-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.signature-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.signature {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.signature__settings {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  margin-bottom: 14px;
}

.field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.field__label {
  color: #6b7488;
  font-size: 12px;
}

.swatches {
  display: flex;
  gap: 6px;
}

.swatch {
  box-sizing: border-box;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}

.swatch:hover {
  transform: scale(1.08);
}

.swatch--active {
  border-color: #3b5bfd;
  box-shadow: 0 0 0 3px rgba(59, 91, 253, 0.16);
}

.segmented {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: #f2f4fa;
}

.segmented__btn {
  padding: 3px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: #6b7488;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.segmented__btn--active {
  background: #fff;
  color: #3b5bfd;
  box-shadow: 0 1px 2px rgba(22, 30, 46, 0.08);
}

.signature__hint {
  margin-left: auto;
  color: #9aa2b5;
  font-size: 12px;
}

.signature__canvas {
  box-sizing: border-box;
  width: 100%;
  min-height: 200px;
  padding: 0;
  border: 1px dashed #c9cfe0;
  border-radius: 12px;
  background: repeating-linear-gradient(90deg, #fff 0 23px, #f7f9ff 23px 24px);
  overflow: hidden;
}

.signature__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.signature__state {
  margin-left: auto;
  color: #9aa2b5;
  font-size: 12px;
}

.btn {
  padding: 8px 16px;
  border: 1px solid #e3e6ef;
  border-radius: 8px;
  background: #fff;
  color: #4a5570;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.btn:hover:not(:disabled) {
  border-color: #c9cfe0;
  color: #1c2434;
}

.btn--ghost {
  background: #f9fafd;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .signature-view__head,
  .signature {
    padding: 14px;
    border-radius: 14px;
  }

  .signature__hint {
    margin-left: 0;
  }

  .signature__toolbar .btn {
    flex: 1 1 auto;
  }
}
</style>
