import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    // Clear CSRF token cache if we get a CSRF error
    if (res.status === 403 && text.includes("CSRF")) {
      clearCsrfToken();
    }
    throw new Error(`${res.status}: ${text}`);
  }
}

// Cache for CSRF token to avoid multiple fetches
let csrfTokenCache: string | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfTokenCache) {
    return csrfTokenCache;
  }
  
  try {
    const res = await fetch("/api/csrf-token", {
      credentials: "include",
    });
    
    if (res.ok) {
      const data = await res.json();
      csrfTokenCache = data.csrfToken;
      return data.csrfToken;
    }
  } catch (error) {
    console.error("Failed to fetch CSRF token:", error);
  }
  
  return "";
}

// Clear CSRF token cache (useful for logout)
export function clearCsrfToken() {
  csrfTokenCache = null;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
  };

  // Skip CSRF token for public auth endpoints
  const publicEndpoints = ["/api/login", "/api/register", "/api/logout"];
  const isPublicEndpoint = publicEndpoints.some(endpoint => url.includes(endpoint));

  // Add CSRF token for state-changing requests (POST/PATCH/DELETE) except public auth endpoints
  if (method !== "GET" && !isPublicEndpoint) {
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
    }
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
