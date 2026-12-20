import { useEffect, useRef, useState } from "react";
import {
  deleteConversation, getAssistantStatus, getConversation, getConversations, sendChat,
} from "./api.js";
import { useI18n } from "./i18n.jsx";

export const NAV_LABEL = { en: "Assistant", ar: "المساعد" };

const TEXT = {
  en: {
    title: "Assistant",
    lead: "Ask anything, or ask about your tasks and deals. Your chats are saved.",
    placeholder: "Ask something…",
    send: "Send",
    thinking: "Thinking…",
    you: "You",
    assistant: "Assistant",
    tryAsking: "Try asking",
    history: "Saved chats",
    newChat: "New chat",
    noChats: "No saved chats yet.",
    deleteChat: "Delete chat",
    confirmDelete: "Delete this chat?",
    offline: "The local AI isn't reachable. Start Ollama or LM Studio, then reload this page.",
    modelMissing: "The model “{model}” wasn't found. Check the LOCAL_AI_MODEL setting.",
    suggestions: [
      "What should I work on first?",
      "Which tasks are overdue?",
      "Write a short, polite follow-up email to a customer.",
    ],
  },
  ar: {
    title: "المساعد",
    lead: "اسأل عن أي شيء، أو عن مهامك وصفقاتك. محادثاتك محفوظة.",
    placeholder: "اسأل عن أي شيء…",
    send: "إرسال",
    thinking: "جارٍ التفكير…",
    you: "أنت",
    assistant: "المساعد",
    tryAsking: "جرّب أن تسأل",
    history: "المحادثات المحفوظة",
    newChat: "محادثة جديدة",
    noChats: "لا توجد محادثات محفوظة بعد.",
    deleteChat: "حذف المحادثة",
    confirmDelete: "هل تريد حذف هذه المحادثة؟",
    offline: "تعذّر الوصول إلى الذكاء الاصطناعي المحلي. شغّل Ollama أو LM Studio ثم أعد تحميل الصفحة.",
    modelMissing: "لم يتم العثور على النموذج «{model}». راجع إعداد LOCAL_AI_MODEL.",
    suggestions: [
      "ما الذي يجب أن أبدأ به أولًا؟",
      "ما المهام المتأخرة؟",
      "اكتب رسالة متابعة قصيرة ومهذبة لعميل.",
    ],
  },
};

export default function Assistant() {
  const { lang, formatDate } = useI18n();
  const s = TEXT[lang] || TEXT.en;

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const endRef = useRef(null);

  const openConversation = async (id) => {
    try {
      const data = await getConversation(id);
      setActiveId(id);
      setMessages(data.messages);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setError("");
  };

  useEffect(() => {
    getAssistantStatus()
      .then(setStatus)
      .catch(() => setStatus({ online: false }));
    getConversations()
      .then((list) => {
        setConversations(list);
        if (list.length) openConversation(list[0].id);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    const before = messages;
    setMessages([...before, { role: "user", content }]);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const { reply, conversation } = await sendChat(content, activeId, lang);
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      setActiveId(conversation.id);
      setConversations((list) => [
        conversation,
        ...list.filter((c) => c.id !== conversation.id),
      ]);
    } catch (err) {
      setMessages(before);
      setInput(content);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    send(input);
  };

  const remove = async (c) => {
    if (!window.confirm(s.confirmDelete)) return;
    try {
      await deleteConversation(c.id);
      setConversations((list) => list.filter((x) => x.id !== c.id));
      if (c.id === activeId) newChat();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="home wide">
      <h1>{s.title}</h1>
      <p className="muted">{s.lead}</p>

      {status && !status.online && <p className="notice" role="alert">{s.offline}</p>}
      {status && status.online && !status.model_found && (
        <p className="notice" role="alert">{s.modelMissing.replace("{model}", status.model)}</p>
      )}

      <div className="assistant-layout">
        <aside className="chat-side" aria-label={s.history}>
          <button type="button" onClick={newChat} disabled={busy}>{s.newChat}</button>
          {conversations.length === 0 ? (
            <p className="muted small">{s.noChats}</p>
          ) : (
            <ul className="chat-list">
              {conversations.map((c) => (
                <li key={c.id} className={c.id === activeId ? "chat-item active" : "chat-item"}>
                  <button
                    type="button"
                    className="chat-open"
                    onClick={() => openConversation(c.id)}
                    disabled={busy}
                  >
                    <span className="chat-title" dir="auto">{c.title}</span>
                    <span className="muted small">{formatDate(c.updated_at)}</span>
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => remove(c)}
                    disabled={busy}
                    aria-label={`${s.deleteChat}: ${c.title}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className="chat">
          <div className="chat-log" role="log" aria-live="polite">
            {messages.length === 0 && (
              <div>
                <p className="muted small">{s.tryAsking}</p>
                <div className="chips">
                  {s.suggestions.map((q) => (
                    <button key={q} type="button" className="chip" onClick={() => send(q)}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={m.id ?? `new-${i}`} className={`msg ${m.role}`}>
                <span className="who">{m.role === "user" ? s.you : s.assistant}</span>
                <p dir="auto">{m.content}</p>
              </div>
            ))}

            {busy && <p className="muted">{s.thinking}</p>}
            <div ref={endRef} />
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <form className="chat-form" onSubmit={submit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={s.placeholder}
              aria-label={s.placeholder}
              maxLength={2000}
              dir="auto"
            />
            <button disabled={busy || !input.trim()}>{s.send}</button>
          </form>
        </div>
      </div>
    </main>
  );
}