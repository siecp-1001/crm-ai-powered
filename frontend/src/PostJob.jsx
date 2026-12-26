import { useState } from "react";
import { createJob, updateJob } from "./api.js";
import { CURRENCIES, JOB_TYPES, WORK_MODES, useM } from "./moreText.js";

export default function PostJob({ me, job, onDone }) {
  const m = useM();
  const [f, setF] = useState(() => ({
    title: job?.title || "",
    company_name: job?.company_name || (me?.kind === "company" ? me.name : ""),
    location: job?.location || "",
    job_type: job?.job_type || "full_time",
    work_mode: job?.work_mode || "",
    salary_min: job?.salary_min ?? "",
    salary_max: job?.salary_max ?? "",
    salary_currency: job?.salary_currency || "EGP",
    salary_period: job?.salary_period || "month",
    description: job?.description || "",
    apply_method: job?.apply_method || "platform",
  }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const num = (v) => (v === "" || v == null ? null : Number(v));
    const lo = num(f.salary_min);
    const hi = num(f.salary_max);
    if ((lo !== null && Number.isNaN(lo)) || (hi !== null && Number.isNaN(hi))) {
      return setError(m.salaryInvalid);
    }
    setBusy(true);
    setError("");
    const payload = {
      title: f.title.trim(),
      company_name: f.company_name.trim(),
      location: f.location.trim(),
      job_type: f.job_type,
      work_mode: f.work_mode,
      salary_min: lo,
      salary_max: hi,
      salary_currency: lo !== null || hi !== null ? f.salary_currency : "",
      salary_period: f.salary_period,
      description: f.description.trim(),
      apply_method: f.apply_method.trim() || "platform",
    };
    try {
      await (job ? updateJob(job.id, payload) : createJob(payload));
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="jobs-wrap">
      <form className="job-form" onSubmit={submit}>
        <h1 style={{ margin: 0 }}>{job ? m.editJobTitle : m.postJobTitle}</h1>
        <label>{m.fJobTitle}<input value={f.title} onChange={set("title")} maxLength={200} required dir="auto" /></label>
        <label>{m.fCompany}<input value={f.company_name} onChange={set("company_name")} maxLength={200} required dir="auto" /></label>
        <label>{m.fLocation}<input value={f.location} onChange={set("location")} maxLength={160} dir="auto" /></label>
        <div className="two">
          <label>{m.fWorkMode}
            <select value={f.work_mode} onChange={set("work_mode")}>
              <option value="">{m.fNotSpecified}</option>
              {WORK_MODES.map((t) => <option key={t} value={t}>{m[`mode_${t}`]}</option>)}
            </select>
          </label>
          <label>{m.fType}
            <select value={f.job_type} onChange={set("job_type")}>
              {JOB_TYPES.map((t) => <option key={t} value={t}>{m[`type_${t}`]}</option>)}
            </select>
          </label>
        </div>
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 8 }}>
          <legend className="muted small" style={{ padding: 0, marginBottom: 6 }}>{m.fSalary}</legend>
          <div className="three">
            <input type="number" min="0" inputMode="numeric" value={f.salary_min} onChange={set("salary_min")}
              placeholder={m.from} aria-label={m.from} />
            <input type="number" min="0" inputMode="numeric" value={f.salary_max} onChange={set("salary_max")}
              placeholder={m.to} aria-label={m.to} />
            <select value={f.salary_currency} onChange={set("salary_currency")} aria-label={m.fCurrency}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <select value={f.salary_period} onChange={set("salary_period")} aria-label={m.fPeriod}>
            <option value="month">{m.perMonth}</option>
            <option value="year">{m.perYear}</option>
          </select>
        </fieldset>
        <label>{m.fDescription}<textarea value={f.description} onChange={set("description")} rows={6} maxLength={10000} required dir="auto" /></label>
        <label>{m.fApply}<input value={f.apply_method} onChange={set("apply_method")} maxLength={200} dir="ltr" />
          <span className="small muted">{m.fApplyHint}</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="composer-bar">
          <button disabled={busy}>{job ? m.saveBtn : m.publish}</button>
          <button type="button" className="ghost" onClick={onDone}>{m.cancel}</button>
        </div>
      </form>
    </main>
  );
}