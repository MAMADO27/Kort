import { useMutation } from "@tanstack/react-query";
import { shortenUrl } from "../api/url_api.js";

export function useShorten() {
  return useMutation({
    mutationFn: ({ destination, alias, idempotencyKey }) => shortenUrl(destination, alias, idempotencyKey),
  });
}

