import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';

// 独立 Vue 应用：只挂载在 iframe 内，不与宿主 React 应用共享任何运行时。
createApp(App).use(router).mount('#app');
