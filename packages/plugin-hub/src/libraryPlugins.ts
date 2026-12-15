/**
 * @file 职责：组件库插件注册表：登记外部仓库 feature-plugins-libraries 的 11 个模块元数据、源码位置与核心代码片段。
 * 依赖：./plugins（VUE_PLUGIN_BASE，用于拼接同源 iframe 地址）。
 * 关键导出：LIBRARY_PLUGINS / RUNNABLE_LIBRARY_PLUGINS / DOCS_LIBRARY_PLUGINS / getLibraryPlugin、
 *           LibraryPluginEntry 与 LibraryPluginKind 等类型。
 * 易踩坑：
 *   1. kind 为 runnable 的 view 必须与 apps/vue-plugins/src/router.ts 的 hash 路由完全一致，
 *      否则 iframe 落到兜底路由，看起来「打开的不是这个模块」；
 *   2. kind 为 docs 的条目没有 view / iframeSrc，详情页必须按 kind 分支渲染，不能直接读 iframeSrc；
 *   3. sourceVersion 只在外部目录有 package.json 时存在，缺失统一写 '—'，不要用宿主包版本兜底；
 *   4. snippets 摘自外部仓库真实源码，用途是说明实现要点，不要改成「看起来更完整」的伪代码。
 */
import { VUE_PLUGIN_BASE } from './plugins';

/** 组件库模块的可运行实例视图：对应 Vue 应用 hash 路由的 path 片段。 */
export type LibraryPluginView =
  | 'libraries/snapshot'
  | 'libraries/qrcode'
  | 'libraries/signature'
  | 'libraries/css-doodle'
  | 'libraries/three'
  | 'libraries/image';

/** 模块类型：runnable 有内置实例可 iframe 运行；docs 只在本地运行，平台内仅做说明。 */
export type LibraryPluginKind = 'runnable' | 'docs';

/** 一段核心代码片段：label 说明用途，code 为外部仓库的真实源码摘录。 */
export interface LibrarySnippet {
  readonly label: string;
  readonly code: string;
}

/** 单个组件库模块的元数据。 */
export interface LibraryPluginEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** 外部模块自身的版本号；外部目录没有 package.json 时为 '—'。 */
  readonly sourceVersion: string;
  readonly tags: readonly string[];
  /** 外部仓库中的源码绝对路径，仅作说明，不参与构建。 */
  readonly sourcePath: string;
  /** 在本机运行该模块的命令。 */
  readonly command: string;
  readonly snippets: readonly LibrarySnippet[];
  readonly kind: LibraryPluginKind;
  /** 仅 runnable：Vue 应用的 hash 路由视图。 */
  readonly view?: LibraryPluginView;
  /** 仅 runnable：同源 iframe 地址。 */
  readonly iframeSrc?: string;
}

/** 外部仓库根目录，sourcePath 统一以此拼接。 */
const SOURCE_ROOT = '/Users/lizhiliang/Desktop/Gitee/feature-plugins-libraries';

function toIframeSrc(view: LibraryPluginView): string {
  return `${VUE_PLUGIN_BASE}#/${view}`;
}

/**
 * 已登记的组件库模块，顺序即列表页展示顺序：先 6 个可运行实例，再 5 个本地运行说明。
 */
export const LIBRARY_PLUGINS: readonly LibraryPluginEntry[] = [
  {
    id: 'library-html2canvas',
    name: 'html2canvas 前端截图',
    description:
      '把指定 DOM 节点按像素重绘到 canvas，再通过 canvas.toBlob 导出 PNG，全程在浏览器内完成，不经过服务端。',
    sourceVersion: '0.1.0',
    tags: ['前端快照', 'Canvas'],
    sourcePath: `${SOURCE_ROOT}/html2canvas`,
    command: 'yarn serve',
    kind: 'runnable',
    view: 'libraries/snapshot',
    iframeSrc: toIframeSrc('libraries/snapshot'),
    snippets: [
      {
        label: '截图并下载（src/components/HelloWorld.vue）',
        code: `const dom = document.getElementById('html-to-canvas')
html2canvas(dom, { useCORS: true }).then((canvas) => {
  canvas.toBlob((blob) => {
    if (blob) saveAs(blob, 'html2canvas.png')
  })
})`,
      },
      {
        label: '依赖与触发入口',
        code: `import html2canvas from 'html2canvas'
import { saveAs } from 'file-saver'

<button @click="html2canvas">html2canvas(前端快照)</button>`,
      },
    ],
  },
  {
    id: 'library-qrcode',
    name: 'qrcode 二维码生成',
    description:
      '基于 jquery.qrcode 在页面内生成二维码；源码先把中文按 Unicode 手动转成 UTF-8 字节，再交给 qrcode 绘制，避免中文乱码。',
    sourceVersion: '—',
    tags: ['二维码', '中文编码'],
    sourcePath: `${SOURCE_ROOT}/qrcode`,
    command: '浏览器直接打开 qrcode/index.html',
    kind: 'runnable',
    view: 'libraries/qrcode',
    iframeSrc: toIframeSrc('libraries/qrcode'),
    snippets: [
      {
        label: '中文转 UTF-8（handler-chinese.js）',
        code: `c = str.charCodeAt(i)
out += String.fromCharCode(0xE0 | ((c >> 12) & 0x0F))
out += String.fromCharCode(0x80 | ((c >> 6) & 0x3F))
out += String.fromCharCode(0x80 | ((c >> 0) & 0x3F))`,
      },
      {
        label: '生成二维码（index.html）',
        code: `var text = $('#demodiv>input').val()
var newText = utf16to8(text) // 先转 UTF-8，中文才不会乱码
$('#code').qrcode({ width: 150, height: 200, text: newText })`,
      },
    ],
  },
  {
    id: 'library-fabric',
    name: 'fabric.js 可视化签章',
    description:
      '在 PDF 页面上叠一层 fabric 画布实现矩形遮罩：鼠标拖拽记录坐标、按马赛克方块取色填充，并可切换颜色遮罩后打印。',
    sourceVersion: '0.1.0',
    tags: ['Canvas', '签名'],
    sourcePath: `${SOURCE_ROOT}/fabric/fabric-test`,
    command: 'yarn serve',
    kind: 'runnable',
    view: 'libraries/signature',
    iframeSrc: toIframeSrc('libraries/signature'),
    snippets: [
      {
        label: '初始化画布与鼠标事件（components/PdfDetail.vue）',
        code: `this.canvas = new fabric.Canvas('canvas')
this.canvas.on('mouse:down', (e) => this.mousedown(e))
this.canvas.on('mouse:up', (e) => this.mouseup(e))
this.canvas.on('mouse:move', (e) => this.mousemove(e))`,
      },
      {
        label: '隐藏控制点，只保留画笔行为',
        code: `fabric.Object.prototype.setControlsVisibility({
  tl: false, tr: false, mtr: false,
  bl: false, br: false, ml: false, mr: false, mt: false, mb: false,
})`,
      },
    ],
  },
  {
    id: 'library-css-doodle',
    name: 'CSS-Doodle 动画',
    description:
      '用 css-doodle 自定义元素在单个标签内生成网格图案：@grid 划分格子、@pick 随机裁剪三角、@index 参与颜色与旋转计算，点击可重新生成。',
    sourceVersion: '0.1.0',
    tags: ['CSS 动画', 'Web Component'],
    sourcePath: `${SOURCE_ROOT}/animation/css-doodle`,
    command: 'yarn serve',
    kind: 'runnable',
    view: 'libraries/css-doodle',
    iframeSrc: toIframeSrc('libraries/css-doodle'),
    snippets: [
      {
        label: '网格图案（src/views/Cssdoodle.vue）',
        code: `<css-doodle>
  :doodle { @grid: 18 / 100vmax; background: #0a0c27; }
  --hue: calc(180 + 1.5 * @row * @col);
  background: hsl(var(--hue), 50%, 70%);
  clip-path: polygon(@pick('0 0, 100% 0, 100% 100%', '0 0, 100% 100%, 0 100%'));
</css-doodle>`,
      },
      {
        label: '点击重新绘制',
        code: `methods: {
  update(e) {
    e.target.update && e.target.update()
  },
}`,
      },
    ],
  },
  {
    id: 'library-three',
    name: 'Three.js 立方纹理',
    description:
      'Three.js 的 CubeTexture（立方纹理）常用来做天空盒背景；外部仓库只保留了说明文档，可交互实例在 Vue 插件中用 three 重建。',
    sourceVersion: '—',
    tags: ['WebGL', '3D'],
    sourcePath: `${SOURCE_ROOT}/three`,
    command: '按 README 引入 three.js 后本地运行',
    kind: 'runnable',
    view: 'libraries/three',
    iframeSrc: toIframeSrc('libraries/three'),
    snippets: [
      {
        label: '外部目录现状（three/README.md 全文）',
        code: `# CubeTexture （立方纹理）经常用作天空背景`,
      },
    ],
  },
  {
    id: 'library-data-to-image',
    name: 'dataToImage 数据转图片',
    description:
      '把数据直接画到 Canvas 再导出图片的通用思路；外部目录只保留模块骨架（package.json），可交互实例在 Vue 插件中用 Canvas 2D 重建。',
    sourceVersion: '1.0.0',
    tags: ['Canvas', '导出图片'],
    sourcePath: `${SOURCE_ROOT}/dataToImage`,
    command: '—',
    kind: 'runnable',
    view: 'libraries/image',
    iframeSrc: toIframeSrc('libraries/image'),
    snippets: [
      {
        label: '外部目录现状（dataToImage/package.json）',
        code: `{
  "name": "dataToImage",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": { "test": "echo \\"Error: no test specified\\" && exit 1" }
}`,
      },
    ],
  },
  {
    id: 'library-webpack-plugin',
    name: 'Webpack 常用功能',
    description:
      'Webpack 配置合集：url-loader 把小图内联、file-loader 处理字体、css-loader 开启 modules，并演示用自定义插件在编译结束时删除 console.log。',
    sourceVersion: '1.0.0',
    tags: ['构建', 'Webpack'],
    sourcePath: `${SOURCE_ROOT}/webpackPlugin`,
    command: 'yarn build',
    kind: 'docs',
    snippets: [
      {
        label: '入口、输出与插件（webpack.config.js）',
        code: `module.exports = {
  entry: { main: './src/index.js' },
  output: { filename: 'main.js', path: path.resolve(__dirname, 'dist') },
  plugins: [new HtmlWebpackPlugin({ template: 'src/index.html' })],
}`,
      },
      {
        label: '小图内联（url-loader）',
        code: `{ test: /\\.(jpg|png|gif)$/, use: { loader: 'url-loader',
  options: { name: '[name]_[hash].[ext]', outputPath: 'images/', limit: 10240 } } }`,
      },
      {
        label: '自定义插件删除 console（fun/remove-console）',
        code: `apply(compiler) {
  compiler.hooks.done.tap('RemoveLogs', (stats) => this.removeAllLogs(stats))
}
const rgx = /console.log\\(['|"](.*?)['|"]\\)/
const newData = data.replace(rgx, '')`,
      },
    ],
  },
  {
    id: 'library-jest',
    name: 'Jest 单元测试',
    description:
      '最小可跑的 Jest 示例：hello.js 导出一个返回固定字符串的函数，test/hello.test.js 用 expect().toBe() 断言，不依赖任何配置。',
    sourceVersion: '1.0.0',
    tags: ['测试', 'Jest'],
    sourcePath: `${SOURCE_ROOT}/jestDemo`,
    command: 'npx jest --no-cache --verbose',
    kind: 'docs',
    snippets: [
      {
        label: '被测函数（hello.js）',
        code: `module.exports = function () {
  return 'hello world'
}`,
      },
      {
        label: '测试用例（test/hello.test.js）',
        code: `const hello = require('../hello')

it('第一个单元测试', () => {
  expect(hello()).toBe('hello world')
})`,
      },
    ],
  },
  {
    id: 'library-mock',
    name: 'Mock 与代理工具',
    description:
      '基于 Koa 的本地 mock 服务：Mock.js 生成随机数据，支持延时与 http 异常状态码模拟，未命中 mock 的请求按正则转发到真实后端。',
    sourceVersion: '1.0.0',
    tags: ['Mock', 'Koa'],
    sourcePath: `${SOURCE_ROOT}/mockDemo`,
    command: 'npm run dev',
    kind: 'docs',
    snippets: [
      {
        label: '服务启动（src/app.js）',
        code: `const app = new Koa2()
app.use(KoaBody({ multipart: true, jsonLimit: '10mb' }))
Object.keys(Routes).forEach((key) => {
  app.use(Routes[key].routes()).use(Routes[key].allowedMethods())
})
app.listen(3000)`,
      },
      {
        label: 'Mock.js 造数据（src/routes/start.js）',
        code: `let Mock = require('mockjs')
let Random = Mock.Random

.get('/mock', (ctx) => {
  ctx.body = { name: Random.cword(5, 7), city: list1 }
})`,
      },
      {
        label: '未命中接口转发后端',
        code: `router.get('/proxy', proxy('https://github.com/wjkang/lowcode-mock'), (ctx) => {
  ctx.body = 'https://github.com/wjkang/lowcode-mock'
})`,
      },
    ],
  },
  {
    id: 'library-plop',
    name: 'Plop 模板生成器',
    description:
      '用 plopfile 声明生成器：prompts 定义命令行问答，actions 用 handlebars 模板把文件写进目标目录，适合批量创建同构组件目录。',
    sourceVersion: '1.0.0',
    tags: ['脚手架', '模板'],
    sourcePath: `${SOURCE_ROOT}/plop`,
    command: 'npx plop',
    kind: 'docs',
    snippets: [
      {
        label: '生成器定义（plopfile.js）',
        code: `module.exports = (plop) => {
  plop.setGenerator('component', {
    description: '生成器的描述',
    prompts: [{ type: 'input', name: 'name', message: 'component name' }],
    actions: [{
      type: 'add',
      path: 'src/components/{{name}}/{{name}}.js',
      templateFile: 'plop-templates/component.hbs',
    }],
  })
}`,
      },
    ],
  },
  {
    id: 'library-node-cli',
    name: 'Node 脚手架原理',
    description:
      '脚手架的最小骨架：commander 解析命令与版本，inquirer 收集项目名与版本号，ora 展示模板下载进度，最终在 lib/create.js 里落盘。',
    sourceVersion: '1.0.0',
    tags: ['CLI', 'Node'],
    sourcePath: `${SOURCE_ROOT}/nodeCli`,
    command: 'node bin/test.js',
    kind: 'docs',
    snippets: [
      {
        label: '命令入口（bin/test.js，package.json bin: scale-mine）',
        code: `#!/usr/bin/env node
const program = require('commander')

program
  .version(\`Version is \${require('../package.json').version}\`)
  .command('create')
  .action(() => { require('../lib/create') })
  .parse(process.argv)`,
      },
      {
        label: '交互式问答（lib/create.js）',
        code: `const spinner = ora('正在下载模板')
inquirer.prompt([
  { name: 'projectName', message: 'project name', default: 'project' },
  { name: 'projectVersion', message: '项目版本号', default: '1.0.0' },
]).then((res) => console.log(res))`,
      },
    ],
  },
];

/** 有内置 iframe 实例、可直接体验的模块。 */
export const RUNNABLE_LIBRARY_PLUGINS: readonly LibraryPluginEntry[] = LIBRARY_PLUGINS.filter(
  (plugin) => plugin.kind === 'runnable',
);

/** 只能在本地运行、平台内仅提供说明的模块。 */
export const DOCS_LIBRARY_PLUGINS: readonly LibraryPluginEntry[] = LIBRARY_PLUGINS.filter(
  (plugin) => plugin.kind === 'docs',
);

/** 按 id 查找组件库模块；未登记时返回 undefined。 */
export function getLibraryPlugin(id: string): LibraryPluginEntry | undefined {
  return LIBRARY_PLUGINS.find((plugin) => plugin.id === id);
}
