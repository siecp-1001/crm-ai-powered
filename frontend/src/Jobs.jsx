import { useEffect, useState } from "react";
import { applyToJob, deleteJob, getApplicants, getJobs, updateJob } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import { useI18n } from "./i18n.jsx";
import { JOB_TYPES, WORK_MODES, useM } from "./moreText.js";
import { timeAgo } from "./socialText.js";

function salaryText(j, m, locale) {
  if (j.salary_min == null && j.salary_max == null) return "";
  const f = (n) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
  const range = j.salary_min != null && j.salary_max != null
    ? `${f(j.salary_min)} - ${f(j.salary_max)}`
    : j.salary_min != null ? `${m.from} ${f(j.salary_min)}` : `${m.to} ${f(j.salary_max)}`;
  return `${range} ${j.salary_currency} ${j.salary_period === "year" ? m.perYear : m.perMonth}`;
}

function JobCard({ job, onChange, onRemoved, onOpenProfile, onEdit, onMessage }) {
  const m = useM();
  const { locale } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [apps, setApps] = useState(null);
  const [error, setError] = useState("");
  const long = job.description.length > 220 || job.description.split("\n").length > 4;
  const salary = salaryText(job, m, locale);
  const external = job.apply_method !== "platform";
  const href = job.apply_method.startsWith("https://") ? job.apply_method : `mailto:${job.apply_method}`;

  const apply = async () => {
    onChange({ ...job, applied: true });
    try {
      await applyToJob(job.id);
    } catch (e) {
      onChange(job);
      setError(e.message);
    }
  };

  const toggleClosed = async () => {
    try {
      onChange(await updateJob(job.id, { closed: !job.closed }));
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async () => {
    if (!window.confirm(m.confirmDeleteJob)) return;
    try {
      await deleteJob(job.id);
      onRemoved(job.id);
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleApplicants = async () => {
    if (apps) return setApps(null);
    try {
      setApps(await getApplicants(job.id));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <article className="job-card">
      <div className="job-by">
        <button type="button" className="plain" onClick={() => onOpenProfile(job.poster.id)} aria-label={job.poster.name}>
          <Avatar person={job.poster} size={44} />
        </button>
        <div>
          <h2 dir="auto">{job.title}</h2>
          <div className="muted small" dir="auto">
            {job.company_name} · {m.postedBy}{" "}
            <button type="button" className="link" onClick={() => onOpenProfile(job.poster.id)}>{job.poster.name}</button>
            <VerifiedMark on={job.poster.verified} label={m.verified} />
          </div>
        </div>
      </div>

      <div className="job-meta">
        {job.location && <span dir="auto">{job.location}</span>}
        <span className="job-pill">{m[`type_${job.job_type}`]}</span>
        {job.work_mode && <span className="job-pill">{m[`mode_${job.work_mode}`]}</span>}
        {job.closed && <span className="job-pill">{m.jobClosed}</span>}
        <span>{timeAgo(job.created_at, locale)}</span>
        {job.mine && <span>{m.applicantsN.replace("{n}", job.applicants)}</span>}
      </div>
      {salary && <b>{salary}</b>}

      <p className={long && !expanded ? "job-desc clamp" : "job-desc"} dir="auto">{job.description}</p>
      {long && (
        <button type="button" className="link-all" onClick={() => setExpanded(!expanded)}>
          {expanded ? m.seeLess : m.seeMore}
        </button>
      )}

      <div className="job-actions">
        {!job.mine && !job.closed && !external && (
          <button type="button" disabled={job.applied} onClick={apply}>{job.applied ? m.applied : m.apply}</button>
        )}
        {!job.mine && !job.closed && external && (
          <a className="apply-link" href={href} target="_blank" rel="noopener noreferrer">{m.applyExternal}</a>
        )}
        {job.mine && (
          <>
            <button type="button" className="ghost" onClick={() => onEdit(job)}>{m.editJob}</button>
            <button type="button" className="ghost" onClick={toggleClosed}>{job.closed ? m.reopenJob : m.closeJob}</button>
            <button type="button" className="ghost" onClick={remove}>{m.deleteJob}</button>
            {!external && <button type="button" onClick={toggleApplicants}>{m.applicantsTitle}</button>}
          </>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {apps && (
        <div className="applicants">
          {apps.length === 0 && <p className="muted small">{m.noApplicants}</p>}
          {apps.map((a) => (
            <div className="applicant" key={a.user.id}>
              <button type="button" className="plain" onClick={() => onOpenProfile(a.user.id)} aria-label={a.user.name}>
                <Avatar person={a.user} size={40} />
              </button>
              <div className="info">
                <button type="button" className="link" onClick={() => onOpenProfile(a.user.id)} dir="auto">{a.user.name}</button>
                <div className="muted small" dir="auto">{a.user.headline}</div>
              </div>
              <button type="button" className="ghost" onClick={() => onMessage(a.user.id)}>{m.messageBtn}</button>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function Jobs({ onOpenProfile, onEditJob, onMessage, onPostJob }) {
  const m = useM();
  const [jobs, setJobs] = useState([]);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [mode, setMode] = useState("");
  const [mine, setMine] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const id = setTimeout(() => {
      getJobs({ q: q.trim(), type, mode, mine: mine ? "1" : "" })
        .then((r) => {
          if (alive) {
            setJobs(r);
            setError("");
          }
        })
        .catch((e) => alive && setError(e.message))
        .finally(() => alive && setLoading(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, type, mode, mine]);

  return (
    <main className="jobs-wrap">
      <div className="jobs-head">
        <h1>{m.jobsTitle}</h1>
        <button type="button" onClick={onPostJob}>{m.postJob}</button>
      </div>

      <div className="job-filters">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={m.searchJobs} aria-label={m.searchJobs} />
        <div className="row">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label={m.fType}>
            <option value="">{m.allTypes}</option>
            {JOB_TYPES.map((t) => <option key={t} value={t}>{m[`type_${t}`]}</option>)}
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value)} aria-label={m.fWorkMode}>
            <option value="">{m.allModes}</option>
            {WORK_MODES.map((t) => <option key={t} value={t}>{m[`mode_${t}`]}</option>)}
          </select>
        </div>
        <div className="chips-row">
          <button type="button" className={mine ? "chip" : "chip on"} onClick={() => setMine(false)}>{m.allJobs}</button>
          <button type="button" className={mine ? "chip on" : "chip"} onClick={() => setMine(true)}>{m.myJobs}</button>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="muted">{m.loading}</p>}
      {!loading && jobs.length === 0 && <p className="muted">{m.noJobsFound}</p>}

      {jobs.map((j) => (
        <JobCard key={j.id} job={j} onOpenProfile={onOpenProfile} onEdit={onEditJob} onMessage={onMessage}
          onChange={(nj) => setJobs((cur) => cur.map((x) => (x.id === nj.id ? nj : x)))}
          onRemoved={(id) => setJobs((cur) => cur.filter((x) => x.id !== id))} />
      ))}
    </main>
  );
}