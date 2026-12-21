import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as storeApi from '@client/src/api/store';
import type { CreateOrderRequest, PayOrderRequest } from '@shared/api.interface';

export function useProducts(params: storeApi.ProductListParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => storeApi.getProducts(params),
    staleTime: 60_000,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => storeApi.getProduct(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });
}

export function useGuestOrder(orderNumber: string, email: string) {
  return useQuery({
    queryKey: ['order', orderNumber, email],
    queryFn: () => storeApi.getOrder(orderNumber, email),
    enabled: Boolean(orderNumber) && Boolean(email),
    retry: false,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateOrderRequest) => storeApi.createOrder(body),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function usePayOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { orderNumber: string; body: PayOrderRequest }) =>
      storeApi.payOrder(variables.orderNumber, variables.body),
    retry: false,
    onSuccess: (data) => {
      void queryClient.setQueryData(
        ['order', data.order.orderNumber, data.order.customerEmail],
        data.order,
      );
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}
