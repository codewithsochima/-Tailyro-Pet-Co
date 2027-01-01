const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export interface CreateOrderItem {
  variantId: string;
  quantity: number;
}

export interface CreateOrderPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  items: CreateOrderItem[];
}

export interface OrderHistoryItem {
  id: string;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: string | number;
  lineTotal: string | number;
}

export interface CustomerOrder {
  checkoutAccessToken?: string;
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  subtotal: string | number;
  shippingCost: string | number;
  total: string | number;
  currency: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  items: OrderHistoryItem[];
}

interface CreateOrderResponse {
  success?: boolean;
  message?: string;
  order?: CustomerOrder;
  checkoutAccessToken?: string;
}

interface CustomerOrdersResponse {
  success?: boolean;
  message?: string;
  orders?: CustomerOrder[];
}

async function readResponse<T extends { success?: boolean; message?: string }>(
  response: Response
): Promise<T> {
  let result: T;

  try {
    result = (await response.json()) as T;
  } catch {
    throw new Error('The server returned an invalid order response.');
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || 'The order request could not be completed.');
  }

  return result;
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<CustomerOrder> {
  const response = await fetch(`${API_URL}/api/orders`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const result = await readResponse<CreateOrderResponse>(response);

  if (!result.order) {
    throw new Error('The server did not return the created order.');
  }

  return {
    ...result.order,
    ...(result.checkoutAccessToken
      ? { checkoutAccessToken: result.checkoutAccessToken }
      : {}),
  };
}

export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  const response = await fetch(`${API_URL}/api/orders/mine`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  const result = await readResponse<CustomerOrdersResponse>(response);

  if (!Array.isArray(result.orders)) {
    throw new Error('The server did not return your order history.');
  }

  return result.orders;
}
