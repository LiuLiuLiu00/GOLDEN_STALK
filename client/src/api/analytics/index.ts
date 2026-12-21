import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  AnalyticsEventRequest,
  AnalyticsEventResponse,
  SourceSurveyRequest,
  SourceSurveyResponse,
} from '@shared/api.interface';
import { ensureAllowed } from '../http';

export async function trackEvent(body: AnalyticsEventRequest): Promise<AnalyticsEventResponse> {
  const response = await axiosForBackend.post<AnalyticsEventResponse>(
    '/api/analytics/events',
    body,
  );
  return ensureAllowed(response);
}

export async function submitSourceSurvey(body: SourceSurveyRequest): Promise<SourceSurveyResponse> {
  const response = await axiosForBackend.post<SourceSurveyResponse>(
    '/api/analytics/source-survey',
    body,
  );
  return ensureAllowed(response);
}
