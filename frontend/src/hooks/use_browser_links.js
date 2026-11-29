import { useState } from "react";
import { getPublicShortUrl } from "../api/url_api.js";

const STORAGE_KEY = "bitly.recentLinks";
const MAX_SAVED_LINKS = 10;

function readSavedLinks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((item) =>
        item &&
        typeof item.code === "string" &&
        typeof item.createdAt === "string",
      )
      .map((item) => ({ code: item.code, createdAt: item.createdAt }))
      .slice(0, MAX_SAVED_LINKS);
  } catch {
    return [];
  }
}

export function useBrowserLinks() {
  const [links, setLinks] = useState(readSavedLinks);

  const addLink = (link) => {
    const savedLink = { code: link.code, createdAt: new Date().toISOString() };
    const nextLinks = [
      savedLink,
      ...links.filter((item) => item.code !== savedLink.code),
    ].slice(0, MAX_SAVED_LINKS);
    setLinks(nextLinks);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLinks));
      return true;
    } catch {
      return false;
    }
  };

  return {
    links: links.map((link) => ({
      ...link,
      shortUrl: getPublicShortUrl(link.code),
    })),
    addLink,
    clearLinks: () => {
      setLinks([]);
      localStorage.removeItem(STORAGE_KEY);
    },
  };
}
