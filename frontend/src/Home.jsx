import { useEffect, useState } from "react";
import { createTask, deleteTask, getTasks, updateTask } from "./api.js";
import { useI18n } from "./i18n.jsx";

const STATUSES = ["pending", "active", "finished"];
const PRIORITIES = ["low", "medium", "high"];
const today = () => new Date().toISOString().slice(0, 10);

export default function Home({ user }) {
  const { t, formatDate } = useI18n();
  const name = user.first_name || user.username;
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  // filters
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fPriority, setFPriority] = useState("");

  // new task form
  const blank = { title: "", description: "", priority: "medium", due_date: "" };
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const params = {};
    if (q.trim()) params.q = q.trim();
    if (fStatus) params.status = fStatus;
    if (fPriority) params.priority = fPriority;
    const id = setTimeout(() => {
      getTasks(params)
        .then(setTasks)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [q, fStatus, fPriority, refresh]);

  const add = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createTask({
        ...form,
        title: form.title.trim(),
        due_date: form.due_date || null,
      });
      setForm(blank);
      setRefresh((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  const change = async (task, changes) => {
    try {
      const updated = await updateTask(task.id, changes);
      setTasks(tasks.map((x) => (x.id === task.id ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (task) => {
    try {
      await deleteTask(task.id);
      setTasks(tasks.filter((x) => x.id !== task.id));
    } catch (err) {
      setError(err.message);
    }
  };

  const count = (s) => tasks.filter((x) => x.status === s).length;

  return (
    <main className="home">
      <h1>{t("welcome", { name })}</h1>
      <p className="muted">
        {t("summary", {
          pending: count("pending"),
          active: count("active"),
          finished: count("finished"),
        })}
      </p>

      <form className="add wrap" onSubmit={add}>
        <input
          value={form.title}
          onChange={set("title")}
          placeholder={t("taskTitle")}
          aria-label={t("taskTitle")}
        />
        <select value={form.priority} onChange={set("priority")} aria-label={t("priority")}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {t("priorityOption", { label: t(`priority_${p}`) })}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={form.due_date}
          onChange={set("due_date")}
          aria-label={t("dueDate")}
          className="narrow"
        />
        <input
          value={form.description}
          onChange={set("description")}
          placeholder={t("description")}
          aria-label={t("description")}
          className="full"
        />
        <button>{t("addTask")}</button>
      </form>

      <div className="filters">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("searchTasks")}
          aria-label={t("searchTasks")}
        />
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label={t("filterStatus")}>
          <option value="">{t("allStatuses")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{t(`status_${s}`)}</option>
          ))}
        </select>
        <select value={fPriority} onChange={(e) => setFPriority(e.target.value)} aria-label={t("filterPriority")}>
          <option value="">{t("allPriorities")}</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{t(`priority_${p}`)}</option>
          ))}
        </select>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {loading ? (
        <p className="muted">{t("loadingTasks")}</p>
      ) : tasks.length === 0 ? (
        <p className="muted">{t("noTasks")}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("thTask")}</th>
                <th>{t("thStatus")}</th>
                <th>{t("thPriority")}</th>
                <th>{t("thDue")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const overdue =
                  task.due_date && task.status !== "finished" && task.due_date < today();
                return (
                  <tr key={task.id} className={task.status === "finished" ? "finished-row" : ""}>
                    <td>
                      {task.title}
                      {task.description && <div className="muted small">{task.description}</div>}
                    </td>
                    <td>
                      <select
                        className={`badge ${task.status}`}
                        value={task.status}
                        onChange={(e) => change(task, { status: e.target.value })}
                        aria-label={t("statusOf", { title: task.title })}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{t(`status_${s}`)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className={`badge ${task.priority}`}
                        value={task.priority}
                        onChange={(e) => change(task, { priority: e.target.value })}
                        aria-label={t("priorityOf", { title: task.title })}
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>{t(`priority_${p}`)}</option>
                        ))}
                      </select>
                    </td>
                    <td className={overdue ? "error small" : "muted"}>
                      {task.due_date
                        ? `${overdue ? `${t("overdue")} · ` : ""}${formatDate(task.due_date)}`
                        : "—"}
                    </td>
                    <td>
                      <button className="ghost" onClick={() => remove(task)}>{t("delete")}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}