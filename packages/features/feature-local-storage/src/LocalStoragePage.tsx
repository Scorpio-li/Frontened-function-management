/**
 * 职责：本地存储演示页，展示 localforage 的增删改查与 TTL 过期封装。
 * 依赖：@repo/ui、localforage（统一经 ./storage 封装后使用）。
 * 关键逻辑：refreshList 拉取全部键值；readEntry 命中过期数据时自动删除并提示；所有操作 try/catch。
 * 易踩坑：localforage 不支持过期，过期判断必须由业务层完成；写入失败（容量不足 / 隐私模式）需兜底提示。
 */
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import { Badge, Button, Card, EmptyState, PageHeader } from '@repo/ui';
import type { BadgeTone } from '@repo/ui';

import {
  STORAGE_NAME,
  STORE_NAME,
  clearEntries,
  formatRemaining,
  listEntries,
  parseTtlInput,
  readEntry,
  removeEntry,
  setEntry,
} from './storage';
import type { StorageRecord } from './storage';

type StatusTone = 'info' | 'success' | 'error';

interface StatusMessage {
  readonly tone: StatusTone;
  readonly text: string;
}

const STATUS_TONES: Record<StatusTone, BadgeTone> = {
  info: 'info',
  success: 'success',
  error: 'danger',
};

/** 页面展示用的 TTL 封装示例，说明 localforage 本身不支持过期。 */
const TTL_SNIPPET = `// 写：value 外层包一层 expire 时间戳（毫秒）
await store.setItem(key, { value, expire: Date.now() + ttlSeconds * 1000 });

// 读：先判断是否过期，过期就删除
const entry = await store.getItem(key);
if (entry && entry.expire !== null && entry.expire <= Date.now()) {
  await store.removeItem(key);
  return null;
}
return entry?.value ?? null;`;

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function LocalStoragePage() {
  const [keyInput, setKeyInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [ttlInput, setTtlInput] = useState('');
  const [records, setRecords] = useState<StorageRecord[]>([]);
  const [status, setStatus] = useState<StatusMessage | null>(null);

  const refreshList = useCallback(async (): Promise<void> => {
    try {
      setRecords(await listEntries());
    } catch (error) {
      setStatus({ tone: 'error', text: `读取列表失败：${describeError(error)}` });
    }
  }, []);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  /** 校验键名输入，返回 null 表示已提示错误。 */
  function resolveKey(): string | null {
    const trimmedKey = keyInput.trim();

    if (trimmedKey === '') {
      setStatus({ tone: 'error', text: '请先填写键名' });
      return null;
    }

    return trimmedKey;
  }

  async function handleSave(): Promise<void> {
    const key = resolveKey();
    if (key === null) {
      return;
    }

    const ttlResult = parseTtlInput(ttlInput);
    if (!ttlResult.ok) {
      setStatus({ tone: 'error', text: 'TTL 需填写大于 0 的整数秒，留空表示永不过期' });
      return;
    }

    try {
      await setEntry(key, valueInput, ttlResult.ttlSeconds);
      setStatus({
        tone: 'success',
        text:
          ttlResult.ttlSeconds === null
            ? `已保存「${key}」，永不过期`
            : `已保存「${key}」，${ttlResult.ttlSeconds} 秒后过期`,
      });
      await refreshList();
    } catch (error) {
      setStatus({ tone: 'error', text: `保存失败：${describeError(error)}` });
    }
  }

  async function handleRead(): Promise<void> {
    const key = resolveKey();
    if (key === null) {
      return;
    }

    try {
      const result = await readEntry(key);

      if (result.status === 'missing') {
        setStatus({ tone: 'info', text: `未找到键「${key}」` });
        return;
      }

      if (result.status === 'expired') {
        setStatus({ tone: 'error', text: `键「${key}」已过期，已自动删除` });
        await refreshList();
        return;
      }

      setValueInput(result.record.value);
      setStatus({
        tone: 'success',
        text: `读取成功：${result.record.value}（${formatRemaining(result.record)}）`,
      });
    } catch (error) {
      setStatus({ tone: 'error', text: `读取失败：${describeError(error)}` });
    }
  }

  async function handleRemove(): Promise<void> {
    const key = resolveKey();
    if (key === null) {
      return;
    }

    try {
      await removeEntry(key);
      setStatus({ tone: 'info', text: `已删除「${key}」` });
      await refreshList();
    } catch (error) {
      setStatus({ tone: 'error', text: `删除失败：${describeError(error)}` });
    }
  }

  async function handleClear(): Promise<void> {
    try {
      await clearEntries();
      setStatus({ tone: 'success', text: '已清空当前实例的全部键值' });
      await refreshList();
    } catch (error) {
      setStatus({ tone: 'error', text: `清空失败：${describeError(error)}` });
    }
  }

  async function handleRefresh(): Promise<void> {
    await refreshList();
    setStatus({ tone: 'info', text: '列表已刷新' });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void handleSave();
  }

  return (
    <>
      <div className="ffm-local-storage-page">
        <PageHeader
          title="本地存储"
          description="基于 localforage 的键值存储演示：统一包装过期时间，兼容 IndexedDB / WebSQL / localStorage 降级。"
          actions={<Badge tone="neutral">{`${STORAGE_NAME} / ${STORE_NAME}`}</Badge>}
        />

        <Card
          title="键值操作"
          description="TTL 单位为秒，留空表示永不过期；读取到已过期的键会自动删除并提示。"
          action={
            status ? (
              <Badge tone={STATUS_TONES[status.tone]}>{status.text}</Badge>
            ) : (
              <Badge tone="neutral">等待操作</Badge>
            )
          }
        >
          <form className="ffm-local-storage-form" onSubmit={handleSubmit}>
            <label className="ffm-local-storage-field">
              <span className="ffm-local-storage-label">键名</span>
              <input
                className="ffm-local-storage-input"
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                placeholder="例如：user:token"
              />
            </label>
            <label className="ffm-local-storage-field">
              <span className="ffm-local-storage-label">值</span>
              <input
                className="ffm-local-storage-input"
                value={valueInput}
                onChange={(event) => setValueInput(event.target.value)}
                placeholder="任意文本"
              />
            </label>
            <label className="ffm-local-storage-field">
              <span className="ffm-local-storage-label">TTL（秒，可选）</span>
              <input
                className="ffm-local-storage-input"
                value={ttlInput}
                onChange={(event) => setTtlInput(event.target.value)}
                placeholder="留空表示永不过期"
                inputMode="numeric"
              />
            </label>

            <div className="ffm-local-storage-actions">
              <Button type="submit">保存</Button>
              <Button variant="secondary" onClick={() => void handleRead()}>
                读取
              </Button>
              <Button variant="secondary" onClick={() => void handleRemove()}>
                删除
              </Button>
              <Button variant="danger" onClick={() => void handleClear()}>
                清空
              </Button>
              <Button variant="ghost" onClick={() => void handleRefresh()}>
                刷新列表
              </Button>
            </div>
          </form>
        </Card>

        <Card title="当前实例数据" description={`共 ${records.length} 条记录，按键名字典序排列。`}>
          {records.length === 0 ? (
            <EmptyState
              title="暂无数据"
              description="输入键名与值后点击「保存」，记录会出现在这里。"
            />
          ) : (
            <div className="ffm-local-storage-table-wrap">
              <table className="ffm-local-storage-table">
                <thead>
                  <tr>
                    <th>键</th>
                    <th>值</th>
                    <th>有效期</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.key}>
                      <td className="ffm-local-storage-key">{record.key}</td>
                      <td className="ffm-local-storage-value">{record.value}</td>
                      <td className="ffm-local-storage-expire">{formatRemaining(record)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="TTL 封装"
          description="localforage 本身不支持过期，需要在写入时记录 expire 时间戳，读取时校验并清理。"
        >
          <pre className="ffm-local-storage-code">{TTL_SNIPPET}</pre>
        </Card>
      </div>

      <style>{`
        .ffm-local-storage-page {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .ffm-local-storage-form {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
          align-items: end;
        }

        .ffm-local-storage-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .ffm-local-storage-label {
          font-size: 13px;
          font-weight: 600;
          color: var(--ffm-color-muted);
        }

        .ffm-local-storage-input {
          height: 36px;
          padding: 0 10px;
          border: 1px solid var(--ffm-color-border);
          border-radius: var(--ffm-radius-sm);
          font-family: inherit;
          font-size: 14px;
          color: var(--ffm-color-text);
          background: var(--ffm-color-surface);
        }

        .ffm-local-storage-input:focus-visible {
          outline: 2px solid var(--ffm-color-primary);
          outline-offset: 1px;
        }

        .ffm-local-storage-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          grid-column: 1 / -1;
        }

        .ffm-local-storage-table-wrap {
          overflow-x: auto;
          border: 1px solid var(--ffm-color-border);
          border-radius: var(--ffm-radius-sm);
        }

        .ffm-local-storage-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }

        .ffm-local-storage-table th,
        .ffm-local-storage-table td {
          padding: 8px 12px;
          text-align: left;
          border-bottom: 1px solid var(--ffm-color-border);
        }

        .ffm-local-storage-table th {
          color: var(--ffm-color-muted);
          font-weight: 600;
          background: var(--ffm-color-bg);
        }

        .ffm-local-storage-table tr:last-child td {
          border-bottom: none;
        }

        .ffm-local-storage-key {
          font-weight: 600;
          color: var(--ffm-color-primary);
        }

        .ffm-local-storage-value {
          max-width: 320px;
          overflow-wrap: anywhere;
          color: var(--ffm-color-text);
        }

        .ffm-local-storage-expire {
          white-space: nowrap;
          color: var(--ffm-color-muted);
        }

        .ffm-local-storage-code {
          margin: 0;
          padding: 12px;
          overflow-x: auto;
          border-radius: var(--ffm-radius-sm);
          background: var(--ffm-color-bg);
          font-family: var(--ffm-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
          font-size: 12px;
          line-height: 1.6;
          color: var(--ffm-color-text);
        }
      `}</style>
    </>
  );
}
