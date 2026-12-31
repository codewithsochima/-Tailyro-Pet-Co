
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

export interface CreatedOrder {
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
}

interface CreateOrderResponse {
  message?: string;
  order?: CreatedOrder;
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<CreatedOrder> {
  const response = await fetch(`${API_URL}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const result = (await response.json()) as CreateOrderResponse;

  if (!response.ok) {
    throw new Error(
      result.message || 'Unable to create your order. Please try again.'
    );
  }

  if (!result.order) {
    throw new Error('The server did not return the created order.');
  }

  return result.order;
}
