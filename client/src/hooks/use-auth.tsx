import { createContext, ReactNode, useContext, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { User as SelectUser } from "@shared/schema";
import { getQueryFn } from "../lib/queryClient";

type AuthContextType = {
  user: SelectUser | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: any; // deprecated (Clerk handles)
  logoutMutation: any;
  registerMutation: any;
};

// Removed unused LoginData type (Clerk handles auth)

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const attemptedRef = useRef(false);

  const {
    data: user,
    error,
    isLoading,
  } = useQuery<SelectUser | null, Error>({
    queryKey: ["/api/user"],
    queryFn: async (ctx): Promise<SelectUser | null> => {
      if (attemptedRef.current) {
        return null; // prevent second fetch when remounted quickly
      }
      attemptedRef.current = true;
      const result = await getQueryFn<{ id: string } | null>({ on401: "returnNull" })(ctx as any);
      return result as SelectUser | null;
    },
    refetchOnWindowFocus: false,
    refetchInterval: false,
    retry: false,
    staleTime: 60_000,
  });

  const loginMutation = { mutate: () => {}, isPending: false };
  const registerMutation = { mutate: () => {}, isPending: false };
  const logoutMutation = { mutate: () => {}, isPending: false };

  return (
    <AuthContext.Provider
      value={{
  user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
