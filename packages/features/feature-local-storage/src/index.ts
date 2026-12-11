import { defineFeature } from '@repo/core';

import { LocalStoragePage } from './LocalStoragePage';

export const localStorageFeature = defineFeature({
  id: 'local-storage',
  name: '本地存储',
  description: '基于 localforage 的本地键值存储，支持 TTL 过期封装与可视化的键值管理。',
  version: '0.1.0',
  implementationSteps: [
    {
      text: '在功能包中安装 localforage 依赖。',
      code: 'pnpm add localforage',
    },
    {
      text: '创建独立实例，避免与业务其他存储混用。',
      code: `import localforage from 'localforage';

export const storage = localforage.createInstance({
  name: 'ffm-demo',
  storeName: 'local-storage',
});`,
    },
    {
      text: '使用 setItem / getItem / removeItem / clear 完成基础读写。',
      code: `await storage.setItem('user:token', { value: 'abc', expire: null });
const entry = await storage.getItem<{ value: string }>('user:token');
await storage.removeItem('user:token');
await storage.clear();`,
    },
    {
      text: '用 { value, expire } 包装实现 TTL，读取时校验过期并删除。',
      code: `// 写入
await storage.setItem(key, { value, expire: Date.now() + ttlSeconds * 1000 });

// 读取
const entry = await storage.getItem<{ value: string; expire: number | null }>(key);
if (entry && entry.expire !== null && entry.expire <= Date.now()) {
  await storage.removeItem(key);
  return null;
}
return entry?.value ?? null;`,
    },
    {
      text: '在宿主注册功能。',
      code: `// apps/web/src/features.ts
import { localStorageFeature } from '@repo/feature-local-storage';
export const featureRegistry = new FeatureRegistry([..., localStorageFeature]);`,
    },
    {
      text: '添加工作区依赖并安装。',
      code: `// apps/web/package.json
"@repo/feature-local-storage": "workspace:*"

pnpm install`,
    },
    {
      text: '运行全量检查验证接入结果。',
      code: 'pnpm check',
    },
  ],
  routes: [{ path: '', label: '本地存储', element: LocalStoragePage }],
});
