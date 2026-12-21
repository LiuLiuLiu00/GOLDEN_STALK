import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  ContactMessageRequest,
  ContactMessageResponse,
} from '@shared/api.interface';
import { ensureAllowed } from '../http';

export async function submitContactMessage(
  body: ContactMessageRequest,
): Promise<ContactMessageResponse> {
  const response = await axiosForBackend.post<ContactMessageResponse>('/api/contact', body);
  return ensureAllowed(response);
}
