import { useEffect, useState } from "react";
import { getAdsStatus, getAdsSummary, syncAds } from "./api.js";
import { useI18n } from "./i18n.jsx";

export const NAV_LABEL = { en: "Meta Ads", ar: "إعلانات Meta" };

const TEXT = {
  en: {
    title: "Meta Ads",
    lead: "Read-only numbers from your Meta ad account.",
    connected: "Meta: connected",
    notConnected: "Meta: not connected",
    lastSync: "Last sync",
    never: "never",
    connectHint: "Meta isn't connected yet. Add META_ACCESS_TOKEN and META_AD_ACCOUNT_IDS to backend/secrets.json and restart the server.",
    period: "Period",
    d7: "Last 7 days",
    d30: "Last 30 days",
    d90: "Last 90 days",
    syncNow: "Sync now",
    syncing: "Syncing…",
    saved: "Saved {n} rows.",
    staffOnly: "Only staff users can see ad data. Ask an admin to turn on Staff status for your user.",
    spend: "Spend",
    results: "Results",
    cpa: "Cost per result",
    roas: "ROAS",
    ctr: "CTR",
    cpc: "CPC",
    clicks: "Clicks",
    campaign: "Campaign",
    noData: "No data yet. Click Sync now.",
  },
  ar: {
    title: "إعلانات Meta",
    lead: "أرقام للقراءة فقط من حسابك الإعلاني على Meta.",
    connected: "Meta: متصل",
    notConnected: "Meta: غير متصل",
    lastSync: "آخر مزامنة",
    never: "لم تتم بعد",
    connectHint: "Meta غير متصل بعد. أضف META_ACCESS_TOKEN وMETA_AD_ACCOUNT_IDS إلى backend/secrets.json ثم أعد تشغيل الخادم.",
    period: "الفترة",
    d7: "آخر 7 أيام",
    d30: "آخر 30 يومًا",
    d90: "آخر 90 يومًا",
    syncNow: "مزامنة الآن",
    syncing: "جارٍ المزامنة…",
    saved: "تم حفظ {n} سجلًا.",
    staffOnly: "بيانات الإعلانات تظهر لمستخدمي الإدارة فقط. اطلب من المسؤول تفعيل صلاحية Staff لحسابك.",
    spend: "الإنفاق",
    results: "النتائج",
    cpa: "تكلفة النتيجة",
    roas: "العائد على الإنفاق",
    ctr: "نسبة النقر",
    cpc: "تكلفة النقرة",
    clicks: "النقرات",
    campaign: "الحملة",
    noData: "لا توجد بيانات بعد. اضغط «مزامنة الآن».",
  },
};

export default function Ads() {
  const { lang, locale } = useI18n();
  const s = TEXT[lang] || TEXT.en;

  const [days, setDays] = useState(30);
  const [status, setStatus] = useState(null);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [syncErrors, setSyncErrors] = useState([]);

  const fail = (err) =>
    setError(/permission/i.test(err.message) ? s.staffOnly : err.message);

  const load = async (d) => {
    try {
      const [st, sm] = await Promise.all([getAdsStatus(), getAdsSummary(d)]);
      setStatus(st);
      setData(sm);
      setError("");
    } catch (err) {
      fail(err);
    }
  };

  useEffect(() => {
    load(days);
  }, [days]);

  const sync = async () => {
    setBusy(true);
    setNote("");
    setSyncErrors([]);
    try {
      const r = await syncAds(days);
      setNote(s.saved.replace("{n}", r.saved));
      setSyncErrors(r.errors || []);
      await load(days);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const money = (n, cur) => {
    if (n == null) return "—";
    const opts = /^[A-Z]{3}$/.test(cur || "")
      ? { style: "currency", currency: cur, maximumFractionDigits: 2 }
      : { maximumFractionDigits: 2 };
    return new Intl.NumberFormat(locale, opts).format(n);
  };
  const num = (n, d = 0) =>
    n == null ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits: d }).format(n);
  const pct = (n) => (n == null ? "—" : `${num(n, 2)}%`);

  const connected = Boolean(status?.configured?.meta);

  return (
    <main className="crm">
      <h1>{s.title}</h1>
      <p className="muted">{s.lead}</p>

      {status && (
        <p>
          <span className="pill">{connected ? s.connected : s.notConnected}</span>
          <span className="muted small">
            {s.lastSync}:{" "}
            {status.last_synced ? new Date(status.last_synced).toLocaleString(locale) : s.never}
          </span>
        </p>
      )}
      {status && !connected && <p className="notice" role="alert">{s.connectHint}</p>}

      <div className="ads-controls">
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          aria-label={s.period}
        >
          <option value={7}>{s.d7}</option>
          <option value={30}>{s.d30}</option>
          <option value={90}>{s.d90}</option>
        </select>
        <button onClick={sync} disabled={busy || !connected}>
          {busy ? s.syncing : s.syncNow}
        </button>
      </div>

      {note && <p className="muted">{note}</p>}
      {syncErrors.map((m, i) => (
        <p key={i} className="error" role="alert">{m}</p>
      ))}
      {error && <p className="error" role="alert">{error}</p>}

      {data && data.totals.map((t) => (
        <div className="kpis" key={t.currency || "none"}>
          <div className="kpi"><span className="muted">{s.spend}</span><strong>{money(t.spend, t.currency)}</strong></div>
          <div className="kpi"><span className="muted">{s.results}</span><strong>{num(t.conversions)}</strong></div>
          <div className="kpi"><span className="muted">{s.cpa}</span><strong>{money(t.cpa, t.currency)}</strong></div>
          <div className="kpi"><span className="muted">{s.roas}</span><strong>{num(t.roas, 2)}</strong></div>
          <div className="kpi"><span className="muted">{s.ctr}</span><strong>{pct(t.ctr)}</strong></div>
        </div>
      ))}

      {data && data.campaigns.length === 0 && !error && <p className="muted">{s.noData}</p>}

      {data && data.campaigns.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{s.campaign}</th>
                <th className="num">{s.spend}</th>
                <th className="num">{s.clicks}</th>
                <th className="num">{s.ctr}</th>
                <th className="num">{s.cpc}</th>
                <th className="num">{s.results}</th>
                <th className="num">{s.cpa}</th>
                <th className="num">{s.roas}</th>
              </tr>
            </thead>
            <tbody>
              {data.campaigns.map((c) => (
                <tr key={`${c.campaign_id}-${c.currency}`}>
                  <td dir="auto">{c.campaign_name}</td>
                  <td className="num">{money(c.spend, c.currency)}</td>
                  <td className="num">{num(c.clicks)}</td>
                  <td className="num">{pct(c.ctr)}</td>
                  <td className="num">{money(c.cpc, c.currency)}</td>
                  <td className="num">{num(c.conversions)}</td>
                  <td className="num">{money(c.cpa, c.currency)}</td>
                  <td className="num">{num(c.roas, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}