import { useCallback, useRef, useState } from "react";
import { shortenBulk } from "../api/url_api.js";

export function useBulkShorten() {
  const [isPending, setIsPending] = useState(false);
  const requestRunning = useRef(false);

  const mutateAsync = useCallback(async (urls, apiKey) => {
    if (requestRunning.current) return null;
    requestRunning.current = true;
    setIsPending(true);
    try {
      return await shortenBulk(urls, apiKey);
    } finally {
      requestRunning.current = false;
      setIsPending(false);
    }
  }, []);

  return { isPending, mutateAsync };
}
