import React from 'react';

/** Regalo dibujado en SVG: caja roja, cinta verde ribeteada de dorado y lazo. */
export default function GiftBox() {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="xmasBox" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4d5e" />
          <stop offset="1" stopColor="#b3122a" />
        </linearGradient>
        <linearGradient id="xmasLid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6b78" />
          <stop offset="1" stopColor="#d01f37" />
        </linearGradient>
        <linearGradient id="xmasGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="0.5" stopColor="#f5c542" />
          <stop offset="1" stopColor="#c8901a" />
        </linearGradient>
      </defs>
      {/* caja y tapa */}
      <rect x="10" y="28" width="44" height="30" rx="3" fill="url(#xmasBox)" />
      <rect x="7" y="20" width="50" height="11" rx="3" fill="url(#xmasLid)" />
      {/* cinta vertical: dorado, verde */}
      <rect x="27" y="20" width="10" height="38" fill="url(#xmasGold)" />
      <rect x="28.6" y="20" width="6.8" height="38" fill="#1f9d55" />
      {/* cinta horizontal en la caja */}
      <rect x="10" y="39" width="44" height="8" fill="url(#xmasGold)" />
      <rect x="10" y="40.4" width="44" height="5.2" fill="#1f9d55" />
      <rect x="28.6" y="39" width="6.8" height="8" fill="#178a49" />
      {/* lazo */}
      <path d="M32 20 C24 8, 12 10, 17 17 C19 20, 26 20, 32 20 Z" fill="#1f9d55" stroke="url(#xmasGold)" strokeWidth="1.6" />
      <path d="M32 20 C40 8, 52 10, 47 17 C45 20, 38 20, 32 20 Z" fill="#1f9d55" stroke="url(#xmasGold)" strokeWidth="1.6" />
      <circle cx="32" cy="19.5" r="3.6" fill="url(#xmasGold)" />
      {/* brillo */}
      <rect x="13" y="31" width="4" height="12" rx="2" fill="#fff" opacity="0.25" />
    </svg>
  );
}
