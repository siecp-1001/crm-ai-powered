import { useEffect, useState } from "react";
import {
  createCustomer, createOpportunity, deleteCustomer, deleteOpportunity,
  getCustomers, getOpportunities, updateOpportunity,
} from "./api.js";
import { useI18n } from "./i18n.jsx";
import DealPanel from "./DealPanel.jsx";

const STAGES = ["new", "qualified", "proposal", "won", "lost"];
const COMMISSION_RATE = 0.05; // change to 0.10 for 10%, etc.

export default function CRM() {
  const { t } = useI18n();
  const [tab, setTab] = useState("pipeline");
  const [customers, setCustomers] = useState([]);
  const [opps, setOpps] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getCustomers(), getOpportunities()])
      .then(([c, o]) => {
        setCustomers(c);
        setOpps(o);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <main className="crm">
      <div className="crm-head">
        <h1>{t("crmTitle")}</h1>
        <div className="subtabs">
          <button
            className={tab === "pipeline" ? "tab active" : "tab"}
            onClick={() => setTab("pipeline")}
          >
            {t("pipeline")}
          </button>
          <button
            className={tab === "customers" ? "tab active" : "tab"}
            onClick={() => setTab("customers")}
          >
            {t("customers")}
          </button>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {tab === "pipeline" ? (
        <Pipeline
          opps={opps}
          setOpps={setOpps}
          customers={customers}
          onError={setError}
        />
      ) : (
        <Customers
          customers={customers}
          setCustomers={setCustomers}
          onDeleted={(id) =>
            setOpps(opps.map((o) =>
              o.customer === id ? { ...o, customer: null, customer_name: null } : o
            ))
          }
          onError={setError}
        />
      )}
    </main>
  );
}

function Pipeline({ opps, setOpps, customers, onError }) {
  const { t, money, money2 } = useI18n();
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [revenue, setRevenue] = useState("");
  const [selected, setSelected] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const created = await createOpportunity({
        title: title.trim(),
        customer: customer || null,
        expected_revenue: revenue || 0,
      });
      setOpps([created, ...opps]);
      setTitle("");
      setCustomer("");
      setRevenue("");
    } catch (err) {
      onError(err.message);
    }
  };

  const move = async (opp, stage) => {
    if (opp.stage === stage) return;
    try {
      const updated = await updateOpportunity(opp.id, { stage });
      setOpps(opps.map((o) => (o.id === opp.id ? updated : o)));
    } catch (err) {
      onError(err.message);
    }
  };

  const remove = async (opp) => {
    try {
      await deleteOpportunity(opp.id);
      setOpps(opps.filter((o) => o.id !== opp.id));
    } catch (err) {
      onError(err.message);
    }
  };

  const onDrop = (e, stage) => {
    e.preventDefault();
    const opp = opps.find((o) => String(o.id) === e.dataTransfer.getData("text/plain"));
    if (opp) move(opp, stage);
  };

  const wonTotal = opps
    .filter((o) => o.stage === "won")
    .reduce((sum, o) => sum + Number(o.expected_revenue), 0);
  const earned = wonTotal * COMMISSION_RATE;

  return (
    <>
      <div className="earn">
        <div>
          <span className="muted">{t("wonRevenue")}</span>
          <strong>{money2(wonTotal)}</strong>
        </div>
        <div>
          <span className="muted">{t("yourEarnings", { rate: COMMISSION_RATE * 100 })}</span>
          <strong>{money2(earned)}</strong>
        </div>
      </div>

      <form className="add wrap" onSubmit={add}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("oppPlaceholder")}
          aria-label={t("oppTitle")}
        />
        <select
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
          aria-label={t("customer")}
        >
          <option value="">{t("noCustomer")}</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          value={revenue}
          onChange={(e) => setRevenue(e.target.value)}
          placeholder={t("expectedRevenue")}
          aria-label={t("expectedRevenue")}
          className="narrow"
        />
        <button>{t("addOpportunity")}</button>
      </form>

      <div className="board">
        {STAGES.map((s) => {
          const items = opps.filter((o) => o.stage === s);
          const total = items.reduce((sum, o) => sum + Number(o.expected_revenue), 0);
          return (
            <section
              key={s}
              className="column"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, s)}
            >
              <header className="column-head">
                <strong>{t(`stage_${s}`)}</strong>
                <span className="muted">{items.length} · {money(total)}</span>
              </header>
              {items.map((o) => (
                <article
                  key={o.id}
                  className="deal"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(o.id))}
                >
                  <button className="link" onClick={() => setSelected(o)}>{o.title}</button>
                  <span className="muted">{o.customer_name || t("noCustomer")}</span>
                  <div className="deal-money">
                    <span>{money(o.expected_revenue)}</span>
                    {o.stage === "won" && (
                      <span className="earn-tag">
                        {t("earn", { amount: money2(Number(o.expected_revenue) * COMMISSION_RATE) })}
                      </span>
                    )}
                  </div>
                  <div className="deal-actions">
                    <select
                      value={o.stage}
                      onChange={(e) => move(o, e.target.value)}
                      aria-label={t("stageOf", { title: o.title })}
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>{t(`stage_${st}`)}</option>
                      ))}
                    </select>
                    <button className="ghost" onClick={() => remove(o)}>{t("delete")}</button>
                  </div>
                </article>
              ))}
              {items.length === 0 && <p className="muted empty">{t("dropHere")}</p>}
            </section>
          );
        })}
      </div>

      {selected && <DealPanel opp={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function Customers({ customers, setCustomers, onDeleted, onError }) {
  const { t } = useI18n();
  const blank = { name: "", company: "", email: "", phone: "" };
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const created = await createCustomer(form);
      setCustomers([...customers, created].sort((a, b) => a.name.localeCompare(b.name)));
      setForm(blank);
    } catch (err) {
      onError(err.message);
    }
  };

  const remove = async (c) => {
    try {
      await deleteCustomer(c.id);
      setCustomers(customers.filter((x) => x.id !== c.id));
      onDeleted(c.id);
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <>
      <form className="add wrap" onSubmit={add}>
        <input value={form.name} onChange={set("name")} placeholder={t("name")} aria-label={t("name")} />
        <input value={form.company} onChange={set("company")} placeholder={t("company")} aria-label={t("company")} />
        <input type="email" value={form.email} onChange={set("email")} placeholder={t("email")} aria-label={t("email")} />
        <input value={form.phone} onChange={set("phone")} placeholder={t("phone")} aria-label={t("phone")} />
        <button>{t("addCustomer")}</button>
      </form>

      {customers.length === 0 ? (
        <p className="muted">{t("noCustomers")}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("name")}</th>
                <th>{t("company")}</th>
                <th>{t("email")}</th>
                <th>{t("phone")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.company}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td><button className="ghost" onClick={() => remove(c)}>{t("delete")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}