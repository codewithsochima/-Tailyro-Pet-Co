const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export interface AdminOrderItem {
  id: string;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: string | number;
  lineTotal: string | number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  subtotal: string | number;
  shippingCost: string | number;
  total: string | number;
  currency: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderItem[];
  statusHistory?: {
    id: string;
    fromStatus: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
    admin: { fullName: string };
  }[];
}

export interface AdminOrderPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface AdminOrdersResponse {
  success?: boolean;
  message?: string;
  orders?: AdminOrder[];
  pagination?: AdminOrderPagination;
}

interface AdminOrderResponse {
  success?: boolean;
  message?: string;
  order?: AdminOrder;
}

async function readResponse<T extends { success?: boolean; message?: string }>(
  response: Response,
): Promise<T> {
  let result: T;

  try {
    result = (await response.json()) as T;
  } catch {
    throw new Error("The server returned an invalid order response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "The order request could not be completed.");
  }

  return result;
}

export async function fetchAdminOrders(params: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
} = {}): Promise<{ orders: AdminOrder[]; pagination: AdminOrderPagination }> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
  });

  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());

  const response = await fetch(API_BASE_URL + "/api/orders/admin?" + query.toString(), {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  const result = await readResponse<AdminOrdersResponse>(response);

  if (!Array.isArray(result.orders) || !result.pagination) {
    throw new Error("The server did not return the order list.");
  }

  return { orders: result.orders, pagination: result.pagination };
}

export async function fetchAdminOrder(orderId: string): Promise<AdminOrder> {
  const response = await fetch(
    API_BASE_URL + "/api/orders/admin/" + encodeURIComponent(orderId),
    {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    },
  );

  const result = await readResponse<AdminOrderResponse>(response);

  if (!result.order) {
    throw new Error("The server did not return the requested order.");
  }

  return result.order;
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: string,
  note?: string,
): Promise<{ id: string; orderNumber: string; status: string; paymentStatus: string; updatedAt: string }> {
  const response = await fetch(
    API_BASE_URL + "/api/orders/admin/" + encodeURIComponent(orderId) + "/status",
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, ...(note?.trim() ? { note: note.trim() } : {}) }),
    },
  );

  const result = await readResponse<{
    success?: boolean;
    message?: string;
    order?: { id: string; orderNumber: string; status: string; paymentStatus: string; updatedAt: string };
  }>(response);

  if (!result.order) {
    throw new Error("The server did not return the updated order.");
  }

  return result.order;
}
