import type { PublishDemoStatus, StartPublishDemoPayload } from '@/api/admin/publish-demo';

export const PUBLISHER_AGENT_URL: string =
  (import.meta.env.VITE_PUBLISHER_AGENT_URL as string | undefined) || 'http://127.0.0.1:17890';

export const PUBLISHER_AGENT_HINT =
  '未检测到本机发布助手。请先在当前电脑启动发布助手（在项目目录运行 npm run publish-agent，或双击 publish-agent.command），首次发布需要在弹出的 Chrome 中扫码登录小红书。';

async function agentFetch<T>(path: string, init: RequestInit | undefined, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetch(PUBLISHER_AGENT_URL + path, {
        ...init,
        cache: 'no-store',
        signal: controller.signal,
      });
    } catch {
      throw new Error(PUBLISHER_AGENT_HINT);
    }
    if (!response.ok) {
      let message = '本机发布助手返回错误（' + response.status + '）';
      try {
        const data = (await response.json()) as { error?: string | { message?: string } };
        if (typeof data?.error === 'string') {
          message = data.error;
        } else if (data?.error && typeof data.error === 'object' && data.error.message) {
          message = data.error.message;
        }
      } catch {
        /* ignore parse error */
      }
      throw new Error(message);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function pingPublisherAgent(): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(PUBLISHER_AGENT_URL + '/ping', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function startPublisherAgentJob(
  payload: StartPublishDemoPayload,
): Promise<PublishDemoStatus> {
  return agentFetch<PublishDemoStatus>(
    '/publish',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    },
    8000,
  );
}

export async function getPublisherAgentStatus(): Promise<PublishDemoStatus> {
  return agentFetch<PublishDemoStatus>('/status', undefined, 4000);
}
