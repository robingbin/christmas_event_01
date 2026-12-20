/* Christmas decorations for the public display. They never take clicks and move with CSS only. */

function Reindeer({ x, lead, delay }) {
  return (
    <g transform={`translate(${x} 22)`}>
      <g className="reindeer-run" style={{ animationDelay: delay }}>
        <g fill="none" stroke="#6B4220" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
          <path className="reindeer-leg-back" d="M30 60 L18 72 L8 70" style={{ animationDelay: delay }} />
          <path className="reindeer-leg-front" d="M66 62 L78 72 L90 66" style={{ animationDelay: delay }} />
        </g>
        <path d="M24 50 q-9 -7 -8 3 q4 5 9 3z" fill="#F5E6D0" />
        <ellipse cx="48" cy="54" rx="26" ry="12.5" fill="#A0672F" />
        <path d="M64 52 L80 28" stroke="#A0672F" strokeWidth="13" strokeLinecap="round" />
        <g fill="none" stroke="#8A5626" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
          <path className="reindeer-leg-back" d="M36 62 L28 78 L17 80" style={{ animationDelay: delay }} />
          <path className="reindeer-leg-front" d="M62 63 L74 78 L87 76" style={{ animationDelay: delay }} />
        </g>
        <path d="M80 18 C76 8 78 0 86 -6 M78 8 L70 1 M79 3 L88 2 M84 18 C86 10 91 5 98 3 M87 10 L86 4" fill="none" stroke="#F0D9A8" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="73" cy="20" rx="7" ry="3.2" transform="rotate(20 73 20)" fill="#8A5626" />
        <ellipse cx="89" cy="25" rx="12" ry="7.5" transform="rotate(16 89 25)" fill="#A0672F" />
        <circle cx="88" cy="22" r="1.8" fill="#1B120A" />
        {lead && <circle className="rudolph-glow" cx="101" cy="28" r="8" fill="#FF3B30" opacity="0.35" />}
        <circle cx="101" cy="28" r={lead ? 4.2 : 3} fill={lead ? "#FF3B30" : "#2B1A0D"} />
        <path d="M66 38 Q74 46 82 42" fill="none" stroke="#D32F2F" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M52 42 Q46 54 53 66" fill="none" stroke="#D32F2F" strokeWidth="4.5" />
        <circle cx="74" cy="46" r="3" fill="#FFD54F" />
      </g>
    </g>
  );
}

export function SantaSleigh({ className = "" }) {
  return (
    <svg viewBox="0 0 470 124" className={className} aria-hidden="true" focusable="false">
      {/* Reins */}
      <path d="M104 50 Q170 66 206 70 M206 70 H410" fill="none" stroke="#FFD54F" strokeWidth="2" />
      <Reindeer x={130} delay="0s" />
      <Reindeer x={240} delay="-0.22s" />
      <Reindeer x={350} delay="-0.44s" lead />

      {/* Sack and presents */}
      <rect x="20" y="22" width="18" height="18" rx="2" fill="#1E88E5" transform="rotate(-14 29 31)" />
      <path d="M27 21 l4 19 M19 33 l19 -5" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M22 72 C12 44 30 30 46 32 C64 30 70 52 64 74Z" fill="#8D6E3F" />
      <path d="M36 35 q10 6 20 -1" fill="none" stroke="#FFD54F" strokeWidth="3" strokeLinecap="round" />

      {/* Santa */}
      <path d="M64 80 C60 50 68 38 80 38 C94 38 102 54 100 80Z" fill="#D32F2F" />
      <path d="M82 50 L104 52" stroke="#E53935" strokeWidth="10" strokeLinecap="round" />
      <circle cx="107" cy="52" r="5.5" fill="#FFFFFF" />
      <g className="santa-wave">
        <path d="M72 50 L56 28" stroke="#C62828" strokeWidth="10" strokeLinecap="round" />
        <path d="M59 32 L55 26" stroke="#FFFFFF" strokeWidth="11" />
        <circle cx="53" cy="21" r="5.5" fill="#2E7D32" />
      </g>
      <circle cx="84" cy="27" r="11" fill="#F6C7A4" />
      <path d="M74 27 C72 46 84 50 90 46 C97 42 97 34 95 29 C90 33 80 33 74 27Z" fill="#FFFFFF" />
      <circle cx="88" cy="24" r="1.6" fill="#222222" />
      <circle cx="95" cy="28" r="2.6" fill="#EF9A86" />
      <path d="M72 20 C72 4 84 0 92 14 L96 18Z" fill="#D32F2F" />
      <path d="M76 8 Q64 4 62 16" fill="none" stroke="#D32F2F" strokeWidth="7" strokeLinecap="round" />
      <circle cx="61" cy="19" r="5" fill="#FFFFFF" />
      <path d="M72 20 L97 19" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />

      {/* Sleigh */}
      <path d="M10 56 C2 36 22 32 26 46 C30 62 44 66 66 66 H92 C108 66 114 54 110 42 C126 48 126 70 114 82 C108 90 100 92 88 92 H40 C20 92 14 72 10 56Z" fill="#B71C1C" stroke="#FFD54F" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 78 q8 -8 16 0 t16 0 t16 0 t16 0" fill="none" stroke="#FFD54F" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M42 92 L38 108 M90 92 L94 108 M18 108 H108 C124 108 132 98 124 90" fill="none" stroke="#FFD54F" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Santa crosses the strip he is placed in every 35 seconds, behind its text. */
export function SleighRide() {
  return (
    <div className="sleigh-ride" data-testid="sleigh-ride">
      <SantaSleigh />
    </div>
  );
}

const BULBS = ["#FF5252", "#FFD54F", "#4CAF50", "#42A5F5"];

/** A row of blinking bulbs hanging under the title. */
export function StringLights() {
  return (
    <div className="string-lights" aria-hidden="true" data-testid="string-lights">
      {Array.from({ length: 32 }, (_, i) => (
        <span key={i} style={{ "--bulb": BULBS[i % 4], animationDelay: `${(i % 4) * -0.6}s` }} />
      ))}
    </div>
  );
}
