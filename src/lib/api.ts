const defaultApiUrl =
  process.env.NODE_ENV === "production" ? "/api/proxy" : "http://localhost:8080/api";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || defaultApiUrl;

export async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  // We'll primarily use this for client-side fetching where the browser automatically sends the HttpOnly cookie.
  // We just need to make sure credentials are included.
  
  const defaultOptions: RequestInit = {
    ...options,
    credentials: "include", // This is crucial for sending/receiving the HTTP-only cookie
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  const res = await fetch(`${API_URL}${endpoint}`, defaultOptions);

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || "An error occurred");
  }

  return data;
}
