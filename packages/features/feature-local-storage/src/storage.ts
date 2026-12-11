/**
 * 职责：创建 localforage 实例，并提供带 TTL 的读写封装与展示格式化。
 * 依赖：localforage。
 * 关键函数：setEntry / readEntry / listEntries / removeEntry / clearEntries / parseTtlInput。
 * 易踩坑：localforage 本身不支持过期，必须把 value 包装成 { value, expire } 并在读取时校验。
 */
import localforage from 'localforage';

/** 实例名：对应浏览器 IndexedDB 中的 ffm-demo 库。 */
export const STORAGE_NAME = 'ffm-demo';
/** 存储表名。 */
export const STORE_NAME = 'local-storage';

export const storage = localforage.createInstance({ name: STORAGE_NAME, storeName: STORE_NAME });

/** 统一包装后的存储结构，expire 为毫秒时间戳，null 表示永不过期。 */
export interface StoredEntry {
  readonly value: string;
  readonly expire: number | null;
}

/** 供页面展示的存储记录。 */
export interface StorageRecord {
  readonly key: string;
  readonly value: string;
  readonly expire: number | null;
  readonly remainingSeconds: number | null;
}

/** 读取结果：缺失、已过期、读取成功。 */
export type ReadEntryResult =
  | { readonly status: 'missing' }
  | { readonly status: 'expired' }
  | { readonly status: 'ok'; readonly record: StorageRecord };

/** TTL 输入解析结果，ttlSeconds 为 null 表示永不过期。 */
export type TtlParseResult =
  { readonly ok: true; readonly ttlSeconds: number | null } | { readonly ok: false };

function isStoredEntry(input: unknown): input is StoredEntry {
  if (typeof input !== 'object' || input === null) {
    return false;
  }

  const candidate = input as Record<string, unknown>;
  return (
    typeof candidate.value === 'string' &&
    (candidate.expire === null || typeof candidate.expire === 'number')
  );
}

/** 兼容直接写入的非包装数据，统一转换为 StoredEntry。 */
function toEntry(raw: unknown): StoredEntry {
  if (isStoredEntry(raw)) {
    return raw;
  }

  return { value: typeof raw === 'string' ? raw : JSON.stringify(raw), expire: null };
}

function toRecord(key: string, entry: StoredEntry, now: number): StorageRecord {
  return {
    key,
    value: entry.value,
    expire: entry.expire,
    remainingSeconds:
      entry.expire === null ? null : Math.max(0, Math.ceil((entry.expire - now) / 1000)),
  };
}

/** 解析 TTL 输入：空字符串表示永不过期，非法值返回 ok: false。 */
export function parseTtlInput(input: string): TtlParseResult {
  const trimmed = input.trim();

  if (trimmed === '') {
    return { ok: true, ttlSeconds: null };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { ok: false };
  }

  return { ok: true, ttlSeconds: Math.floor(parsed) };
}

/** 写入键值，ttlSeconds 为 null 时不设置过期时间。 */
export async function setEntry(
  key: string,
  value: string,
  ttlSeconds: number | null,
): Promise<void> {
  const entry: StoredEntry = {
    value,
    expire: ttlSeconds === null ? null : Date.now() + ttlSeconds * 1000,
  };

  await storage.setItem(key, entry);
}

/** 读取单个键；若已过期则自动删除并返回 expired。 */
export async function readEntry(key: string): Promise<ReadEntryResult> {
  const raw = await storage.getItem<unknown>(key);

  if (raw === null || raw === undefined) {
    return { status: 'missing' };
  }

  const entry = toEntry(raw);
  const now = Date.now();

  if (entry.expire !== null && entry.expire <= now) {
    await storage.removeItem(key);
    return { status: 'expired' };
  }

  return { status: 'ok', record: toRecord(key, entry, now) };
}

/** 列出当前实例中的全部记录，附带剩余有效期（秒）。 */
export async function listEntries(): Promise<StorageRecord[]> {
  const keys = await storage.keys();
  const now = Date.now();
  const records: StorageRecord[] = [];

  for (const key of keys) {
    const raw = await storage.getItem<unknown>(key);
    if (raw === null || raw === undefined) {
      continue;
    }

    records.push(toRecord(key, toEntry(raw), now));
  }

  return records.sort((left, right) => left.key.localeCompare(right.key));
}

/** 删除单个键。 */
export async function removeEntry(key: string): Promise<void> {
  await storage.removeItem(key);
}

/** 清空当前实例的全部键值。 */
export async function clearEntries(): Promise<void> {
  await storage.clear();
}

/** 格式化剩余有效期，供列表展示。 */
export function formatRemaining(record: StorageRecord): string {
  if (record.remainingSeconds === null) {
    return '永不过期';
  }

  if (record.remainingSeconds <= 0) {
    return '已过期';
  }

  return `剩余 ${record.remainingSeconds} 秒`;
}
