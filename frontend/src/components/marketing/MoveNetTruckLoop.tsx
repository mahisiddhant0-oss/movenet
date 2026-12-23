type MoveNetTruckLoopProps = {
  className?: string;
};

/** A lightweight, original SVG loop — no third-party animation asset required. */
export const MoveNetTruckLoop = ({ className = "" }: MoveNetTruckLoopProps) => {
  return (
    <div
      aria-label="An animated MoveNet truck travelling between pickup and delivery points"
      className={`movenet-truck-scene ${className}`}
      role="img"
    >
      <div className="movenet-truck-scene__heading">
        <div>
          <p className="movenet-truck-scene__eyebrow">Live route concept</p>
          <h2>Move smarter, mile by mile.</h2>
        </div>
        <span className="movenet-truck-scene__status"><i /> On route</span>
      </div>

      <svg
        aria-hidden="true"
        className="movenet-truck-scene__svg"
        viewBox="0 0 640 360"
      >
        <defs>
          <linearGradient id="movenet-sky" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#fff7f2" />
            <stop offset="1" stopColor="#ffe3d4" />
          </linearGradient>
          <linearGradient id="movenet-truck-cab" x1="0" x2="1">
            <stop offset="0" stopColor="#f15a24" />
            <stop offset="1" stopColor="#ff874c" />
          </linearGradient>
          <filter id="movenet-shadow" x="-25%" y="-30%" width="150%" height="170%">
            <feDropShadow dx="0" dy="11" floodColor="#101827" floodOpacity=".16" stdDeviation="8" />
          </filter>
        </defs>

        <rect fill="url(#movenet-sky)" height="360" rx="22" width="640" />
        <circle cx="542" cy="76" fill="#ffd2a4" r="34" />
        <g fill="#d5ebe2" opacity=".85">
          <path d="M0 183c34-45 72-47 110-2 31-61 86-72 132 5 49-71 105-70 153-5 42-41 91-39 127 4 40-35 80-30 118 7v75H0z" />
        </g>
        <g fill="#a8c9bd">
          <path d="M0 221c58-35 109-32 159 3 63-50 133-50 194 5 61-44 127-42 187 2 39-31 76-31 100-4v86H0z" />
        </g>

        <g className="movenet-truck-scene__city" fill="#21334c" opacity=".16">
          <rect height="48" rx="3" width="30" x="62" y="138" />
          <rect height="72" rx="3" width="42" x="98" y="114" />
          <rect height="41" rx="3" width="28" x="147" y="145" />
          <rect height="61" rx="3" width="38" x="464" y="125" />
          <rect height="85" rx="3" width="45" x="510" y="101" />
          <rect height="52" rx="3" width="34" x="562" y="134" />
        </g>

        <path d="M0 248H640V360H0z" fill="#101827" />
        <path className="movenet-truck-scene__road-dashes" d="M-40 304H680" fill="none" stroke="#fff0e8" strokeDasharray="32 24" strokeLinecap="round" strokeWidth="5" />
        <path d="M0 252H640" fill="none" stroke="#f15a24" strokeOpacity=".5" strokeWidth="3" />

        <g className="movenet-truck-scene__pickup">
          <circle cx="84" cy="211" fill="#fff" r="18" />
          <path d="M84 199a10 10 0 0 0-10 10c0 8 10 15 10 15s10-7 10-15a10 10 0 0 0-10-10Z" fill="#f15a24" />
          <circle cx="84" cy="209" fill="#fff" r="3" />
          <text fill="#101827" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="700" x="54" y="243">PICKUP</text>
        </g>
        <g className="movenet-truck-scene__delivery">
          <circle cx="552" cy="211" fill="#fff" r="18" />
          <path d="M552 199a10 10 0 0 0-10 10c0 8 10 15 10 15s10-7 10-15a10 10 0 0 0-10-10Z" fill="#168a55" />
          <circle cx="552" cy="209" fill="#fff" r="3" />
          <text fill="#101827" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="700" x="520" y="243">DELIVERY</text>
        </g>

        <g className="movenet-truck-scene__truck" filter="url(#movenet-shadow)">
          <ellipse cx="303" cy="309" fill="#040811" opacity=".25" rx="146" ry="10" />
          {/* Cargo body — high-sided, canvas-covered freight container. */}
          <path d="M112 198h232c8 0 14 6 14 14v74H98v-74c0-8 6-14 14-14Z" fill="#f7f9fb" />
          <path d="M112 198h232c8 0 14 6 14 14v14H98v-14c0-8 6-14 14-14Z" fill="#101827" />
          <path d="M111 227h234v53H111z" fill="#e8edf2" />
          <path d="M124 230v48M158 230v48M192 230v48M226 230v48M260 230v48M294 230v48M328 230v48" fill="none" stroke="#c4ced9" strokeWidth="3" />
          <rect fill="#f15a24" height="10" rx="5" width="92" x="174" y="241" />
          <text fill="#fff" fontFamily="Inter, sans-serif" fontSize="12" fontWeight="800" letterSpacing="2" x="187" y="254">MOVENET</text>
          <path d="M98 276h268v15H98z" fill="#101827" />
          <path d="M357 226h55c8 0 15 5 18 12l20 49H351v-47c0-8 6-14 6-14Z" fill="url(#movenet-truck-cab)" />
          <path d="M369 235h34c5 0 9 3 11 8l8 22h-53v-30Z" fill="#c7eaf2" />
          <path d="M404 235h9c6 0 10 4 12 9l7 21h-22l-6-30Z" fill="#9fd7e5" />
          <path d="M351 270h99v17H351z" fill="#101827" />
          <path d="M432 256h10" fill="none" stroke="#fff7e9" strokeLinecap="round" strokeWidth="5" />
          <path d="M441 274h9" fill="none" stroke="#fff0e8" strokeLinecap="round" strokeWidth="5" />
          <path d="M102 286h354" fill="none" stroke="#5e6c7e" strokeLinecap="round" strokeWidth="5" />
          <path d="M91 287h373" fill="none" stroke="#d7dde5" strokeLinecap="round" strokeWidth="5" />
          <path d="M103 291h11M449 291h12" fill="none" stroke="#f15a24" strokeLinecap="round" strokeWidth="5" />
          <g transform="translate(159 292)">
            <g className="movenet-truck-scene__wheel">
              <circle fill="#101827" r="23" />
              <circle fill="#526277" r="13" />
              <circle fill="#f5f7fa" r="5" />
              <path d="M0-11V11M-11 0H11M-8-8 8 8M8-8-8 8" stroke="#eef2f6" strokeWidth="2" />
            </g>
          </g>
          <g transform="translate(383 292)">
            <g className="movenet-truck-scene__wheel">
              <circle fill="#101827" r="23" />
              <circle fill="#526277" r="13" />
              <circle fill="#f5f7fa" r="5" />
              <path d="M0-11V11M-11 0H11M-8-8 8 8M8-8-8 8" stroke="#eef2f6" strokeWidth="2" />
            </g>
          </g>
          <rect fill="#f15a24" height="7" rx="3.5" width="11" x="101" y="267" />
        </g>
      </svg>

      <p className="movenet-truck-scene__caption">
        Matching cargo with capacity, before the return journey goes empty.
      </p>
    </div>
  );
};
