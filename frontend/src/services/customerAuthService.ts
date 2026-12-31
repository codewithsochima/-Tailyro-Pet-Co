const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  emailVerifiedAt: string | null;
}

interface CustomerAuthResponse {
  success: boolean;
  message?: string;
  customer?: Customer;
}

async function readCustomerAuthResponse(
  response: Response
): Promise<CustomerAuthResponse> {
  let data: CustomerAuthResponse;

  try {
    data = (await response.json()) as CustomerAuthResponse;
  } catch {
    throw new Error("The server returned an invalid customer authentication response.");
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Customer authentication failed.");
  }

  return data;
}

export interface RegisterCustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}

export async function registerCustomer(
  input: RegisterCustomerInput
): Promise<Customer> {
  const response = await fetch(`${API_BASE_URL}/api/customer/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await readCustomerAuthResponse(response);

  if (!data.customer) {
    throw new Error("The server did not return the new customer account.");
  }

  return data.customer;
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<Customer> {
  const response = await fetch(`${API_BASE_URL}/api/customer/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await readCustomerAuthResponse(response);

  if (!data.customer) {
    throw new Error("The server did not return a customer account.");
  }

  return data.customer;
}

export async function loginCustomerWithGoogle(
  idToken: string
): Promise<Customer> {
  const response = await fetch(`${API_BASE_URL}/api/customer/auth/google`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ idToken }),
  });

  const data = await readCustomerAuthResponse(response);

  if (!data.customer) {
    throw new Error("The server did not return a customer account.");
  }

  return data.customer;
}

export async function fetchCurrentCustomer(): Promise<Customer> {
  const response = await fetch(`${API_BASE_URL}/api/customer/auth/me`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  const data = await readCustomerAuthResponse(response);

  if (!data.customer) {
    throw new Error("No authenticated customer account was returned.");
  }

  return data.customer;
}

export async function logoutCustomer(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/customer/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  await readCustomerAuthResponse(response);
}
