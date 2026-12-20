import { useEffect, useLayoutEffect, useState, useRef } from "react";
import api from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { unlockSound, playChime } from "@/lib/chime";
import LiveBadge from "@/components/LiveBadge";
import SnowLayer from "@/components/SnowLayer";
import { SantaSleigh, SleighRide, StringLights } from "@/components/ChristmasFun";
import { Users, Hourglass, CheckCircle2, Clock, Star, PartyPopper, Sparkles, Megaphone, Volume2, VolumeX, Maximize } from "lucide-react";

/* ================= Palette ================= */
const C = {
  primaryGreen: "#0B2E1A",
  secondaryGreen: "#14532D",
  red: "#B71C1C",
  darkRed: "#8E1414",
  royalBlue: "#0D47A1",
  gold: "#D4AF37",
  warmGold: "#FFD54F",
  white: "#FFFFFF",
  text: "#F8F8F8",
  border: "rgba(255,215,0,0.4)",
};

/* ================= Live Clock ================= */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* ================= Title Banner ================= */
function TitleBanner({ title, logo }) {
  // Split so first line = dark green, remaining lines = red subtitle
  const lines = (title || "").split("\n").filter(Boolean);
  const primary = lines[0] || title || "";
  // Keep an ending like "- 2026" attached to the word before it
  const subtitle = lines.slice(1).join(" ").trim().replace(/\s+([-–])\s+(\S+)$/, "\u00a0$1\u00a0$2");

  return (
    <div className="flex justify-center px-4 tv:px-0">
      <div
        className="title-banner relative rounded-[30px] px-6 md:px-12 py-4 md:py-6 tv:py-[1.1vh] tv:px-[max(13vw,225px)] text-center max-w-5xl tv:max-w-none tv:w-full flex items-center justify-center gap-4 md:gap-8"
      >
        {logo && (
          <img
            src={logo}
            alt=""
            className="w-14 h-14 md:w-20 md:h-20 tv:w-[9vh] tv:h-[9vh] rounded-full object-cover flex-shrink-0"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
            data-testid="public-logo"
          />
        )}
        <div className="min-w-0">
        <h1
          className="font-extrabold text-balance leading-snug text-2xl md:text-4xl tv:text-[min(3vw,5.2vh)] tv:leading-snug"
          style={{
            fontFamily: '"Noto Serif Tamil", "Playfair Display", serif',
            color: C.primaryGreen,
          }}
          data-testid="public-event-title"
        >
          {primary}
        </h1>
        {subtitle && (
          <p
            className="font-bold text-balance mt-1 text-lg md:text-2xl tv:text-[min(2.1vw,3.6vh)] leading-snug tv:leading-snug"
            style={{
              fontFamily: '"Baloo Thambi 2", "Noto Sans Tamil", sans-serif',
              color: C.red,
            }}
          >
            {subtitle}
          </p>
        )}
        </div>
        <StringLights />
      </div>
    </div>
  );
}

/* ================= Fit: shrinks its content only when it is too tall ================= */
function Fit({ className, children }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const fit = useRef(() => {
    const box = outer.current;
    if (!box) return;
    let zoom = 1;
    inner.current.style.zoom = zoom;
    while (box.scrollHeight > box.clientHeight && zoom > 0.4) {
      zoom -= 0.04;
      inner.current.style.zoom = zoom;
    }
  });
  useLayoutEffect(() => fit.current()); // after every change of team
  useEffect(() => {
    const ro = new ResizeObserver(() => fit.current());
    ro.observe(outer.current);
    document.fonts?.ready.then(() => fit.current());
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className={`flex flex-col overflow-hidden ${className}`}>
      <div ref={inner} className="my-auto w-full">{children}</div>
    </div>
  );
}

/* ================= Now Performing (big, white, red glow) ================= */
// Long names get smaller letters on the TV, so the category below always stays visible
const churchSize = (name) =>
  name.length > 45 ? "tv:text-[min(1.8vw,3vh)]" : name.length > 24 ? "tv:text-[min(2.2vw,3.8vh)]" : "tv:text-[min(3.2vw,5.6vh)]";
const smallChurchSize = (name) =>
  name.length > 45 ? "tv:text-[min(1.2vw,2vh)]" : name.length > 20 ? "tv:text-[min(1.5vw,2.5vh)]" : "tv:text-[min(1.9vw,3.2vh)]";
const smallCategorySize = (name) => (name.length > 22 ? "tv:text-[min(1.1vw,1.8vh)]" : "tv:text-[min(1.5vw,2.4vh)]");

function NowCard({ reg }) {
  return (
    <div
      className="rounded-[18px] overflow-hidden card-red-glow animate-slide-in bg-white flex-shrink-0 flex flex-col tv:flex-[1.45] tv:min-h-0"
      style={{ border: `3px solid ${C.red}` }}
      data-testid="public-now-performing-card"
    >
      {/* Dark red header */}
      <div
        className="py-3 md:py-4 tv:py-[1.2vh] text-center flex-shrink-0"
        style={{ background: `linear-gradient(180deg, ${C.red} 0%, ${C.darkRed} 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.25em] text-white text-xl md:text-2xl lg:text-3xl tv:text-[min(2.1vw,3.4vh)] tv:leading-tight"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Now Performing
        </h2>
      </div>
      {/* Body */}
      <Fit className="bg-white px-4 md:px-8 lg:px-10 py-6 md:py-9 tv:py-[1vh] text-center md:min-h-[320px] tv:min-h-0 flex-1">
        {reg ? (
          <>
            <div
              className={`font-poppins leading-[0.9] tracking-tight whitespace-nowrap mx-auto max-w-full text-[clamp(2.75rem,16vw,7.5rem)] md:text-[clamp(2.75rem,8.5vw,7.5rem)] ${reg.token.length > 8 ? "tv:text-[min(6.5vw,11vh)]" : "tv:text-[min(9vw,14.5vh)]"}`}
              style={{
                fontWeight: 900,
                color: C.red,
                textShadow: `2px 2px 0 rgba(212,175,55,0.18)`,
              }}
              data-testid="public-now-performing-token"
            >
              {reg.token}
            </div>
            <div
              className={`font-poppins font-extrabold leading-tight mt-4 md:mt-6 tv:mt-[1.4vh] px-2 text-[clamp(1.4rem,2.6vw,2.75rem)] ${churchSize(reg.church_name)}`}
              style={{ overflowWrap: "anywhere", color: C.primaryGreen }}
              data-testid="public-now-performing-church"
              title={reg.church_name}
            >
              {reg.church_name}
            </div>
            <div
              className="font-poppins font-semibold mt-2 tv:mt-[0.6vh] tv:leading-tight truncate px-2 text-[clamp(1.05rem,1.8vw,1.85rem)] tv:text-[min(2.3vw,3.8vh)]"
              style={{ color: C.secondaryGreen }}
              data-testid="public-now-performing-category"
              title={reg.category_name}
            >
              {reg.category_name}
            </div>
          </>
        ) : (
          <div className="text-neutral-500 italic text-2xl tv:text-[min(2.4vw,4vh)] py-8">— Waiting for participant —</div>
        )}
      </Fit>
    </div>
  );
}

/* ================= Next + Upcoming Card ================= */
function NextUpcomingCard({ next, upcoming }) {
  const Row = ({ reg, label, primary }) => (
    <Fit className="flex-1 min-w-0 text-center py-4 md:py-5 tv:py-[0.8vh] px-3 md:px-4">
      <div
        className="font-poppins font-black uppercase tracking-[0.28em] text-xs md:text-sm tv:text-[max(11px,1.5vh)] tv:leading-none mb-2 tv:mb-[0.8vh]"
        style={{ color: primary ? C.red : C.royalBlue, letterSpacing: "0.28em" }}
      >
        {label}
      </div>
      {reg ? (
        <>
          <div
            className={`font-poppins leading-[0.9] tracking-tight whitespace-nowrap mx-auto max-w-full ${primary ? "text-[clamp(2rem,5.5vw,4.5rem)]" : "text-[clamp(1.75rem,4.5vw,3.5rem)]"} ${reg.token.length > 8 ? "tv:text-[min(3.2vw,5.4vh)]" : "tv:text-[min(4.5vw,7vh)]"}`}
            style={{
              fontWeight: 900,
              color: C.secondaryGreen,
            }}
            data-testid={primary ? "public-next-token" : "public-upcoming-token"}
          >
            {reg.token}
          </div>
          <div
            className={`font-poppins font-extrabold mt-2 md:mt-3 tv:mt-[1vh] px-2 ${primary ? "text-[clamp(1.05rem,1.9vw,1.85rem)]" : "text-[clamp(0.95rem,1.6vw,1.5rem)]"} ${smallChurchSize(reg.church_name)}`}
            style={{
              color: C.primaryGreen,
              lineHeight: 1.25,
              wordBreak: "break-word",
              overflowWrap: "anywhere",
            }}
            data-testid={primary ? "public-next-church" : "public-upcoming-church"}
            title={reg.church_name}
          >
            {reg.church_name}
          </div>
          <div
            className={`font-poppins font-semibold mt-1 tv:mt-0 px-2 ${primary ? "text-[clamp(0.9rem,1.4vw,1.3rem)]" : "text-[clamp(0.85rem,1.2vw,1.15rem)]"} ${smallCategorySize(reg.category_name)}`}
            style={{
              color: C.secondaryGreen,
              lineHeight: 1.25,
              wordBreak: "break-word",
              overflowWrap: "anywhere",
            }}
            data-testid={primary ? "public-next-category" : "public-upcoming-category"}
            title={reg.category_name}
          >
            {reg.category_name}
          </div>
        </>
      ) : (
        <div className="text-neutral-500 italic text-base md:text-lg tv:text-[min(1.4vw,2.4vh)] py-3">— No participant —</div>
      )}
    </Fit>
  );

  return (
    <div
      className="rounded-[18px] overflow-hidden card-green-soft animate-slide-in bg-white flex-1 flex flex-col tv:min-h-0"
      style={{ border: `3px solid ${C.secondaryGreen}` }}
      data-testid="public-next-card"
    >
      {/* Header */}
      <div
        className="py-3 tv:py-[0.9vh] text-center flex-shrink-0"
        style={{ background: `linear-gradient(180deg, ${C.secondaryGreen} 0%, ${C.primaryGreen} 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.25em] text-white text-lg md:text-xl lg:text-2xl tv:text-[min(1.7vw,2.8vh)] tv:leading-tight"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Next &amp; Upcoming
        </h2>
      </div>
      {/* Two rows */}
      <div className="bg-white flex-1 flex flex-col tv:flex-row tv:min-h-0 tv:overflow-hidden">
        <Row reg={next} label="Next" primary />
        <div className="mx-4 md:mx-6 h-px tv:mx-0 tv:my-4 tv:h-auto tv:w-px flex-shrink-0" style={{ background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)" }} />
        <Row reg={upcoming} label="Upcoming" primary={false} />
      </div>
    </div>
  );
}

/* ================= Waiting Panel (blue header, table) ================= */
const TV_QUERY = "(min-width: 900px) and (min-height: 500px)"; // same as the "tv" screen in tailwind.config.js
const ROW_HEIGHT = 60;
const TV_ROW_SHARE = 0.074; // smallest row on a TV, as a share of the screen height
const PAGE_SECONDS = 8;

function WaitingPanel({ items }) {
  // On a TV nobody can scroll, so a long list is shown page by page. Phones show it all.
  const listRef = useRef(null);
  const [{ perPage, rowHeight }, setRows] = useState({ perPage: Infinity, rowHeight: ROW_HEIGHT });
  const [page, setPage] = useState(0);
  useEffect(() => {
    const el = listRef.current;
    const mq = window.matchMedia(TV_QUERY);
    const measure = () => {
      if (!mq.matches) { setRows({ perPage: Infinity, rowHeight: ROW_HEIGHT }); return; }
      const count = Math.max(1, Math.floor(el.clientHeight / (window.innerHeight * TV_ROW_SHARE)));
      setRows({ perPage: count, rowHeight: el.clientHeight / count });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    mq.addEventListener("change", measure);
    return () => { ro.disconnect(); mq.removeEventListener("change", measure); };
  }, []);

  const pages = Math.max(1, Math.ceil(items.length / perPage));
  useEffect(() => {
    if (pages === 1) { setPage(0); return; }
    const id = setInterval(() => setPage((n) => n + 1), PAGE_SECONDS * 1000);
    return () => clearInterval(id);
  }, [pages]);
  const current = page % pages;
  const visible = perPage === Infinity ? items : items.slice(current * perPage, (current + 1) * perPage);

  return (
    <div
      className="rounded-[18px] overflow-hidden card-blue-soft bg-white flex-1 flex flex-col animate-slide-in w-full tv:min-h-0"
      style={{ border: `2px solid ${C.border}` }}
      data-testid="public-waiting-card"
    >
      {/* Blue header */}
      <div
        className="py-3 md:py-4 tv:py-[1.2vh] text-center flex-shrink-0 relative"
        style={{ background: `linear-gradient(180deg, ${C.royalBlue} 0%, #0A3980 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.3em] text-white text-xl md:text-2xl lg:text-3xl tv:text-[min(2.1vw,3.4vh)] tv:leading-tight"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Waiting List
        </h2>
        {pages > 1 && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-3 py-1 text-sm tv:text-[min(1.2vw,2vh)] font-poppins font-bold text-white" data-testid="public-waiting-page">
            {current + 1} / {pages}
          </span>
        )}
      </div>

      {/* Column headers */}
      <div
        className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[minmax(80px,0.9fr)_minmax(0,2.2fr)_minmax(0,1.5fr)] sm:gap-4 md:gap-6 py-3 px-4 sm:px-5 md:px-6 tv:px-[1.2vw] tv:gap-[1.2vw] tv:py-[0.9vh] text-white text-xs md:text-sm lg:text-base tv:text-[min(1.2vw,1.9vh)] tv:leading-tight font-poppins font-bold uppercase tracking-wider"
        style={{ background: C.royalBlue }}
      >
        <div className="text-center">Token</div>
        <div className="text-left">Church Name<span className="sm:hidden"> / Category</span></div>
        <div className="hidden sm:block text-left">Category</div>
      </div>

      {/* Rows */}
      <div ref={listRef} className="flex-1 bg-white overflow-hidden tv:min-h-0">
        {items.length === 0 ? (
          <div className="p-10 text-center italic text-lg tv:text-[min(1.6vw,2.6vh)]" style={{ color: "#6B7280" }}>
            No one in queue
          </div>
        ) : (
          <ul data-testid="public-waiting-list">
            {visible.map((r, idx) => (
              <li
                key={r.id}
                className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[minmax(80px,0.9fr)_minmax(0,2.2fr)_minmax(0,1.5fr)] sm:gap-4 md:gap-6 items-center px-4 py-2 sm:px-5 sm:py-0 md:px-6 tv:px-[1.2vw] tv:gap-[1.2vw] animate-slide-in text-[clamp(0.95rem,1.15vw,1.2rem)] tv:text-[min(1.6vw,2.6vh)] tv:leading-tight"
                style={{
                  minHeight: `${rowHeight}px`,
                  background: idx % 2 === 0 ? "#FFFFFF" : "#F3F4F6",
                }}
              >
                <div className="font-poppins font-extrabold text-center whitespace-nowrap row-span-2 sm:row-span-1" style={{ color: C.primaryGreen }}>{r.token}</div>
                <div className="font-poppins font-semibold leading-snug break-words tv:leading-tight tv:line-clamp-2" style={{ color: "#1F2937" }} title={r.church_name}>{r.church_name}</div>
                <div className="font-poppins col-start-2 sm:col-start-auto leading-snug break-words tv:leading-tight tv:line-clamp-2" style={{ color: "#374151" }} title={r.category_name}>{r.category_name}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ================= Statistics Bar ================= */
function StatsBar({ total, waiting, completed }) {
  const now = useNow();
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  const Divider = () => (
    <div className="hidden md:block h-14 tv:h-[6vh] w-px" style={{ background: "linear-gradient(180deg, transparent 0%, rgba(212,175,55,0.7) 50%, transparent 100%)" }} />
  );

  const Item = ({ icon: Icon, iconBg, label, value, testId, isTime = false }) => (
    <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 justify-start sm:justify-center min-w-0" data-testid={testId}>
      <div
        className="w-[clamp(2rem,10vw,2.5rem)] h-[clamp(2rem,10vw,2.5rem)] sm:w-12 sm:h-12 lg:w-14 lg:h-14 tv:w-[6vh] tv:h-[6vh] rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          background: iconBg,
          boxShadow: `0 0 15px ${iconBg.split(",")[0].replace("linear-gradient(135deg", "")}55`,
        }}
      >
        <Icon className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 tv:w-[3vh] tv:h-[3vh] text-white" strokeWidth={2.5} />
      </div>
      <div className="leading-tight text-left">
        <div className="font-poppins font-bold text-white uppercase text-[10px] md:text-xs tv:text-[min(1vw,1.7vh)] tv:leading-tight tracking-widest" style={{ color: C.text }}>
          {label}
        </div>
        {isTime ? (
          <>
            <div className="font-poppins font-black text-white text-xl sm:text-2xl lg:text-3xl tv:text-[min(2.2vw,3.6vh)] tv:leading-tight whitespace-nowrap" style={{ color: C.warmGold }}>{time}</div>
            <div className="font-poppins text-[clamp(10px,2.8vw,11px)] sm:text-xs lg:text-sm tv:text-[min(1vw,1.7vh)] tv:leading-tight whitespace-nowrap" style={{ color: C.text }}>{date}</div>
          </>
        ) : (
          <div className="font-poppins font-black text-white text-3xl md:text-4xl tv:text-[min(3vw,4.8vh)] tv:leading-none">{value}</div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="relative overflow-hidden rounded-[18px] p-3 sm:p-4 lg:p-5 tv:py-[0.9vh]"
      style={{
        background: "linear-gradient(180deg, rgba(11,46,26,0.85) 0%, rgba(0,0,0,0.85) 100%)",
        border: `2px solid ${C.border}`,
        boxShadow: `0 0 30px rgba(212,175,55,0.35), 0 15px 40px rgba(0,0,0,0.6)`,
        backdropFilter: "blur(8px)",
      }}
    >
      <SleighRide />
      <div className="relative grid grid-cols-[auto_auto] justify-around sm:justify-stretch sm:grid-cols-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1.3fr] gap-4 lg:gap-5 items-center">
        <Item icon={Users} iconBg={`linear-gradient(135deg, ${C.red}, ${C.darkRed})`} label="Total" value={total} testId="stat-total-live" />
        <Divider />
        <Item icon={Hourglass} iconBg={`linear-gradient(135deg, #3B82F6, ${C.royalBlue})`} label="Waiting" value={waiting} testId="stat-waiting-live" />
        <Divider />
        <Item icon={CheckCircle2} iconBg={`linear-gradient(135deg, #22C55E, ${C.secondaryGreen})`} label="Completed" value={completed} testId="stat-completed-live" />
        <Divider />
        <Item icon={Clock} iconBg={`linear-gradient(135deg, ${C.warmGold}, ${C.gold})`} label="Live Time" value="" testId="stat-time-live" isTime />
      </div>
    </div>
  );
}

/* ================= Celebration Overlay (fires when Now Performing changes) ================= */
function CelebrationOverlay() {
  const colors = ["#B71C1C", "#D4AF37", "#FFD54F", "#FFFFFF", "#14532D", "#0D47A1", "#8E1414"];
  // Generate confetti pieces once
  const pieces = Array.from({ length: 90 }, (_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.6;
    const dur = 2.2 + Math.random() * 1.6;
    const drift = (Math.random() - 0.5) * 300;
    const color = colors[i % colors.length];
    const w = 8 + Math.random() * 8;
    const h = 12 + Math.random() * 10;
    const rot = Math.random() * 360;
    return { left, delay, dur, drift, color, w, h, rot, i };
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" data-testid="celebration-overlay">
      {/* Dimmed radial glow behind */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 50% 45%, rgba(212,175,55,0.25) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)" }} />

      {/* Confetti pieces */}
      {pieces.map((p) => (
        <div
          key={p.i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: `${p.w}px`,
            height: `${p.h}px`,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            "--confetti-x": `${p.drift}px`,
          }}
        />
      ))}

      <div className="sleigh-fly"><SantaSleigh className="w-full" /></div>

      {/* Pulsing rings */}
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
        <div className="celebration-ring rounded-full border-4" style={{ width: 220, height: 220, borderColor: "#D4AF37", boxShadow: "0 0 40px rgba(212,175,55,0.6)" }} />
      </div>
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: "0.3s" }}>
        <div className="celebration-ring rounded-full border-4" style={{ width: 220, height: 220, borderColor: "#B71C1C", boxShadow: "0 0 30px rgba(183,28,28,0.5)", animationDelay: "0.3s" }} />
      </div>

      {/* Central burst — icons only, no text */}
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 text-center celebration-burst">
        <div className="flex items-center justify-center gap-4 md:gap-6">
          <PartyPopper className="w-16 h-16 md:w-24 md:h-24 text-gold" fill="#FFD54F" style={{ filter: "drop-shadow(0 0 20px rgba(255,213,79,0.9))" }} />
          <Sparkles className="w-14 h-14 md:w-20 md:h-20 text-white" style={{ filter: "drop-shadow(0 0 20px rgba(255,255,255,0.9))" }} />
          <PartyPopper className="w-16 h-16 md:w-24 md:h-24 text-cranberry" fill="#B71C1C" style={{ filter: "drop-shadow(0 0 20px rgba(183,28,28,0.8))" }} />
        </div>
      </div>
    </div>
  );
}

/* ================= Announcement ================= */
function Announcement({ text }) {
  return (
    <div
      role="status"
      className="mb-5 tv:mb-[1.4vh] mx-auto w-full lg:max-w-[1600px] tv:max-w-none rounded-[18px] px-5 py-3 tv:py-[0.9vh] flex items-center justify-center gap-4 text-center animate-slide-in flex-shrink-0"
      style={{ background: `linear-gradient(90deg, ${C.gold}, ${C.warmGold}, ${C.gold})`, color: C.primaryGreen }}
      data-testid="public-announcement"
    >
      <Megaphone className="w-7 h-7 md:w-9 md:h-9 flex-shrink-0" />
      <span className="font-bold text-lg md:text-2xl tv:text-[min(2vw,3.4vh)] leading-snug tv:leading-snug" style={{ fontFamily: '"Noto Sans Tamil", "Poppins", sans-serif', overflowWrap: "anywhere" }}>
        {text}
      </span>
    </div>
  );
}

/* ================= Screen controls ================= */
function ScreenControls({ sound, onToggleSound }) {
  const cls = "rounded-full bg-black/40 p-2 text-white hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div className="absolute right-3 top-3 tv:right-[2vw] tv:top-[2.2vh] z-20 flex items-center gap-2 tv:rounded-full tv:bg-[#0B2E1A] tv:py-1 tv:pl-3 tv:pr-1">
      <LiveBadge dark />
      <button type="button" onClick={onToggleSound} className={cls} aria-pressed={sound} aria-label="Sound" title={sound ? "Sound is on" : "Turn sound on"} data-testid="public-sound-btn">
        {sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      </button>
      {document.fullscreenEnabled && (
        <button
          type="button"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
          className={`${cls} hidden lg:block tv:block`}
          aria-label="Full screen"
          title="Full screen"
          data-testid="public-fullscreen-btn"
        >
          <Maximize className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default function PublicDisplay() {
  const [state, setState] = useState(null); // null until the first answer arrives
  const [celebrating, setCelebrating] = useState(false);
  const [sound, setSound] = useState(false);
  const previous = useRef(null);

  useLive(async () => {
    try {
      const { data } = await api.get("/public/state");
      setState(data);
    } catch (e) { console.error(e); }
  });

  useEffect(() => {
    document.body.classList.add("public-display");
    return () => document.body.classList.remove("public-display");
  }, []);

  // Confetti when the team on stage finishes; a chime whenever a different team is called
  useEffect(() => {
    if (!state) return;
    const before = previous.current;
    previous.current = state;
    if (!before || before.now?.id === state.now?.id) return;
    if (before.now && state.completed.some((r) => r.id === before.now.id)) setCelebrating(true);
    if (state.now && sound) playChime();
  }, [state, sound]);

  useEffect(() => {
    if (!celebrating) return;
    const t = setTimeout(() => setCelebrating(false), 3800);
    return () => clearTimeout(t);
  }, [celebrating]);

  const toggleSound = async () => {
    if (sound) { setSound(false); return; }
    if (await unlockSound()) { setSound(true); playChime(); }
  };

  const { settings = {}, now = null, next = null, waiting = [], completed = [] } = state || {};
  const waitingCount = (now ? 1 : 0) + (next ? 1 : 0) + waiting.length;

  return (
    <div
      className="min-h-screen tv:h-screen tv:overflow-hidden festive-bg text-white relative overflow-x-hidden"
      style={settings.banner_url ? { backgroundImage: `url(${JSON.stringify(settings.banner_url)})` } : undefined}
    >
      <SnowLayer count={110} color="#FFFFFF" />

      {/* Celebration overlay — renders when Now Performing changes */}
      {celebrating && <CelebrationOverlay />}

      {/* Twinkling background stars */}
      <Star className="bg-star w-4 h-4" style={{ top: "18%", left: "38%", animationDelay: "0s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "24%", left: "62%", animationDelay: "0.8s" }} fill="currentColor" />
      <Star className="bg-star w-4 h-4" style={{ top: "45%", left: "48%", animationDelay: "1.6s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "62%", left: "55%", animationDelay: "2.2s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "35%", left: "72%", animationDelay: "1.2s" }} fill="currentColor" />
      <Star className="bg-star w-4 h-4" style={{ top: "70%", left: "40%", animationDelay: "0.4s" }} fill="currentColor" />

      {/* Shooting stars — periodic crossing */}
      <div className="shooting-star" style={{ top: "8%",  right: "-10%", animationDuration: "5s",  animationDelay: "0s" }} />
      <div className="shooting-star" style={{ top: "22%", right: "-10%", animationDuration: "6s",  animationDelay: "3s" }} />
      <div className="shooting-star" style={{ top: "38%", right: "-10%", animationDuration: "7s",  animationDelay: "6s" }} />
      <div className="shooting-star" style={{ top: "15%", right: "-10%", animationDuration: "5.5s", animationDelay: "9s" }} />

      <ScreenControls sound={sound} onToggleSound={toggleSound} />

      <div className="relative z-10 pt-14 pb-6 tv:py-[1.4vh] px-4 md:px-6 lg:px-10 xl:px-16 tv:px-[1.2vw] max-w-[1920px] tv:max-w-none mx-auto min-h-screen tv:min-h-0 tv:h-full flex flex-col">
        {/* Title */}
        <div className="mb-6 md:mb-8 tv:mb-[1.4vh] flex-shrink-0">
          <TitleBanner title={settings.event_title || ""} logo={settings.logo_url} />
        </div>

        {settings.announcement && <Announcement text={settings.announcement} />}

        {/* Main 2-column layout — flex for guaranteed equal-height columns */}
        <div className="flex flex-col lg:flex-row tv:flex-row gap-5 md:gap-6 lg:gap-8 tv:gap-[1.2vw] flex-1 lg:mx-auto lg:max-w-[1600px] tv:max-w-none w-full items-stretch tv:min-h-0">
          {/* Left column: Now + Next/Upcoming */}
          <div className="flex flex-col gap-5 md:gap-6 tv:gap-[1.4vh] min-w-0 lg:flex-[1.2] tv:flex-1 tv:min-h-0">
            <NowCard reg={now} />
            <NextUpcomingCard next={next} upcoming={waiting[0] || null} />
          </div>

          {/* Right column: Waiting */}
          <div className="min-w-0 flex flex-col lg:flex-[1.05] tv:flex-1 tv:min-h-0">
            <WaitingPanel items={waiting.slice(1)} />
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-6 md:mt-8 tv:mt-[1.4vh] lg:mx-auto lg:max-w-[1500px] tv:max-w-none w-full flex-shrink-0">
          <StatsBar total={waitingCount + completed.length} waiting={waitingCount} completed={completed.length} />
        </div>

        {/* Merry Christmas footer */}
        <div className={`mt-5 md:mt-6 tv:mt-[0.5vh] text-center flex-shrink-0 ${settings.announcement ? "tv:hidden" : ""}`}>
          <div
            className="font-script whitespace-nowrap text-[min(1.875rem,7vw)] md:text-4xl tv:text-[min(2.2vw,3.4vh)] tv:leading-tight"
            style={{
              color: C.warmGold,
              textShadow: `0 0 20px rgba(255,213,79,0.7), 0 2px 4px rgba(0,0,0,0.5)`,
            }}
          >
            Merry Christmas &amp; Happy New Year
          </div>
        </div>
      </div>
    </div>
  );
}
