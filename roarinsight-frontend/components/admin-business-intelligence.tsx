"use client";

import { useCallback, useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";

type OfferingKind = "PRODUCT" | "SERVICE" | "PRICED_SERVICE" | "COURSE";

type Offering = {
  id: string;
  kind: OfferingKind;
  title: string;
  slug: string;
  status: string;
  revenue: { NGN: number; USD: number };
  unitsSold: number;
  views: number;
  referrals: number;
  recommendations: number;
  citations: number;
  chats: number;
  reviews: number;
  uniqueViewers: number;
};

type CatalogAnalytics = {
  windowDays: number;
  generatedAt: string;
  trackedEvents: number;
  offerings: Offering[];
  correlations: {
    firstId: string;
    firstKind: OfferingKind;
    firstTitle: string;
    secondId: string;
    secondKind: OfferingKind;
    secondTitle: string;
    sharedSessions: number;
    audienceOverlap: number | null;
    dailyViewsCorrelation: number | null;
  }[];
  trackingNote: string;
};

type TrafficRow = { name: string; visits: number; visitors: number };
type TrafficAnalytics = {
  windowDays: number; generatedAt: string; pageViews: number; uniqueVisitors: number;
  sources: TrafficRow[]; mediums: TrafficRow[]; campaigns: TrafficRow[];
  landingPages: TrafficRow[]; pages: TrafficRow[]; daily: TrafficRow[]; trackingNote: string;
};

function money(value: number, currency: "NGN" | "USD") {
  return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function kindLabel(kind: OfferingKind) {
  if (kind === "PRICED_SERVICE") return "Priced service";
  return kind.charAt(0) + kind.slice(1).toLowerCase();
}

function sortByRevenue(offerings: Offering[], currency: "NGN" | "USD") {
  return [...offerings].sort(
    (left, right) => right.revenue[currency] - left.revenue[currency],
  );
}

export function AdminBusinessIntelligence() {
  const [data, setData] = useState<CatalogAnalytics | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [traffic, setTraffic] = useState<TrafficAnalytics | null>(null);
  const [days, setDays] = useState(30);

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setData(await adminRequest<CatalogAnalytics>("operations/analytics/catalog"));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Catalog analytics could not be loaded.",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const loadTraffic = useCallback(async (range = days) => {
    try {
      setTraffic(await adminRequest<TrafficAnalytics>(`operations/analytics/traffic?days=${range}`));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Visitor traffic could not be loaded.");
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => { void loadTraffic(days); }, [loadTraffic, days]);

  const offerings = data?.offerings ?? [];
  const totalViews = offerings.reduce((sum, item) => sum + item.views, 0);
  const totalReferrals = offerings.reduce((sum, item) => sum + item.referrals, 0);
  const ngnLeader = sortByRevenue(offerings, "NGN").find((item) => item.revenue.NGN > 0);
  const usdLeader = sortByRevenue(offerings, "USD").find((item) => item.revenue.USD > 0);
  const viewLeader = [...offerings].sort((a, b) => b.views - a.views)[0];

  return (
    <div className="admin-view intelligence-view">
      <div className="catalog-toolbar">
        <div>
          <h2>Visitor acquisition</h2>
          <p>First party traffic attribution across social, search, campaigns, referrals, and direct visits.</p>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>Reporting window
          <select style={{ border: "1px solid #d8dee8", borderRadius: 8, background: "#fff", color: "#152238", padding: "9px 12px", font: "inherit" }} value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </label>
      </div>
      {traffic && <>
        <div className="admin-metrics">
          <Metric label="Page views" value={traffic.pageViews} detail={`Last ${traffic.windowDays} days`} />
          <Metric label="Unique visitors" value={traffic.uniqueVisitors} detail="Browser sessions" />
          <Metric label="Top source" value={traffic.sources[0]?.name ?? "—"} detail={`${traffic.sources[0]?.visits ?? 0} page views`} />
          <Metric label="Top campaign" value={traffic.campaigns.find((row) => row.name !== "(not set)")?.name ?? "—"} detail="UTM campaign" />
          <Metric label="Landing pages" value={traffic.landingPages.length} detail="Distinct entry pages" />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))", gap: 16 }}>
          <TrafficTable title="Traffic sources" rows={traffic.sources} />
          <TrafficTable title="Marketing channels" rows={traffic.mediums} />
          <TrafficTable title="Campaigns" rows={traffic.campaigns} />
          <TrafficTable title="Landing pages" rows={traffic.landingPages} />
        </div>
        <section className="intelligence-panel">
          <div className="admin-section-heading"><h2>Daily visitor trend</h2><span>Page views by day</span></div>
          <div role="img" aria-label="Daily page views bar chart" style={{ height: 150, display: "flex", alignItems: "end", gap: 4, borderBottom: "1px solid #dce3ed", padding: "12px 4px 0" }}>
            {traffic.daily.map((day) => <div key={day.name} title={`${day.name}: ${day.visits} views`} style={{ height: "100%", flex: 1, minWidth: 2, display: "flex", alignItems: "end" }}>
              <span style={{ width: "100%", minHeight: 3, borderRadius: "4px 4px 0 0", background: "linear-gradient(180deg, #6c8cff, #4059c7)", height: `${Math.max(4, (day.visits / Math.max(1, ...traffic.daily.map((item) => item.visits))) * 100)}%` }} />
            </div>)}
          </div>
        </section>
        <p className="admin-footnote">{traffic.trackingNote}</p>
      </>}
      <div className="catalog-toolbar">
        <div>
          <h2>Catalog business intelligence</h2>
          <p>Performance and audience patterns across products, services, and courses.</p>
        </div>
        <button type="button" className="admin-secondary-button" onClick={() => void load()} disabled={busy}>
          {busy ? "Updating…" : "Refresh"}
        </button>
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {!data ? (
        <div className="admin-empty">{busy ? "Loading business intelligence…" : "Analytics are unavailable."}</div>
      ) : (
        <>
          <div className="admin-metrics">
            <Metric label="Tracked views" value={totalViews} detail={`Last ${data.windowDays} days`} />
            <Metric label="Referral visits" value={totalReferrals} detail={`${data.trackedEvents} tracked events`} />
            <Metric label="Top NGN revenue" value={ngnLeader ? money(ngnLeader.revenue.NGN, "NGN") : "—"} detail={ngnLeader?.title ?? "No paid sales yet"} />
            <Metric label="Top USD revenue" value={usdLeader ? money(usdLeader.revenue.USD, "USD") : "—"} detail={usdLeader?.title ?? "No paid sales yet"} />
            <Metric label="Most viewed" value={viewLeader?.views ?? 0} detail={viewLeader?.title ?? "No views recorded yet"} />
          </div>

          <section className="intelligence-panel">
            <div className="admin-section-heading">
              <h2>Performance by offering</h2>
              <span>Paid order revenue; event activity from the last {data.windowDays} days</span>
            </div>
            {offerings.length === 0 ? (
              <div className="admin-empty">Add products, services, or courses to see performance here.</div>
            ) : (
              <div className="intelligence-table-wrap">
                <table className="intelligence-table">
                  <thead>
                    <tr>
                      <th>Offering</th>
                      <th>Status</th>
                      <th>Revenue (NGN)</th>
                      <th>Revenue (USD)</th>
                      <th>Units</th>
                      <th>Views</th>
                      <th>Referrals</th>
                      <th>Recommendations</th>
                      <th>Citations</th>
                      <th>Chat</th>
                      <th>Reviews</th>
                    </tr>
                  </thead>
                  <tbody>
                    {offerings.map((item) => (
                      <tr key={`${item.kind}-${item.id}`}>
                        <td>
                          <strong>{item.title}</strong>
                          <small>{kindLabel(item.kind)} · {item.slug}</small>
                        </td>
                        <td>{item.status.replaceAll("_", " ")}</td>
                        <td>{money(item.revenue.NGN, "NGN")}</td>
                        <td>{money(item.revenue.USD, "USD")}</td>
                        <td>{item.unitsSold}</td>
                        <td>{item.views}<small>{item.uniqueViewers} tracked sessions</small></td>
                        <td>{item.referrals}</td>
                        <td>{item.recommendations}</td>
                        <td>{item.citations}</td>
                        <td>{item.chats}</td>
                        <td>{item.reviews}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="intelligence-panel">
            <div className="admin-section-heading">
              <h2>Cross-offering correlations</h2>
              <span>Shared visitor sessions and daily view patterns</span>
            </div>
            {data.correlations.length === 0 ? (
              <div className="admin-empty">
                Not enough shared views to calculate correlations yet. As visitors explore multiple items, related offerings will appear here.
              </div>
            ) : (
              <div className="intelligence-table-wrap">
                <table className="intelligence-table correlation-table">
                  <thead>
                    <tr>
                      <th>Offering A</th>
                      <th>Offering B</th>
                      <th>Shared sessions</th>
                      <th>Audience overlap</th>
                      <th>Daily views correlation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.correlations.map((pair) => (
                      <tr key={`${pair.firstId}-${pair.secondId}`}>
                        <td>{pair.firstTitle}<small>{kindLabel(pair.firstKind)}</small></td>
                        <td>{pair.secondTitle}<small>{kindLabel(pair.secondKind)}</small></td>
                        <td>{pair.sharedSessions}</td>
                        <td>{pair.audienceOverlap == null ? "—" : `${Math.round(pair.audienceOverlap * 100)}%`}</td>
                        <td>{pair.dailyViewsCorrelation == null ? "Not enough variation" : pair.dailyViewsCorrelation.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="admin-footnote">{data.trackingNote} Recommendations, citations, chat, and reviews remain zero until their corresponding interactions are recorded. Updated {new Date(data.generatedAt).toLocaleString()}.</p>
        </>
      )}
    </div>
  );
}

function TrafficTable({ title, rows }: { title: string; rows: TrafficRow[] }) {
  return <section className="intelligence-panel">
    <div className="admin-section-heading"><h2>{title}</h2><span>{rows.length} tracked</span></div>
    {rows.length ? <div className="intelligence-table-wrap"><table className="intelligence-table"><thead><tr><th>Name</th><th>Views</th><th>Visitors</th></tr></thead>
      <tbody>{rows.slice(0, 10).map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.visits}</td><td>{row.visitors}</td></tr>)}</tbody></table></div>
      : <div className="admin-empty">No attributed traffic yet.</div>}
  </section>;
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <article className="admin-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
