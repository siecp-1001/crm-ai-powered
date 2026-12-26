import { useI18n } from "./i18n.jsx";

export default function Avatar({ person, size = 44 }) {
  const { lang } = useI18n();
  const name = person?.name || "?";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const open = person?.kind !== "company" && person?.open_to_work && size >= 36;
  const cls = ["avatar", person?.kind === "company" ? "square" : "", open ? "frame-open" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={cls} style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }} aria-hidden="true">
      {person?.avatar ? <img src={person.avatar} alt="" /> : initials}
      {open && <span className="frameword">{lang === "ar" ? "يبحث عن عمل" : "OPEN TO WORK"}</span>}
    </span>
  );
}

export function VerifiedMark({ on, label }) {
  if (!on) return null;
  return (
    <svg className="verified" viewBox="0 0 24 24" role="img" aria-label={label}>
      <path fill="#1673e6" d="M12.00 0.70 L14.59 2.34 L17.65 2.21 L19.07 4.93 L21.79 6.35 L21.66 9.41 L23.30 12.00 L21.66 14.59 L21.79 17.65 L19.07 19.07 L17.65 21.79 L14.59 21.66 L12.00 23.30 L9.41 21.66 L6.35 21.79 L4.93 19.07 L2.21 17.65 L2.34 14.59 L0.70 12.00 L2.34 9.41 L2.21 6.35 L4.93 4.93 L6.35 2.21 L9.41 2.34Z" />
      <path fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m7 12 3 3 7-7" />
    </svg>
  );
}