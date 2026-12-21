import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  CreateOrderRequest,
  CreateOrderResponse,
  OrderDetail,
  PayOrderRequest,
  PayOrderResponse,
  ProductCategory,
  ProductDetailResponse,
  ProductListResponse,
  ProductSort,
} from '@shared/api.interface';
import { ensureAllowed } from '../http';

export interface ProductListParams {
  category?: ProductCategory;
  sort?: ProductSort;
  q?: string;
  limit?: number;
}

export async function getProducts(params: ProductListParams = {}): Promise<ProductListResponse> {
  const response = await axiosForBackend.get<ProductListResponse>('/api/products', { params });
  return ensureAllowed(response);
}

export async function getProduct(slug: string): Promise<ProductDetailResponse> {
  const response = await axiosForBackend.get<ProductDetailResponse>(
    `/api/products/${encodeURIComponent(slug)}`,
  );
  return ensureAllowed(response);
}

export async function createOrder(body: CreateOrderRequest): Promise<CreateOrderResponse> {
  const response = await axiosForBackend.post<CreateOrderResponse>('/api/orders', body);
  return ensureAllowed(response);
}

export async function getOrder(orderNumber: string, email: string): Promise<OrderDetail> {
  const response = await axiosForBackend.get<OrderDetail>(
    `/api/orders/${encodeURIComponent(orderNumber)}`,
    { params: { email } },
  );
  return ensureAllowed(response);
}

export async function payOrder(
  orderNumber: string,
  body: PayOrderRequest,
): Promise<PayOrderResponse> {
  const response = await axiosForBackend.post<PayOrderResponse>(
    `/api/orders/${encodeURIComponent(orderNumber)}/pay`,
    body,
  );
  return ensureAllowed(response);
}
