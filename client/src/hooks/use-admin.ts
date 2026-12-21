import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminApi from '@client/src/api/admin';
import type {
  AdminLoginRequest,
  ShipOrderRequest,
  UpdateContactMessageRequest,
  UpdateProductRequest,
} from '@shared/api.interface';

export function useAdminMe(token: string) {
  return useQuery({
    queryKey: ['admin', 'me', token],
    queryFn: () => adminApi.me(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useAdminOverview(token: string) {
  return useQuery({
    queryKey: ['admin', 'overview', token],
    queryFn: () => adminApi.getOverview(token),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useAdminOrders(token: string, params: adminApi.AdminOrderListParams) {
  return useQuery({
    queryKey: ['admin', 'orders', token, params],
    queryFn: () => adminApi.listOrders(token, params),
    enabled: Boolean(token),
    retry: false,
    placeholderData: (previous) => previous,
  });
}

export function useAdminOrder(token: string, orderNumber: string) {
  return useQuery({
    queryKey: ['admin', 'order', token, orderNumber],
    queryFn: () => adminApi.getOrder(token, orderNumber),
    enabled: Boolean(token) && Boolean(orderNumber),
    retry: false,
  });
}

export function useAdminProducts(token: string) {
  return useQuery({
    queryKey: ['admin', 'products', token],
    queryFn: () => adminApi.listProducts(token),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useAdminLogin() {
  return useMutation({
    mutationFn: (body: AdminLoginRequest) => adminApi.login(body),
    retry: false,
  });
}

export function useAdminLogout() {
  return useMutation({
    mutationFn: (token: string) => adminApi.logout(token),
    retry: false,
  });
}

export function useAdminOrderActions(token: string) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
  };
  const processOrder = useMutation({
    mutationFn: (orderNumber: string) => adminApi.processOrder(token, orderNumber),
    retry: false,
    onSuccess: invalidate,
  });
  const shipOrder = useMutation({
    mutationFn: (variables: { orderNumber: string; body: ShipOrderRequest }) =>
      adminApi.shipOrder(token, variables.orderNumber, variables.body),
    retry: false,
    onSuccess: invalidate,
  });
  const deliverOrder = useMutation({
    mutationFn: (orderNumber: string) => adminApi.deliverOrder(token, orderNumber),
    retry: false,
    onSuccess: invalidate,
  });
  return { processOrder, shipOrder, deliverOrder };
}

export function useUpdateProduct(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; body: UpdateProductRequest }) =>
      adminApi.updateProduct(token, variables.id, variables.body),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useAdminExportSummary(token: string) {
  return useQuery({
    queryKey: ['admin', 'export-summary', token],
    queryFn: () => adminApi.getExportSummary(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: 15_000,
  });
}

export function useDownloadDatabaseExport(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApi.downloadDatabaseExport(token),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'export-summary'] });
    },
  });
}

export function useAdminAnalytics(token: string, days: number) {
  return useQuery({
    queryKey: ['admin', 'analytics', token, days],
    queryFn: () => adminApi.getAnalytics(token, days),
    enabled: Boolean(token),
    retry: false,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

export function useAdminMessages(token: string, params: adminApi.AdminMessageListParams) {
  return useQuery({
    queryKey: ['admin', 'messages', token, params],
    queryFn: () => adminApi.listMessages(token, params),
    enabled: Boolean(token),
    retry: false,
    placeholderData: (previous) => previous,
  });
}

export function useUpdateMessage(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; body: UpdateContactMessageRequest }) =>
      adminApi.updateMessage(token, variables.id, variables.body),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
    },
  });
}

export function useDeleteMessage(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteMessage(token, id),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
    },
  });
}
