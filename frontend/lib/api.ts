export type LinkRecord = {
  shortUrl: string;
  code: string;
  url: string;
  createdAt: string;
};

export type Analytics = {
  totalClicks: number;
  clicksByDay: { date: string; clicks: number }[];
  countries: { name: string; clicks: number }[];
  devices: { name: string; clicks: number }[];
  browsers: { name: string; clicks: number }[];
};

const mockAnalytics: Analytics = {
  totalClicks: 1248,
  clicksByDay: [
    { date: "Aug 19", clicks: 74 }, { date: "Aug 20", clicks: 112 },
    { date: "Aug 21", clicks: 96 }, { date: "Aug 22", clicks: 158 },
    { date: "Aug 23", clicks: 141 }, { date: "Aug 24", clicks: 214 },
    { date: "Aug 25", clicks: 185 }, { date: "Aug 26", clicks: 268 }
  ],
  countries: [
    { name: "United States", clicks: 482 }, { name: "United Kingdom", clicks: 226 },
    { name: "Germany", clicks: 174 }, { name: "Canada", clicks: 121 }, { name: "Other", clicks: 245 }
  ],
  devices: [{ name: "Desktop", clicks: 708 }, { name: "Mobile", clicks: 449 }, { name: "Tablet", clicks: 91 }],
  browsers: [{ name: "Chrome", clicks: 702 }, { name: "Safari", clicks: 318 }, { name: "Firefox", clicks: 146 }, { name: "Other", clicks: 82 }]
};

const apiBase = process.env.NEXT_PUBLIC_API_URL;

export async function shortenUrl(url: string, customAlias?: string): Promise<LinkRecord> {
  if (apiBase) {
    const response = await fetch(`${apiBase}/api/shorten`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, customAlias: customAlias || undefined })
    });
    if (!response.ok) throw new Error("The shortening service returned an error.");
    const result = await response.json();
    return { ...result, url, createdAt: new Date().toISOString() };
  }

  await new Promise((resolve) => setTimeout(resolve, 420));
  const code = customAlias?.trim() || Math.random().toString(36).slice(2, 8);
  return { shortUrl: `https://relay.sh/${code}`, code, url, createdAt: new Date().toISOString() };
}

export async function getAnalytics(code: string): Promise<Analytics> {
  if (apiBase) {
    const response = await fetch(`${apiBase}/api/analytics/${code}`);
    if (!response.ok) throw new Error("Analytics could not be loaded.");
    return response.json();
  }
  await new Promise((resolve) => setTimeout(resolve, 260));
  return mockAnalytics;
}
