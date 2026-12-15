<!--
  ThreeView.vue：library-three「Three.js 3D 场景」
  依赖：three（WebGLRenderer / Scene / PerspectiveCamera / BoxGeometry / MeshStandardMaterial）
  关键：onMounted 建场景与立方体、RAF 驱动旋转、ResizeObserver 同步相机与渲染器尺寸；
        onBeforeUnmount 取消 RAF + 断开观察者 + dispose 几何/材质/渲染器并移除 canvas
  易踩坑：容器初始宽度可能为 0，resize 时必须兜底为 1，否则 camera.aspect 会变成 NaN；
         渲染器 setSize 第三参数传 false，避免 three 覆盖 canvas 的 CSS 宽高（由容器控制）
-->
<script setup lang="ts">
import {
  AmbientLight,
  BoxGeometry,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { onBeforeUnmount, onMounted, ref } from 'vue';

const stageRef = ref<HTMLDivElement | null>(null);
const errorMessage = ref('');

let renderer: WebGLRenderer | null = null;
let scene: Scene | null = null;
let camera: PerspectiveCamera | null = null;
let cube: Mesh<BoxGeometry, MeshStandardMaterial> | null = null;
let geometry: BoxGeometry | null = null;
let material: MeshStandardMaterial | null = null;
let observer: ResizeObserver | null = null;
let frameId = 0;

function resize(): void {
  const stage = stageRef.value;
  if (!stage || !renderer || !camera) return;
  const width = Math.max(stage.clientWidth, 1);
  const height = Math.max(stage.clientHeight, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate(): void {
  frameId = window.requestAnimationFrame(animate);
  if (!renderer || !scene || !camera || !cube) return;
  // 两个轴速度不同，旋转时有轻微翻滚感，不会显得呆板
  cube.rotation.x += 0.004;
  cube.rotation.y += 0.007;
  renderer.render(scene, camera);
}

onMounted(() => {
  const stage = stageRef.value;
  if (!stage) return;

  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'WebGL 初始化失败，请检查浏览器是否禁用硬件加速';
    return;
  }

  scene = new Scene();
  camera = new PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(2.6, 2.1, 3.4);
  camera.lookAt(0, 0, 0);

  geometry = new BoxGeometry(1.4, 1.4, 1.4);
  material = new MeshStandardMaterial({ color: '#3b5bfd', roughness: 0.35, metalness: 0.25 });
  cube = new Mesh(geometry, material);
  scene.add(cube);

  scene.add(new AmbientLight('#ffffff', 1.1));
  const keyLight = new DirectionalLight('#ffffff', 2.2);
  keyLight.position.set(3, 4, 3);
  const rimLight = new DirectionalLight('#7d96ff', 1.4);
  rimLight.position.set(-3, -2, -2);
  scene.add(keyLight, rimLight);

  stage.appendChild(renderer.domElement);
  resize();

  observer = new ResizeObserver(resize);
  observer.observe(stage);
  animate();
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(frameId);
  observer?.disconnect();
  observer = null;
  geometry?.dispose();
  material?.dispose();
  renderer?.dispose();
  renderer?.domElement.remove();
  renderer = null;
  scene = null;
  camera = null;
  cube = null;
  geometry = null;
  material = null;
});
</script>

<template>
  <section class="three-view">
    <header class="three-view__head">
      <div>
        <h2 class="three-view__title">Three.js 3D 场景</h2>
        <p class="three-view__desc">
          Three.js 负责场景、相机、灯光与渲染循环，立方体用 <code>MeshStandardMaterial</code>
          配两盏方向光；画布随容器尺寸自适应，组件卸载时释放全部 GPU 资源。
        </p>
      </div>
      <span class="three-view__tag">library-three</span>
    </header>

    <article class="three">
      <div class="three__stage">
        <div ref="stageRef" class="three__canvas"></div>
        <p v-if="errorMessage" class="three__error">{{ errorMessage }}</p>
      </div>

      <ul class="three__tips">
        <li>几何体：<strong>BoxGeometry</strong>（1.4 × 1.4 × 1.4）</li>
        <li>材质：<strong>MeshStandardMaterial</strong>，配合环境光与主光/轮廓光</li>
        <li>循环：<strong>requestAnimationFrame</strong> 驱动，卸载时取消并 dispose</li>
      </ul>
    </article>
  </section>
</template>

<style scoped>
.three-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.three-view__head {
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

.three-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.three-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.three-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.three-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.three {
  padding: 16px 18px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.three__stage {
  position: relative;
  height: 360px;
  border: 1px solid #eef1f7;
  border-radius: 14px;
  background: radial-gradient(circle at 50% 30%, #1e2740 0%, #0f1424 70%);
  overflow: hidden;
}

/* 渲染器 canvas 由 three 插入：尺寸由 setSize 按容器实际像素设置，这里只去掉行内间隙 */
.three__canvas {
  width: 100%;
  height: 100%;
}

.three__canvas :deep(canvas) {
  display: block;
}

.three__error {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 20px;
  color: #ffd6d6;
  font-size: 13px;
  text-align: center;
}

.three__tips {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 14px 0 0;
  padding-left: 18px;
  color: #6b7488;
  font-size: 13px;
}

.three__tips strong {
  color: #1c2434;
}

@media (max-width: 640px) {
  .three-view__head,
  .three {
    padding: 14px;
    border-radius: 14px;
  }

  .three__stage {
    height: 260px;
  }
}
</style>
