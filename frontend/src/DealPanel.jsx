import { useEffect, useState } from "react";
import {
  createActivity, deleteActivity, getActivities, updateActivity,
} from "./api.js";
import { useI18n } from "./i18n.jsx";

const KINDS = ["call", "meeting", "followup", "note"];
const today = () => new Date().toISOString().slice(0, 10);

export default function DealPanel({ opp, onClose }) {
  const { t, formatDate } = useI18n();
  const [items, setItems] = useState([]);
  const [kind, setKind] = useState("call");
  const [summary, setSummary] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getActivities(opp.id).then(setItems).catch((e) => setError(e.message));
  }, [opp.id]);

  const add = async (e) => {
    e.preventDefault();
    if (!summary.trim()) return;
    try {
      const created = await createActivity({
        opportunity: opp.id,
        kind,
        summary: summary.trim(),
        due_date: due || null,
      });
      setItems([created, ...items]);
      setSummary("");
      setDue("");
    } catch (err) {
      setError(err.message);
    }
  };

  const toggle = async (a) => {
    try {
      const updated = await updateActivity(a.id, { done: !a.done });
      setItems(items.map((x) => (x.id === a.id ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (a) => {
    try {
      await deleteActivity(a.id);
      setItems(items.filter((x) => x.id !== a.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <aside
        className="side"
        role="dialog"
        aria-label={t("activitiesFor", { title: opp.title })}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="side-head">
          <div>
            <h2>{opp.title}</h2>
            <span className="muted">{opp.customer_name || t("noCustomer")}</span>
          </div>
          <button className="ghost" onClick={onClose}>{t("close")}</button>
        </header>

        <form className="side-form" onSubmit={add}>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label={t("type")}>
            {KINDS.map((k) => (
              <option key={k} value={k}>{t(`kind_${k}`)}</option>
            ))}
          </select>
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={t("whatNext")}
            aria-label={t("summaryLabel")}
            className="summary-input"
          />
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            aria-label={t("dueDate")}
          />
          <button>{t("add")}</button>
        </form>

        {error && <p className="error" role="alert">{error}</p>}

        <ul className="acts">
          {items.length === 0 && <li className="muted">{t("noActivities")}</li>}
          {items.map((a) => {
            const overdue = a.due_date && !a.done && a.due_date < today();
            return (
              <li key={a.id} className={a.done ? "act done" : "act"}>
                <input
                  type="checkbox"
                  checked={a.done}
                  onChange={() => toggle(a)}
                  aria-label={t("markDone", { summary: a.summary })}
                />
                <div className="act-body">
                  <span><strong>{t(`kind_${a.kind}`)}:</strong> {a.summary}</span>
                  {a.due_date && (
                    <span className={overdue ? "error small" : "muted small"}>
                      {overdue ? `${t("overdue")} · ` : `${t("due")} `}
                      {formatDate(a.due_date)}
                    </span>
                  )}
                </div>
                <button className="ghost" onClick={() => remove(a)}>{t("delete")}</button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}