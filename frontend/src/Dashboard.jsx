import { useEffect, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { getStats } from "./api.js";
import { useI18n } from "./i18n.jsx";

const LIGHT = {
  pending: "#c98a00", active: "#2f6fd0", finished: "#1b7a43",
  new: "#7a8b84", qualified: "#2f6fd0", proposal: "#c98a00", won: "#1b7a43", lost: "#b3261e",
  grid: "#d3d9d2", text: "#5d6e66", surface: "#ffffff", ink: "#16231f", hover: "#0000000a",
};
const DARK = {
  pending: "#f0c15a", active: "#7fb2ff", finished: "#6fd39a",
  new: "#93a59c", qualified: "#7fb2ff", proposal: "#f0c15a", won: "#6fd39a", lost: "#ff8f85",
  grid: "#263530", text: "#93a59c", surface: "#17221e", ink: "#e7eee9", hover: "#ffffff12",
};

function useDark() {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const update = () => setDark(isDark());
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    m.addEventListener("change", update);
    window.addEventListener("themechange", update);
    return () => {
      m.removeEventListener("change", update);
      window.removeEventListener("themechange", update);
    };
  }, []);
  return dark;
}

export default function Dashboard() {
  const { t, money } = useI18n();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const c = useDark() ? DARK : LIGHT;

  useEffect(() => {
    getStats().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <main className="crm"><p className="error" role="alert">{error}</p></main>;
  if (!data) return <main className="crm"><p className="muted">{t("loadingDashboard")}</p></main>;

  const { kpis } = data;
  const cards = [
    { label: t("kpiTasks"), value: kpis.total_tasks },
    { label: t("kpiFinished"), value: kpis.finished_tasks },
    { label: t("kpiOpenDeals"), value: kpis.open_deals },
    { label: t("kpiPipeline"), value: money(kpis.pipeline_value) },
    { label: t("kpiWon"), value: money(kpis.won_revenue) },
    { label: t("kpiWinRate"), value: `${kpis.win_rate}%` },
  ];

  const tasksData = data.tasks_by_status.map((d) => ({ ...d, label: t(`status_${d.status}`) }));
  const dealsData = data.deals_by_stage.map((d) => ({ ...d, label: t(`stage_${d.stage}`) }));

  const axis = { stroke: c.grid, tick: { fill: c.text, fontSize: 13 } };
  const tooltip = {
    contentStyle: {
      background: c.surface, border: `1px solid ${c.grid}`,
      borderRadius: 4, color: c.ink, boxShadow: "none",
    },
    labelStyle: { color: c.ink, fontWeight: 600 },
    cursor: { fill: c.hover },
  };
  const short = (v) => (v >= 1000 ? `${v / 1000}k` : v);

  return (
    <main className="crm">
      <h1>{t("dashboardTitle")}</h1>

      <div className="kpis">
        {cards.map((k) => (
          <div className="kpi" key={k.label}>
            <span className="muted">{k.label}</span>
            <strong>{k.value}</strong>
          </div>
        ))}
      </div>

      <div className="charts">
        <section className="chart-card" aria-label={t("chartTasks")}>
          <h2>{t("chartTasks")}</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={tasksData}>
              <CartesianGrid stroke={c.grid} vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis allowDecimals={false} {...axis} />
              <Tooltip {...tooltip} />
              <Bar dataKey="count" name={t("seriesTasks")} radius={[3, 3, 0, 0]}>
                {tasksData.map((d) => (
                  <Cell key={d.status} fill={c[d.status]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-card" aria-label={t("chartDeals")}>
          <h2>{t("chartDeals")}</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dealsData}>
              <CartesianGrid stroke={c.grid} vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis tickFormatter={short} {...axis} />
              <Tooltip {...tooltip} formatter={(v) => money(v)} />
              <Bar dataKey="revenue" name={t("seriesRevenue")} radius={[3, 3, 0, 0]}>
                {dealsData.map((d) => (
                  <Cell key={d.stage} fill={c[d.stage]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-card wide" aria-label={t("chartMonthly")}>
          <h2>{t("chartMonthly")}</h2>
          {data.won_by_month.length === 0 ? (
            <p className="muted">{t("nothingWon")}</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.won_by_month}>
                <CartesianGrid stroke={c.grid} vertical={false} />
                <XAxis dataKey="month" {...axis} />
                <YAxis tickFormatter={short} {...axis} />
                <Tooltip {...tooltip} formatter={(v) => money(v)} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name={t("seriesRevenue")}
                  stroke={c.won}
                  strokeWidth={3}
                  dot={{ r: 4, fill: c.won }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>
    </main>
  );
}