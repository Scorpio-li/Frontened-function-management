import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// 资源统一挂在 /vue-plugins/vue-demo/ 下，宿主同源托管后 iframe 直接以该路径加载。
export default defineConfig({
  base: '/vue-plugins/vue-demo/',
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // css-doodle 由运行时 import 'css-doodle' 注册为自定义元素，编译期不要当成 Vue 组件解析
          isCustomElement: (tag) => tag === 'css-doodle',
        },
      },
    }),
  ],
  server: {
    port: 5174,
    strictPort: true,
  },
  build: {
    // 产物直接落到宿主 public 目录，由宿主静态托管，不参与 React 打包。
    outDir: '../web/public/vue-plugins/vue-demo',
    emptyOutDir: true,
  },
});
