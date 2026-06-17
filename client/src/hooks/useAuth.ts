import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthUser, LoginInput } from "@ct/shared";
import { api, ApiError } from "../lib/api";

export function useAuth() {
  const qc = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api.get<AuthUser>("/auth/me");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const login = useMutation({
    mutationFn: (input: LoginInput) => api.post<AuthUser>("/auth/login", input),
    onSuccess: (user) => qc.setQueryData(["me"], user),
  });

  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      qc.setQueryData(["me"], null);
      qc.clear();
    },
  });

  return {
    user: meQuery.data,
    isLoading: meQuery.isLoading,
    isAuthed: !!meQuery.data,
    login,
    logout,
  };
}
