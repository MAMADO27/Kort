import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteLink, listLinks, updateLink } from "../api/url_api.js";

export const linksQueryKey = ["links"];

export function useLinks(enabled = true) {
  return useQuery({
    queryKey: linksQueryKey,
    queryFn: listLinks,
    enabled,
  });
}

export function useUpdateLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }) => updateLink(id, active),
    onMutate: async ({ id, active }) => {
      await queryClient.cancelQueries({ queryKey: linksQueryKey });
      const previousLinks = queryClient.getQueryData(linksQueryKey);
      if (previousLinks) {
        queryClient.setQueryData(linksQueryKey, previousLinks.map((link) =>
          link.linkId === id ? { ...link, active } : link,
        ));
      }
      return { previousLinks };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousLinks) {
        queryClient.setQueryData(linksQueryKey, context.previousLinks);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: linksQueryKey }),
  });
}

export function useDeleteLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteLink,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksQueryKey }),
  });
}
