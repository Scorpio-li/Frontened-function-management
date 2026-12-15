/**
 * canvasChart.ts：Canvas 2D 柱状图绘制（「数据转图片」实例的绘制层）
 * 依赖：浏览器原生 Canvas 2D，无第三方图表库
 * 关键：drawBarChart 按设备像素比放大画布 → 画标题/网格/渐变柱/标签；返回 false 表示不支持 2D 上下文
 * 易踩坑：canvas.width/height 是物理像素，CSS 尺寸要单独设置，否则图片会被拉伸模糊；
 *         ctx.roundRect 兼容性一般，这里用 arcTo 手工绘制顶部圆角
 */

export interface ChartItem {
  label: string;
  value: number;
}

export interface ChartDataset {
  id: string;
  name: string;
  description: string;
  unit: string;
  items: ChartItem[];
}

export interface ChartGeometry {
  /** CSS 逻辑宽度（px） */
  width: number;
  /** CSS 逻辑高度（px） */
  height: number;
  /** 设备像素比，用于生成高清位图 */
  pixelRatio: number;
}

const FONT_FAMILY = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';

/** 绘图区边距：顶部留给标题，底部留给分类标签 */
const PADDING = { top: 58, right: 20, bottom: 44, left: 52 } as const;

const GRID_SEGMENTS = 4;

function formatValue(value: number): string {
  return value.toLocaleString('zh-CN');
}

function roundedTopRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height);
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
}

/** 把一组数据绘制成柱状图；调用方负责设置容器尺寸与触发时机 */
export function drawBarChart(
  canvas: HTMLCanvasElement,
  dataset: ChartDataset,
  geometry: ChartGeometry,
): boolean {
  const { width, height, pixelRatio } = geometry;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  canvas.style.width = '100%';
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // 画布底色与标题
  ctx.fillStyle = '#f9fafd';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1c2434';
  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.fillText(`Canvas 柱状图 · ${dataset.name}`, PADDING.left, 30);
  ctx.fillStyle = '#9aa2b5';
  ctx.font = `12px ${FONT_FAMILY}`;
  ctx.fillText(`${dataset.description}（单位：${dataset.unit}）`, PADDING.left, 50);

  const plotWidth = width - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;
  const maxValue = dataset.items.reduce((max, item) => Math.max(max, item.value), 1);
  const baseline = PADDING.top + plotHeight;

  // 网格线与纵轴刻度
  for (let i = 0; i <= GRID_SEGMENTS; i += 1) {
    const y = PADDING.top + (plotHeight / GRID_SEGMENTS) * i;
    ctx.strokeStyle = '#eef1f7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PADDING.left, y);
    ctx.lineTo(width - PADDING.right, y);
    ctx.stroke();

    ctx.fillStyle = '#9aa2b5';
    ctx.font = `11px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const tick = Math.round((maxValue / GRID_SEGMENTS) * (GRID_SEGMENTS - i));
    ctx.fillText(formatValue(tick), PADDING.left - 8, y);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // 柱子、数值标签与分类标签
  const slot = plotWidth / Math.max(dataset.items.length, 1);
  const barWidth = Math.min(slot * 0.46, 56);
  dataset.items.forEach((item, index) => {
    const centerX = PADDING.left + slot * index + slot / 2;
    const barHeight = Math.max((item.value / maxValue) * plotHeight, 4);
    const top = baseline - barHeight;

    const gradient = ctx.createLinearGradient(0, top, 0, baseline);
    gradient.addColorStop(0, '#7d96ff');
    gradient.addColorStop(1, '#3b5bfd');
    ctx.fillStyle = gradient;
    roundedTopRect(ctx, centerX - barWidth / 2, top, barWidth, barHeight, 8);
    ctx.fill();

    ctx.fillStyle = '#1c2434';
    ctx.font = `600 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(formatValue(item.value), centerX, top - 9);

    ctx.fillStyle = '#4a5570';
    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.fillText(item.label, centerX, baseline + 22);
  });
  ctx.textAlign = 'left';

  return true;
}
