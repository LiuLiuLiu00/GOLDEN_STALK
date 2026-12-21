import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import { ensureAllowed } from '../http';

export type PublishDemoPhase =
  | 'idle'
  | 'launching'
  | 'opening'
  | 'waiting_login'
  | 'uploading'
  | 'filling'
  | 'ready'
  | 'publishing'
  | 'done'
  | 'error';

export interface PublishDemoLog {
  time: string;
  text: string;
}

export interface PublishDemoStatus {
  active: boolean;
  phase: PublishDemoPhase;
  message: string;
  logs: PublishDemoLog[];
  draftId?: string;
  title?: string;
  error?: string;
  updatedAt: number;
}

export interface StartPublishDemoPayload {
  draftId: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  platform: string;
  autoPublish?: boolean;
}

function authConfig(token: string) {
  return { headers: { 'X-App-Auth-Token': `Bearer ${token}` } };
}

export async function startPublishDemo(
  token: string,
  payload: StartPublishDemoPayload,
): Promise<PublishDemoStatus> {
  const response = await axiosForBackend.post<PublishDemoStatus>(
    '/api/admin/publish-demo/start',
    payload,
    authConfig(token),
  );
  return ensureAllowed(response);
}

export async function getPublishDemoStatus(token: string): Promise<PublishDemoStatus> {
  const response = await axiosForBackend.get<PublishDemoStatus>(
    '/api/admin/publish-demo/status',
    authConfig(token),
  );
  return ensureAllowed(response);
}

export async function confirmPublishDemo(token: string): Promise<PublishDemoStatus> {
  const response = await axiosForBackend.post<PublishDemoStatus>(
    '/api/admin/publish-demo/confirm',
    undefined,
    authConfig(token),
  );
  return ensureAllowed(response);
}
