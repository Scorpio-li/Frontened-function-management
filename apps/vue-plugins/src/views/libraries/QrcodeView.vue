<!--
  QrcodeView.vue：library-qrcode「二维码生成」
  依赖：qrcode（QRCode.toCanvas 直接绘制到 canvas）
  关键：generate() 做空值校验后调用 toCanvas；download() 复用同一 canvas 的 toDataURL 导出 PNG
  易踩坑：中文需要 UTF-8 编码，qrcode 默认按字节写入即可正常扫码；
         清空时必须手动 clearRect，否则 canvas 会残留上一张二维码
-->
<script setup lang="ts">
import QRCode from 'qrcode';
import { onMounted, ref } from 'vue';

/** 默认给一段中文文本，进入页面即可看到可直接扫码的二维码 */
const text = ref('前端功能管理平台 FFM');
const canvasRef = ref<HTMLCanvasElement | null>(null);
const errorMessage = ref('');
const generating = ref(false);
/** 已成功编码的文本，用于展示「当前内容」并控制下载按钮 */
const generatedText = ref('');

const hasCode = ref(false);

async function generate(): Promise<void> {
  const value = text.value.trim();
  const canvas = canvasRef.value;
  if (!canvas) return;
  if (!value) {
    errorMessage.value = '请先输入需要生成二维码的文本';
    return;
  }
  errorMessage.value = '';
  generating.value = true;
  try {
    await QRCode.toCanvas(canvas, value, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1c2434', light: '#ffffff' },
    });
    generatedText.value = value;
    hasCode.value = true;
  } catch (error) {
    hasCode.value = false;
    generatedText.value = '';
    errorMessage.value = error instanceof Error ? error.message : '二维码生成失败，请重试';
  } finally {
    generating.value = false;
  }
}

function clearAll(): void {
  text.value = '';
  generatedText.value = '';
  hasCode.value = false;
  errorMessage.value = '';
  const canvas = canvasRef.value;
  const context = canvas?.getContext('2d');
  if (canvas && context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }
}

function download(): void {
  const canvas = canvasRef.value;
  if (!canvas || !hasCode.value) return;
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'qrcode-demo.png';
  link.click();
}

// 首屏直接生成一个默认二维码，避免进入页面看到空白
onMounted(() => {
  void generate();
});
</script>

<template>
  <section class="qrcode-view">
    <header class="qrcode-view__head">
      <div>
        <h2 class="qrcode-view__title">二维码生成</h2>
        <p class="qrcode-view__desc">
          qrcode 的 <code>toCanvas</code> 把文本编码为二维码并直接绘制到 canvas，支持中文与
          URL，生成结果可以再次下载为 PNG。
        </p>
      </div>
      <span class="qrcode-view__tag">library-qrcode</span>
    </header>

    <article class="qrcode">
      <form class="qrcode__form" @submit.prevent="generate">
        <input
          v-model="text"
          type="text"
          maxlength="300"
          placeholder="输入要编码的文本，支持中文"
          aria-label="二维码文本"
        />
        <button type="submit" class="btn btn--primary" :disabled="generating">
          {{ generating ? '生成中…' : '生成二维码' }}
        </button>
        <button type="button" class="btn btn--ghost" @click="clearAll">清空</button>
      </form>

      <p v-if="errorMessage" class="alert">{{ errorMessage }}</p>

      <div class="qrcode__body">
        <div class="qrcode__stage">
          <canvas ref="canvasRef" class="qrcode__canvas"></canvas>
        </div>
        <dl class="qrcode__meta">
          <div>
            <dt>当前内容</dt>
            <dd>{{ generatedText || '尚未生成' }}</dd>
          </div>
          <div>
            <dt>输出尺寸</dt>
            <dd>240 × 240 px</dd>
          </div>
          <div>
            <dt>纠错级别</dt>
            <dd>M（约 15% 破损仍可识别）</dd>
          </div>
        </dl>
      </div>

      <div class="qrcode__toolbar">
        <button type="button" class="btn" :disabled="!hasCode" @click="download">下载 PNG</button>
        <button type="button" class="btn btn--ghost" :disabled="generating" @click="generate">
          重新生成
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.qrcode-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.qrcode-view__head {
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

.qrcode-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.qrcode-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.qrcode-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.qrcode-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.qrcode {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.qrcode__form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.qrcode__form input {
  box-sizing: border-box;
  flex: 1 1 220px;
  min-width: 0;
  height: 38px;
  padding: 0 12px;
  border: 1px solid #e3e6ef;
  border-radius: 8px;
  background: #fff;
  color: #1c2434;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.qrcode__form input::placeholder {
  color: #9aa2b5;
}

.qrcode__form input:focus {
  border-color: #3b5bfd;
  box-shadow: 0 0 0 3px rgba(59, 91, 253, 0.14);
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

.qrcode__body {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 16px;
}

.qrcode__stage {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  border: 1px solid #eef1f7;
  border-radius: 14px;
  background: #f9fafd;
}

.qrcode__canvas {
  display: block;
  width: 240px;
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  background: #fff;
}

.qrcode__meta {
  display: flex;
  flex: 1 1 240px;
  flex-direction: column;
  gap: 10px;
  margin: 0;
}

.qrcode__meta dt {
  color: #9aa2b5;
  font-size: 12px;
}

.qrcode__meta dd {
  margin: 2px 0 0;
  color: #1c2434;
  font-size: 13px;
  word-break: break-all;
}

.qrcode__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #eef1f7;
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

@media (max-width: 640px) {
  .qrcode-view__head,
  .qrcode {
    padding: 14px;
    border-radius: 14px;
  }

  .qrcode__form button {
    flex: 1 1 auto;
  }
}
</style>
