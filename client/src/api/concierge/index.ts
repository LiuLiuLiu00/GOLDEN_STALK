import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type { ConciergeChatRequest, ConciergeChatResponse } from '@shared/api.interface';
import { ensureAllowed } from '../http';

export async function chat(body: ConciergeChatRequest): Promise<ConciergeChatResponse> {
  const response = await axiosForBackend.post<ConciergeChatResponse>('/api/concierge/chat', body);
  return ensureAllowed(response);
}
