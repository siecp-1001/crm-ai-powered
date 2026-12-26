import { useEffect, useRef, useState } from "react";
import { createPost, getPosts,getJobs } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import Icon from "./Icon.jsx";
import PostCard from "./PostCard.jsx";
import { useX } from "./shellText.js";

const OK_TYPES = ["image/jpeg", "image/png", "image/webp"];

function ProfileCard({ me, onGo }) {
  const s = useX();
  return (
    <section className="rv-card rv-profile-card">
      <div className="top">
        <button type="button" className="plain" onClick={() => onGo("profile")} aria-label={s.myProfile}>
          <Avatar person={me} size={76} />
        </button>
        <b className="name" dir="auto">{me.name}<VerifiedMark on={me.verified} label={s.verified} /></b>
        {me.headline && <span className="muted small" dir="auto">{me.headline}</span>}
      </div>
      <nav>
        <button type="button" onClick={() => onGo("profile")}>{s.myProfile}</button>
        <button type="button" onClick={() => onGo("network")}>{s.myNetwork}</button>
        <button type="button" onClick={() => onGo("jobs")}>{s.jobsLink}</button>
      </nav>
    </section>
  );
}

function JobsCard({ onGo }) {
  const s = useX();
  const [jobs, setJobs] = useState(null);

  useEffect(() => {
    let alive = true;
    getJobs({ limit: 3 })
      .then((r) => alive && setJobs(r))
      .catch(() => alive && setJobs([]));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="rv-card rv-jobs-card">
      <h2>{s.latestJobs}</h2>
      {jobs && jobs.length === 0 && <p className="muted small">{s.noJobs}</p>}
      {(jobs || []).map((j) => (
        <button type="button" key={j.id} className="job-mini" onClick={() => onGo("jobs")}>
          <b dir="auto">{j.title}</b>
          <span className="muted small" dir="auto">
            {j.company_name}{j.location ? ` · ${j.location}` : ""}
          </span>
        </button>
      ))}
      <button type="button" className="link-all" onClick={() => onGo("jobs")}>{s.viewAllJobs}</button>
    </section>
  );
}

export default function Feed({ me, onOpenProfile, onGo, savedOnly = false }) {
  const s = useX();
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const load = async (before) => {
    try {
      const params = {};
      if (savedOnly) params.saved = "1";
      if (before) params.before = before;
      const r = await getPosts(params);
      setPosts((cur) => (before ? [...cur, ...r.results] : r.results));
      setHasMore(r.has_more);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
  }, [savedOnly]);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) return setError(s.imageType);
    if (f.size > 3 * 1024 * 1024) return setError(s.imageTooBig);
    setError("");
    setFile(f);
  };

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("body", text.trim());
      if (file) fd.append("image", file);
      const created = await createPost(fd);
      setPosts((cur) => [created, ...cur]);
      setText("");
      clearFile();
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const replace = (p) => setPosts((cur) => cur.map((x) => (x.id === p.id ? p : x)));
  const remove = (id) => setPosts((cur) => cur.filter((x) => x.id !== id));
  const followChange = (authorId, on) =>
    setPosts((cur) => cur.map((p) => (p.author.id === authorId ? { ...p, author_followed: on } : p)));

  return (
    <div className="rv-grid">
      <aside className="rv-side">{me && <ProfileCard me={me} onGo={onGo} />}</aside>

      <main className="rv-feed">
        {savedOnly ? (
          <h1 className="rv-title">{s.savedItems}</h1>
        ) : (
          <form className="composer" onSubmit={submit}>
            <div className="composer-top">
              <Avatar person={me} size={46} />
              <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={s.sharePlaceholder}
                aria-label={s.sharePlaceholder} maxLength={5000} dir="auto" />
            </div>
            {preview && <img className="preview" src={preview} alt="" />}
            <div className="composer-bar">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick}
                hidden aria-label={s.photo} />
              <button type="button" className="iconaction" onClick={() => fileRef.current?.click()}>
                <Icon name="image" size={19} /><span>{s.photo}</span>
              </button>
              {file && (
                <button type="button" className="ghost small-btn" onClick={clearFile}>{s.removePhoto}</button>
              )}
              <span className="spacer" />
              <button disabled={busy || (!text.trim() && !file)}>{busy ? s.posting : s.post}</button>
            </div>
          </form>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        {loading && <p className="muted">{s.loading}</p>}
        {!loading && posts.length === 0 && <p className="muted">{savedOnly ? s.noSaved : s.noPosts}</p>}

        {posts.map((p) => (
          <PostCard key={p.id} post={p} onChange={replace} onDeleted={remove}
            onOpenProfile={onOpenProfile} onFollowChange={followChange} />
        ))}

        {hasMore && (
          <button type="button" className="ghost" onClick={() => load(posts[posts.length - 1].id)}>
            {s.loadMore}
          </button>
        )}
      </main>

      <aside className="rv-side"><JobsCard onGo={onGo} /></aside>
    </div>
  );
}