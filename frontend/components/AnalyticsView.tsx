"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Analytics, getAnalytics } from "@/lib/api";

export default function AnalyticsView({ code }: { code: string }) {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { getAnalytics(code).then(setData).catch((err) => setError(err.message)); }, [code]);

  return <main className="shell analytics-shell">
    <header className="topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span> relay</Link><nav><Link href="/">Shorten</Link><span className="nav-divider">/</span><span className="muted">Analytics</span></nav></header>
    <div className="analytics-heading"><div><div className="section-kicker"><span className="status-dot" /> ROUTE TELEMETRY</div><h1>{code}</h1><p className="lede">Performance signals for this route over the last 8 days.</p></div><Link href="/" className="back-link">+ New route</Link></div>
    {error ? <p className="form-error">{error}</p> : !data ? <p className="loading-state">Loading route telemetry...</p> : <>
      <section className="metric-strip"><div><span className="metric-label">TOTAL CLICKS</span><strong>{data.totalClicks.toLocaleString()}</strong></div><div><span className="metric-label">PEAK DAY</span><strong>{Math.max(...data.clicksByDay.map((item) => item.clicks)).toLocaleString()}</strong><small>clicks</small></div><div><span className="metric-label">LATEST SAMPLE</span><strong>{data.clicksByDay.at(-1)?.date}</strong></div></section>
      <section className="chart-section"><div className="panel-heading"><h2>Clicks over time</h2><span>DAILY AGGREGATE</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><LineChart data={data.clicksByDay} margin={{ top: 20, right: 12, left: -20, bottom: 4 }}><CartesianGrid stroke="#d7e0e8" vertical={false} /><XAxis dataKey="date" tick={{ fill: "#71808d", fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis tick={{ fill: "#71808d", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ border: "1px solid #d7e0e8", borderRadius: 0, fontSize: 12 }} /><Line type="monotone" dataKey="clicks" stroke="#2674ff" strokeWidth={3} dot={{ r: 3, fill: "#2674ff", strokeWidth: 0 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div></section>
      <div className="breakdown-grid"><Breakdown title="Countries" items={data.countries} total={data.totalClicks} /><Breakdown title="Devices" items={data.devices} total={data.totalClicks} /><Breakdown title="Browsers" items={data.browsers} total={data.totalClicks} /></div>
    </>}
    <footer><span>RELAY / ROUTE TELEMETRY</span><span>CODE <i className="status-dot" /> {code}</span></footer>
  </main>;
}

function Breakdown({ title, items, total }: { title: string; items: { name: string; clicks: number }[]; total: number }) {
  return <section className="breakdown"><div className="panel-heading"><h2>{title}</h2><span>SHARE</span></div><ul>{items.map((item) => <li key={item.name}><div className="breakdown-name"><span>{item.name}</span><b>{Math.round((item.clicks / total) * 100)}%</b></div><div className="bar-track"><span style={{ width: `${(item.clicks / items[0].clicks) * 100}%` }} /></div><small>{item.clicks.toLocaleString()} clicks</small></li>)}</ul></section>;
}
