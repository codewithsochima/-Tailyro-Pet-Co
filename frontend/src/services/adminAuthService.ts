const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "SUPER_ADMIN";
}

interface AdminAuthResponse {
  success: boolean;
  message?: string;
  admin?: AdminUser;
}

async function readAuthResponse(response: Response): Promise<AdminAuthResponse> {
  let data: AdminAuthResponse;

  try {
    data = (await response.json()) as AdminAuthResponse;
  } catch {
    throw new Error("The server returned an invalid authentication response.");
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Administrator authentication failed.");
  }

  return data;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await readAuthResponse(response);

  if (!data.admin) {
    throw new Error("The server did not return an administrator account.");
  }

  return data.admin;
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth/me`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  const data = await readAuthResponse(response);

  if (!data.admin) {
    throw new Error("No authenticated administrator was returned.");
  }

  return data.admin;
}

export async function logoutAdmin(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  await readAuthResponse(response);
}
