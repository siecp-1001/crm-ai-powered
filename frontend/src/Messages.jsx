import { useCallback, useEffect, useRef, useState } from "react";
import {
  blockUser, deleteChatMessage, getChats, getChatThread, markChatRead, sendChatMessage, unblockUser,
} from "./api.js";
import Avatar, { VerifiedMark } from "./Avatar.jsx";
import Icon from "./Icon.jsx";
import { useI18n } from "./i18n.jsx";
import { useM } from "./moreText.js";
import { timeAgo } from "./socialText.js";

const OK_EXT = /\.(jpe?g|png|webp|pdf|docx|xlsx)$/i;
const clock = (iso, locale) =>
  new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

function Bubble({ msg, readUpto, onDelete, m, locale }) {
  const seen = msg.mine && (msg.read || msg.id <= readUpto);
  return (
    <div className={msg.mine ? "msg-row mine" : "msg-row"}>
      <div className="bubble">
        {msg.attachment && msg.attachment_kind === "image" && (
          <a href={msg.attachment} target="_blank" rel="noopener noreferrer">
            <img className="chat-img" src={msg.attachment} alt={msg.attachment_name || m.photoMsg} loading="lazy" />
          </a>
        )}
        {msg.attachment && msg.attachment_kind === "file" && (
          <a className="chat-file" href={msg.attachment} target="_blank" rel="noopener noreferrer">
            <span className="ext">{(msg.attachment_name.split(".").pop() || "FILE").toUpperCase()}</span>
            <span dir="auto">{msg.attachment_name}</span>
          </a>
        )}
        {msg.body && <span dir="auto">{msg.body}</span>}
      </div>
      <div className="msg-meta">
        <span>{clock(msg.created_at, locale)}</span>
        {msg.mine && <span>{seen ? m.seen : m.sent}</span>}
        {msg.mine && (
          <button type="button" className="chat-del" onClick={() => onDelete(msg)} aria-label={m.deleteMsg}>
            {m.deleteMsg}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Messages({ startWith, onOpenProfile, onUnread }) {
  const m = useM();
  const { locale } = useI18n();
  const [chats, setChats] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState(startWith || null);
  const [peer, setPeer] = useState(null);
  const [state, setState] = useState({ blocked: false, byMe: false });
  const [messages, setMessages] = useState([]);
  const [readUpto, setReadUpto] = useState(0);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const logRef = useRef(null);
  const formRef = useRef(null);
  const fileRef = useRef(null);
  const menuRef = useRef(null);
  const stick = useRef(true);
  const lastIdRef = useRef(0);

  lastIdRef.current = messages.length ? messages[messages.length - 1].id : 0;

  const refreshChats = useCallback(async () => {
    try {
      const r = await getChats();
      setChats(r);
      if (onUnread) onUnread(r.reduce((n, c) => n + c.unread, 0));
    } catch (e) {
      setError(e.message);
    } finally {
      setListLoading(false);
    }
  }, [onUnread]);

  useEffect(() => {
    refreshChats();
    const id = setInterval(() => {
      if (!document.hidden) refreshChats();
    }, 10000);
    return () => clearInterval(id);
  }, [refreshChats]);

  // open a conversation
  useEffect(() => {
    if (!active) {
      setPeer(null);
      setMessages([]);
      return undefined;
    }
    let alive = true;
    setLoadingRoom(true);
    setPeer(null);
    setMessages([]);
    setError("");
    setText("");
    setFile(null);
    getChatThread(active)
      .then((r) => {
        if (!alive) return;
        setPeer(r.user);
        setState({ blocked: r.blocked, byMe: r.blocked_by_me });
        setMessages(r.messages);
        setReadUpto(r.peer_read_upto);
        stick.current = true;
        if (r.messages.some((x) => !x.mine && !x.read)) {
          markChatRead(active).then(refreshChats).catch(() => {});
        }
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoadingRoom(false));
    return () => {
      alive = false;
    };
  }, [active, refreshChats]);

  // new messages arrive by polling every 4 seconds
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(async () => {
      if (document.hidden) return;
      try {
        const r = await getChatThread(active, lastIdRef.current);
        setReadUpto(r.peer_read_upto);
        if (r.messages.length) {
          setMessages((cur) => {
            const have = new Set(cur.map((x) => x.id));
            return [...cur, ...r.messages.filter((x) => !have.has(x.id))];
          });
          if (r.messages.some((x) => !x.mine)) {
            await markChatRead(active);
            refreshChats();
          }
        }
      } catch {
        /* a failed poll is retried on the next tick */
      }
    }, 4000);
    return () => clearInterval(id);
  }, [active, refreshChats]);

  useEffect(() => {
    const el = logRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, peer]);

  useEffect(() => {
    if (!menu) return undefined;
    const down = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
    };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [menu]);

  const onScroll = () => {
    const el = logRef.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!OK_EXT.test(f.name)) {
      setError(m.fileType);
      e.target.value = "";
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError(m.fileTooBig);
      e.target.value = "";
      return;
    }
    setError("");
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if ((!body && !file) || busy) return;
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("body", body);
      if (file) fd.append("file", file);
      const sent = await sendChatMessage(active, fd);
      stick.current = true;
      setMessages((cur) => (cur.some((x) => x.id === sent.id) ? cur : [...cur, sent]));
      setText("");
      clearFile();
      refreshChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const remove = async (msg) => {
    if (!window.confirm(m.confirmDeleteMsg)) return;
    try {
      await deleteChatMessage(msg.id);
      setMessages((cur) => cur.filter((x) => x.id !== msg.id));
      refreshChats();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleBlock = async () => {
    setMenu(false);
    if (!state.byMe && !window.confirm(m.confirmBlock)) return;
    try {
      await (state.byMe ? unblockUser(active) : blockUser(active));
      const r = await getChatThread(active, lastIdRef.current);
      setState({ blocked: r.blocked, byMe: r.blocked_by_me });
    } catch (err) {
      setError(err.message);
    }
  };

  const needle = filter.trim().toLowerCase();
  const shown = chats.filter((c) => c.user.name.toLowerCase().includes(needle));

  const previewOf = (c) => {
    const l = c.last;
    const base = l.attachment_kind === "image" ? m.photoMsg : l.attachment_kind === "file" ? m.fileMsg : l.body;
    return (l.mine ? m.youPrefix : "") + base;
  };

  return (
    <div className="chat-wrap">
      <div className={active ? "chat-shell has-room" : "chat-shell"}>
        <aside className="chat-list" aria-label={m.convos}>
          <div className="chat-list-head">
            <h1>{m.messagesTitle}</h1>
            <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)}
              placeholder={m.searchChats} aria-label={m.searchChats} />
          </div>
          <div className="chat-rows">
            {listLoading && <p className="muted small pad">{m.loading}</p>}
            {!listLoading && shown.length === 0 && <p className="muted small pad">{m.noChats}</p>}
            {shown.map((c) => (
              <button key={c.user.id} type="button"
                className={c.user.id === active ? "chat-row on" : "chat-row"}
                onClick={() => setActive(c.user.id)}>
                <Avatar person={c.user} size={46} />
                <span className="chat-row-text">
                  <b dir="auto">{c.user.name}<VerifiedMark on={c.user.verified} label={m.verified} /></b>
                  <span className="muted small preview" dir="auto">{previewOf(c)}</span>
                </span>
                <span className="chat-row-side">
                  <span className="muted small">{timeAgo(c.last.created_at, locale)}</span>
                  {c.unread > 0 && <span className="chat-unread">{c.unread}</span>}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="chat-room">
          {!active && <p className="chat-empty">{m.pickChat}</p>}
          {active && (
            <>
              <div className="chat-head">
                <button type="button" className="ghost chat-back-btn rv-ibtn-lite"
                  onClick={() => setActive(null)} aria-label={m.convos}>
                  <Icon name="arrow" size={18} />
                </button>
                {peer && (
                  <div className="who">
                    <button type="button" className="plain" onClick={() => onOpenProfile(peer.id)} aria-label={peer.name}>
                      <Avatar person={peer} size={42} />
                    </button>
                    <b dir="auto">{peer.name}<VerifiedMark on={peer.verified} label={m.verified} /></b>
                  </div>
                )}
                {peer && (
                  <div className="menu-wrap" ref={menuRef}>
                    <button type="button" className="dots" aria-label={m.menu} aria-haspopup="menu"
                      aria-expanded={menu} onClick={() => setMenu(!menu)}>
                      <Icon name="vdots" size={20} />
                    </button>
                    {menu && (
                      <div className="ddmenu" role="menu">
                        <button type="button" role="menuitem" onClick={() => onOpenProfile(peer.id)}>{m.viewProfile}</button>
                        <button type="button" role="menuitem" className={state.byMe ? "" : "danger"} onClick={toggleBlock}>
                          {state.byMe ? m.unblockPerson : m.blockPerson}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="chat-log" ref={logRef} onScroll={onScroll} role="log" aria-live="polite">
                {loadingRoom && <p className="muted small">{m.loading}</p>}
                {messages.map((msg) => (
                  <Bubble key={msg.id} msg={msg} readUpto={readUpto} onDelete={remove} m={m} locale={locale} />
                ))}
              </div>

              {error && <p className="error" role="alert" style={{ padding: "0 14px" }}>{error}</p>}

              {state.blocked ? (
                <p className="chat-note">{state.byMe ? m.blockedByYou : m.blockedMe}</p>
              ) : (
                <>
                  {file && (
                    <div className="chat-file-chip">
                      <span dir="auto">{file.name}</span>
                      <button type="button" className="ghost small-btn" onClick={clearFile}>{m.removeFile}</button>
                    </div>
                  )}
                  <form className="chat-compose" ref={formRef} onSubmit={submit}>
                    <input ref={fileRef} type="file" hidden onChange={pick}
                      accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx" aria-label={m.attachFile} />
                    <button type="button" className="ghost rv-ibtn-lite" aria-label={m.attachFile}
                      onClick={() => fileRef.current?.click()}>
                      <Icon name="image" size={20} />
                    </button>
                    <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
                      placeholder={m.writeMessage} aria-label={m.writeMessage} rows={1} maxLength={5000} dir="auto" />
                    <button disabled={busy || (!text.trim() && !file)} aria-label={m.send}>
                      <Icon name="send" size={20} />
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}