<!--
  TodoView.vue：vue-todo「Vue 待办清单」
  依赖：vue（ref/computed/watch）、浏览器 localStorage（key ffm:vue-todo）
  关键：loadTodos 读取并做结构校验、watch(todos, deep) 落盘、addTodo / removeTodo / clearCompleted
  易踩坑：隐私模式或配额不足时 localStorage 会抛异常，读写都必须 try/catch
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface TodoItem {
  id: number;
  text: string;
  done: boolean;
}

/** localStorage 键名，与宿主约定一致，便于排查 */
const STORAGE_KEY = 'ffm:vue-todo';

function isTodoItem(value: unknown): value is TodoItem {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'number' &&
    typeof record.text === 'string' &&
    typeof record.done === 'boolean'
  );
}

/** 读取失败（隐私模式 / 数据损坏）时回退为空列表，保证页面可用 */
function loadTodos(): TodoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    const list: unknown[] = Array.isArray(parsed) ? parsed : [];
    return list.filter(isTodoItem);
  } catch {
    return [];
  }
}

const todos = ref<TodoItem[]>(loadTodos());
const draft = ref('');
const nextId = ref(todos.value.reduce((max, item) => Math.max(max, item.id), 0) + 1);

const remaining = computed(() => todos.value.filter((item) => !item.done).length);
const completed = computed(() => todos.value.length - remaining.value);
const canAdd = computed(() => draft.value.trim().length > 0);

// 深度监听列表变化并落盘；写入失败（配额不足等）时忽略，不影响界面交互
watch(
  todos,
  (items) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // 忽略持久化异常
    }
  },
  { deep: true },
);

function addTodo(): void {
  const text = draft.value.trim();
  if (!text) return;
  todos.value.push({ id: nextId.value, text, done: false });
  nextId.value += 1;
  draft.value = '';
}

function removeTodo(id: number): void {
  todos.value = todos.value.filter((item) => item.id !== id);
}

function clearCompleted(): void {
  todos.value = todos.value.filter((item) => !item.done);
}
</script>

<template>
  <section class="todo-view">
    <header class="todo-view__head">
      <div>
        <h2 class="todo-view__title">Vue 待办清单</h2>
        <p class="todo-view__desc">
          <code>v-model</code> 双向绑定输入与勾选状态，列表用 <code>v-for</code> 渲染，数据通过
          <code>localStorage</code> 持久化，刷新 iframe 后依然保留。
        </p>
      </div>
      <span class="todo-view__tag">vue-todo</span>
    </header>

    <article class="todo">
      <form class="todo__form" @submit.prevent="addTodo">
        <input
          v-model="draft"
          type="text"
          maxlength="60"
          placeholder="输入待办内容，回车或点击添加"
          aria-label="待办内容"
        />
        <button type="submit" class="todo__add" :disabled="!canAdd">添加</button>
      </form>

      <ul v-if="todos.length" class="todo__list">
        <li
          v-for="item in todos"
          :key="item.id"
          class="todo__item"
          :class="{ 'todo__item--done': item.done }"
        >
          <label class="todo__check">
            <input v-model="item.done" type="checkbox" />
            <span class="todo__text">{{ item.text }}</span>
          </label>
          <button type="button" class="todo__remove" @click="removeTodo(item.id)">删除</button>
        </li>
      </ul>
      <p v-else class="todo__empty">暂无待办，先添加一条试试。</p>

      <footer class="todo__footer">
        <span
          >剩余 <strong>{{ remaining }}</strong> 项</span
        >
        <span class="todo__dot">·</span>
        <span>已完成 {{ completed }} 项</span>
        <button
          type="button"
          class="todo__clear"
          :disabled="completed === 0"
          @click="clearCompleted"
        >
          清除已完成
        </button>
      </footer>
    </article>

    <article class="panel">
      <h3 class="panel__title">持久化说明</h3>
      <p class="panel__text">
        数据写入浏览器 <code>localStorage</code> 的 <code>ffm:vue-todo</code> 键，读写都包在
        <code>try/catch</code> 中：隐私模式或存储配额不足时自动降级为仅内存生效。
      </p>
      <p class="panel__meta">当前已保存 {{ todos.length }} 条记录</p>
    </article>
  </section>
</template>

<style scoped>
.todo-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.todo-view__head {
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

.todo-view__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.todo-view__desc {
  margin: 6px 0 0;
  color: #6b7488;
  font-size: 13px;
}

.todo-view__tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: #eef1f7;
  color: #4a5570;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.todo {
  padding: 16px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(22, 30, 46, 0.08);
}

.todo__form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.todo__form input {
  box-sizing: border-box;
  flex: 1 1 200px;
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

.todo__form input::placeholder {
  color: #9aa2b5;
}

.todo__form input:focus {
  border-color: #3b5bfd;
  box-shadow: 0 0 0 3px rgba(59, 91, 253, 0.14);
}

.todo__add {
  box-sizing: border-box;
  height: 38px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: #3b5bfd;
  color: #fff;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(59, 91, 253, 0.22);
  transition: background-color 0.15s ease;
}

.todo__add:hover:not(:disabled) {
  background: #2c49e0;
}

.todo__add:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

.todo__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.todo__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid #eef1f7;
  border-radius: 10px;
  background: #f9fafd;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.todo__item:hover {
  border-color: #dfe4f2;
  background: #f5f7fd;
}

.todo__item--done {
  background: #f5f6fa;
}

.todo__check {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  cursor: pointer;
}

.todo__check input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #3b5bfd;
  cursor: pointer;
  flex: none;
}

.todo__text {
  overflow: hidden;
  color: #1c2434;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo__item--done .todo__text {
  color: #9aa2b5;
  text-decoration: line-through;
}

.todo__remove {
  flex: none;
  padding: 4px 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #c02626;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.todo__remove:hover {
  background: #fdecec;
}

.todo__empty {
  margin: 14px 0 0;
  padding: 22px 12px;
  border: 1px dashed #e3e6ef;
  border-radius: 10px;
  color: #9aa2b5;
  font-size: 13px;
  text-align: center;
}

.todo__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #eef1f7;
  color: #6b7488;
  font-size: 13px;
}

.todo__footer strong {
  color: #3b5bfd;
  font-variant-numeric: tabular-nums;
}

.todo__dot {
  color: #c3c8d6;
}

.todo__clear {
  margin-left: auto;
  padding: 4px 10px;
  border: 1px solid #e3e6ef;
  border-radius: 6px;
  background: #fff;
  color: #6b7488;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease;
}

.todo__clear:hover:not(:disabled) {
  border-color: #c9cfe0;
  color: #1c2434;
}

.todo__clear:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.panel {
  padding: 16px 18px;
  border: 1px solid #e3e6ef;
  border-radius: 14px;
  background: #fff;
}

.panel__title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 700;
}

.panel__text {
  margin: 0;
  color: #4a5570;
  font-size: 13px;
}

.panel__text code,
.todo-view__desc code {
  padding: 1px 5px;
  border-radius: 6px;
  background: #eaeeff;
  color: #2c49e0;
  font-size: 12px;
}

.panel__meta {
  margin: 8px 0 0;
  color: #9aa2b5;
  font-size: 12px;
}

@media (max-width: 640px) {
  .todo-view__head,
  .todo {
    padding: 14px;
    border-radius: 14px;
  }

  .todo__add {
    flex: 1 1 100%;
  }

  .todo__clear {
    margin-left: 0;
  }
}
</style>
