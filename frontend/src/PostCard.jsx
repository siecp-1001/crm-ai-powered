import { useEffect, useRef, useState } from "react";
import { addComment, deleteComment, deletePost, followUser, getComments, togglePost } from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import Icon from "./Icon.jsx";
import { useI18n } from "./i18n.jsx";
import { useX } from "./shellText.js";
import { timeAgo } from "./socialText.js";

function Menu({ label, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const key = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className="dots" aria-label={label} aria-haspopup="menu"
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="vdots" size={20} />
      </button>
      {open && (
        <div className="ddmenu" role="menu">
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem"
              className={it.danger ? "danger" : ""}
              onClick={() => { setOpen(false); it.run(); }}>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function likedByText(s, post) {
  const n = post.like_count;
  if (!n) return "";
  const [a, b] = post.likers || [];
  const stale = (post.likers || []).length !== Math.min(2, n);
  if (!a || stale) return s.likesOnly.replace("{n}", n);
  if (n === 1 || !b) return s.likedBy1.replace("{a}", a);
  if (n === 2) return s.likedBy2.replace("{a}", a).replace("{b}", b);
  return s.likedByN.replace("{a}", a).replace("{b}", b).replace("{n}", n - 2);
}

export default function PostCard({ post, onChange, onDeleted, onOpenProfile, onFollowChange }) {
  const s = useX();
  const { locale } = useI18n();
  const [comments, setComments] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const flip = async (what, flag, countKey) => {
    const was = post[flag];
    const optimistic = { ...post, [flag]: !was };
    if (countKey) optimistic[countKey] = post[countKey] + (was ? -1 : 1);
    onChange(optimistic);
    try {
      const r = await togglePost(post.id, what, !was);
      if (countKey && r.count != null) onChange({ ...optimistic, [countKey]: r.count });
    } catch (e) {
      onChange(post);
      setError(e.message);
    }
  };

  const toggleComments = async () => {
    if (comments) return setComments(null);
    try {
      setComments(await getComments(post.id));
    } catch (e) {
      setError(e.message);
    }
  };

  const sendComment = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    try {
      const c = await addComment(post.id, body);
      setComments([...(comments || []), c]);
      setText("");
      onChange({ ...post, comment_count: post.comment_count + 1 });
    } catch (err) {
      setError(err.message);
    }
  };

  const removeComment = async (c) => {
    if (!window.confirm(s.confirmDeleteComment)) return;
    try {
      await deleteComment(c.id);
      setComments(comments.filter((x) => x.id !== c.id));
      onChange({ ...post, comment_count: Math.max(0, post.comment_count - 1) });
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm(s.confirmDeletePost)) return;
    try {
      await deletePost(post.id);
      onDeleted(post.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const follow = async () => {
    onFollowChange?.(post.author.id, true);
    try {
      await followUser(post.author.id);
    } catch (err) {
      onFollowChange?.(post.author.id, false);
      setError(err.message);
    }
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(post.body || "");
      setNote(s.copied);
    } catch {
      setError("Copy is not available in this browser.");
    }
  };

  const share = async () => {
    const body = (post.body || "").slice(0, 200);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Recrova Talent", text: body, url: window.location.origin });
      } else {
        await navigator.clipboard.writeText(`${body}\n${window.location.origin}`.trim());
        setNote(s.copied);
      }
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    }
  };

  const menuItems = post.mine
    ? [{ label: s.copyText, run: copyText }, { label: s.deleteLabel, run: remove, danger: true }]
    : [{ label: s.copyText, run: copyText }];

  const liked = likedByText(s, post);

  const Action = ({ icon, label, count, on, onClick, expanded }) => (
    <button type="button" className={on ? "pact on" : "pact"} onClick={onClick}
      aria-pressed={on === undefined ? undefined : on} aria-expanded={expanded}>
      <span className="pa-top">
        <Icon name={icon} size={21} filled={Boolean(on) && (icon === "like" || icon === "save")} />
        {count > 0 && <b>{count}</b>}
      </span>
      <span className="pa-label">{label}</span>
    </button>
  );

  return (
    <article className="post">
      <header className="post-head">
        <button type="button" className="plain" onClick={() => onOpenProfile(post.author.id)} aria-label={post.author.name}>
          <Avatar person={post.author} size={50} />
        </button>
        <div className="post-who">
          <div className="post-name">
            <button type="button" className="link" onClick={() => onOpenProfile(post.author.id)} dir="auto">
              {post.author.name}
            </button>
            <VerifiedMark on={post.author.verified} label={s.verified} />
            {!post.mine && !post.author_followed && (
              <button type="button" className="mini-follow" onClick={follow}>{s.follow}</button>
            )}
          </div>
          {post.author.headline && <div className="muted small" dir="auto">{post.author.headline}</div>}
          <div className="muted small">{timeAgo(post.created_at, locale)}</div>
        </div>
        <Menu label={s.postOptions} items={menuItems} />
      </header>

      {post.body && <p className="post-body" dir="auto">{post.body}</p>}
      {post.image && (
        <a href={post.image} target="_blank" rel="noopener noreferrer">
          <img className="post-image" src={post.image} alt="" loading="lazy" />
        </a>
      )}

      <div className="post-actions">
        <Action icon="like" label={s.like} count={post.like_count} on={post.liked}
          onClick={() => flip("like", "liked", "like_count")} />
        <Action icon="comment" label={s.comment} on={undefined} expanded={comments !== null}
          onClick={toggleComments} />
        <Action icon="repost" label={s.repost} count={post.repost_count} on={post.reposted}
          onClick={() => flip("repost", "reposted", "repost_count")} />
        <Action icon="send" label={s.send} on={undefined} onClick={share} />
        <Action icon="save" label={post.saved ? s.saved : s.save} on={post.saved}
          onClick={() => flip("bookmark", "saved", null)} />
      </div>

      {(liked || post.comment_count > 0) && (
        <div className="post-stats">
          {liked ? (
            <span className="likedby">
              <span className="thumbdot"><Icon name="like" size={12} filled /></span>
              <span dir="auto">{liked}</span>
            </span>
          ) : <span />}
          {post.comment_count > 0 && (
            <button type="button" className="link muted-link" onClick={toggleComments}>
              {s.commentsN.replace("{n}", post.comment_count)}
            </button>
          )}
        </div>
      )}

      {note && <p className="muted small" role="status">{note}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {comments && (
        <div className="comments">
          {comments.length === 0 && <p className="muted small">{s.noComments}</p>}
          {comments.map((c) => (
            <div className="comment" key={c.id}>
              <button type="button" className="plain" onClick={() => onOpenProfile(c.author.id)} aria-label={c.author.name}>
                <Avatar person={c.author} size={34} />
              </button>
              <div className="comment-body">
                <button type="button" className="link" onClick={() => onOpenProfile(c.author.id)} dir="auto">
                  {c.author.name}
                </button>
                <VerifiedMark on={c.author.verified} label={s.verified} />
                <span className="muted small"> · {timeAgo(c.created_at, locale)}</span>
                <p dir="auto">{c.body}</p>
                {c.mine && (
                  <button type="button" className="ghost small-btn" onClick={() => removeComment(c)}>
                    {s.deleteLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
          <form className="comment-form" onSubmit={sendComment}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={s.writeComment}
              aria-label={s.writeComment} maxLength={3000} dir="auto" />
            <button disabled={!text.trim()}>{s.send}</button>
          </form>
        </div>
      )}
    </article>
  );
}