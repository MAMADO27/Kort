import AnalyticsView from "@/components/AnalyticsView";

export default async function AnalyticsPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <AnalyticsView code={code} />;
}
