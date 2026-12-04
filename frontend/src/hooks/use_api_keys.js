import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createApiKey, listApiKeys, revokeApiKey } from "../api/key_api.js";

export const apiKeysQueryKey = ["apiKeys"];

export function useApiKeys() {
  return useQuery({
    queryKey: apiKeysQueryKey,
    queryFn: listApiKeys,
  });
}

export function useCreateApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ onCreated, ...input }) => {
      const response = await createApiKey(input);
      onCreated(response.key);
      return {
        name: response.name,
        prefix: response.prefix,
        createdAt: response.createdAt,
        expiresAt: response.expiresAt,
      };
    },
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiKeysQueryKey }),
  });
}

export function useRevokeApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeApiKey,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiKeysQueryKey }),
  });
}
