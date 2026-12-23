import poster from "@/assets/event-poster.webp";

/** Drawn artwork for the gate QR screen and the team's phone page. */

const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 397) % 1600, y: (i * 211 + (i % 7) * 31) % 620, r: 0.8 + (i % 4) * 0.45, o: 0.18 + (i % 5) * 0.1,
})).filter((s) => s.x < 480 || s.x > 1120); // none behind the text

/** Night sky, a string of lights along the top and hills along the bottom, each the full width of the screen. */
export function QrBackdrop({ hills = true }) {
  return (
    <div aria-hidden="true" className="qr-backdrop">
      <svg className="qr-stars" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMin slice">
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFE3B0" opacity={s.o} />)}
      </svg>
      <div className="qr-lights" />
      {hills && (
        <svg className="qr-hills" viewBox="0 0 1600 200" preserveAspectRatio="none">
          <path d="M0 90 C220 20 420 40 640 80 S1080 130 1300 60 S1530 40 1600 60 V200 H0Z" fill="#5A1015" />
          <path d="M0 130 C260 90 520 104 800 112 S1340 150 1600 106 V200 H0Z" fill="#420A0F" />
        </svg>
      )}
    </div>
  );
}

/** The event poster, always shown whole */
export function QrPoster() {
  return (
    <img src={poster} width="1600" height="800" className="qr-poster"
      alt="சொத்தவிளை C.S.I. திருச்சபை - 5வது ஆண்டு மாபெரும் களியல் கோலாட்டம் மற்றும் வானத்தின் கீதங்கள் 2026" />
  );
}
