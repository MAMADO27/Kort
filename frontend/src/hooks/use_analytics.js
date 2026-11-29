import { useQuery } from "@tanstack/react-query";
import { getLinkAnalytics } from "../api/analytics_api.js";

export function useAnalytics(code) {
  return useQuery({
    queryKey: ["analytics", code],
    queryFn: () => getLinkAnalytics(code),
    enabled: Boolean(code),
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: true,
  });
}
