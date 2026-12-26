import { useId, useState } from "react";

export function LogoMark({ size = 38 }) {
  const [broken, setBroken] = useState(false);
  const gid = useId();
  return (
    <span className="rv-logo-mark" style={{ width: size, height: size }}>
      {!broken ? (
        <img src="/logo.png" alt="" width={size} height={size} onError={() => setBroken(true)} />
      ) : (
        <svg viewBox="0 0 64 64" width={size * 0.72} height={size * 0.72} aria-hidden="true">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5b2de8" />
              <stop offset="1" stopColor="#8b3bff" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${gid})`}
            fillRule="evenodd"
            d="M14 8h22c10 0 16 5.5 16 14 0 6-3.2 10.4-8.6 12.6L54 56H40L31 38h-5v18H14zM26 18v12h9c4 0 6.5-2 6.5-6S39 18 35 18z"
          />
        </svg>
      )}
    </span>
  );
}