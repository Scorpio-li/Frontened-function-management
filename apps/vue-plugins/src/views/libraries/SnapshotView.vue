<!--
  SnapshotView.vue：library-html2canvas「html2canvas 前端截图」
  依赖：html2canvas（唯一第三方库）
  关键：capture() 用 html2canvas(cardRef) 把 DOM 重绘到 canvas → toDataURL 出预览；download() 用 <a download> 落盘
  易踩坑：html2canvas 只认它实现过的 CSS，演示卡片不要用 oklch/color-mix 等新语法；
         截图目标必须真实渲染在文档中（不能用 display:none 隐藏），否则会截出空白图
-->
<script setup lang="ts">
import html2canvas from 'html2canvas';
import { ref } from 'vue';

type CaptureStatus = 'idle' | 'working' | 'error';

const cardRef = ref<HTMLDivElement | null>(null);
const previewUrl = ref('');
const previewSize = ref('');
const status = ref<CaptureStatus>('idle');
const errorMessage = ref('');

/** 生成截图：按设备像素比（上限 2 倍）重绘，保证预览清晰又不至于内存爆掉 */
async function capture(): Promise<void> {
  const card = cardRef.value;
  if (!card) return;
  status.value = 'working';
  errorMessage.value = '';
  try {
    const canvas = await html2canvas(card, {
      backgroundColor: '#ffffff',
      scale: Math.min(window.devicePixelRatio || 1, 2),
      useCORS: true,
    });
    previewUrl.value = canvas.toDataURL('image/png');
    previewSize.value = `${canvas.width} × ${canvas.height} px`;
    status.value = 'idle';
  } catch (error) {
    status.value = 'error';
    errorMessage.value = error instanceof Error ? error.message : '未知错误';
  }
}

function download(): void {
  if (!previewUrl.value) return;
  const link = document.createElement('a');
  link.href = previewUrl.value;
  link.download = 'html2canvas-demo.png';
  link.click();
}

function reset(): void {
  previewUrl.value = '';
  previewSize.value = '';
  errorMessage.value = '';
  status.value = 'idle';
}
</script>

<template>
  <section class="snapshot-view">
    <header class="snapshot-view__head">
      <div>
        <h2 class="snapshot-view__title">html2canvas 前端截图</h2>
        <p class="snapshot-view__desc">
          html2canvas 读取下面这张普通 DOM 卡片的样式与布局，逐像素重绘到 canvas，再导出为 PNG，
          全程在浏览器内完成，不需要后端或系统截图权限。
        </p>
      </div>
      <span class="snapshot-view__tag">library-html2canvas</span>
    </header>

    <article class="snapshot">
      <div class="snapshot__stage">
        <div ref="cardRef" class="shot">
          <p class="shot__eyebrow">FFM · 组件库实例</p>
          <h3 class="shot__title">把 DOM 变成一张图</h3>
          <p class="shot__text">
            这段文字、渐变背景、圆角阴影都会被 html2canvas
            读取并绘制成位图，适合做分享卡片、报表快照与工单存证。
          </p>
          <div class="shot__chips">
            <span>渐变背景</span>
            <span>圆角阴影</span>
            <span>中文排版</span>
          </div>
          <div class="shot__actions">
            <span class="shot__btn shot__btn--primary">主按钮</span>
            <span class="shot__btn">次按钮</span>
          </div>
        </div>
      </div>

      <div class="snapshot__toolbar">
        <button
          type="button"
          class="btn btn--primary"
          :disabled="status === 'working'"
          @click="capture"
        >
          {{ status === 'working' ? '生成中…' : '生成截图' }}
        </button>
        <button type="button" class="btn" :disabled="!previewUrl" @click="download">
          下载 PNG
        </button>
        <button type="button" class="btn btn--ghost" :disabled="!previewUrl" @click="reset">
          清除预览
        </button>
      </div>

      <p v-if="status === 'error'" class="alert">截图失败：{{ errorMessage }}</p>

      <div class="preview">
        <div class="preview__head">
          <span class="preview__title">截图预览</span>
          <span v-if="previewSize" class="preview__meta">{{ previewSize }}</span>
        </div>
        <img
          v-if="previewUrl"
          :src="previewUrl"
          class="preview__img"
          alt="html2canvas 生成的卡片截图预览"
        />
        <p v-else class="preview__empty">点击「生成截图」查看预览结果</p>
      </div>
    </article>
  </section>
</template>

<style scoped>
.snapshot-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.snapshot-view__head {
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

.snapshot-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.snapshot-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.snapshot-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.snapshot {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.snapshot__stage {
  padding: 18px;
  border-radius: 14px;
  background: #f2f4fa;
}

.shot {
  box-sizing: border-box;
  padding: 22px 24px 24px;
  border: 1px solid #dfe4f2;
  border-radius: 16px;
  background: linear-gradient(135deg, #eef1ff 0%, #ffffff 48%, #e8f2ff 100%);
  box-shadow: 0 14px 34px rgba(59, 91, 253, 0.14);
}

.shot__eyebrow {
  margin: 0;
  color: #3b5bfd;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
}

.shot__title {
  margin: 8px 0 0;
  color: #1c2434;
  font-size: 21px;
  font-weight: 700;
}

.shot__text {
  margin: 8px 0 0;
  color: #4a5570;
  font-size: 13px;
  line-height: 1.7;
}

.shot__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.shot__chips span {
  padding: 3px 10px;
  border: 1px solid #dfe4f2;
  border-radius: 999px;
  background: #fff;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
}

.shot__actions {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.shot__btn {
  padding: 8px 18px;
  border: 1px solid #dfe4f2;
  border-radius: 9px;
  background: #fff;
  color: #4a5570;
  font-size: 13px;
  font-weight: 600;
}

.shot__btn--primary {
  border-color: transparent;
  background: #3b5bfd;
  color: #fff;
  box-shadow: 0 8px 18px rgba(59, 91, 253, 0.28);
}

.snapshot__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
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

.btn--primary {
  border-color: transparent;
  background: #3b5bfd;
  color: #fff;
  box-shadow: 0 6px 16px rgba(59, 91, 253, 0.22);
}

.btn--primary:hover:not(:disabled) {
  border-color: transparent;
  background: #2c49e0;
  color: #fff;
}

.btn--ghost {
  background: #f9fafd;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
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

.preview {
  margin-top: 16px;
  padding: 14px;
  border: 1px dashed #e3e6ef;
  border-radius: 12px;
  background: #f9fafd;
}

.preview__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  margin-bottom: 10px;
}

.preview__title {
  color: #1c2434;
  font-size: 13px;
  font-weight: 700;
}

.preview__meta {
  color: #9aa2b5;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.preview__img {
  display: block;
  max-width: 100%;
  border: 1px solid #e3e6ef;
  border-radius: 10px;
  background: #fff;
}

.preview__empty {
  margin: 0;
  padding: 22px 12px;
  color: #9aa2b5;
  font-size: 13px;
  text-align: center;
}

@media (max-width: 640px) {
  .snapshot-view__head,
  .snapshot {
    padding: 14px;
    border-radius: 14px;
  }

  .shot {
    padding: 16px;
  }

  .snapshot__toolbar .btn {
    flex: 1 1 auto;
  }
}
</style>
