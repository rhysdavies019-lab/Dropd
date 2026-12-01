import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { C, DISPLAY, DRAW, LEGAL } from "../kit/brand";
import { Bg, Caption, clamp, ease, Legal, Logo, Phone, PhotoBox, Tap, useIn } from "../kit/ui";

const S = { hook: 0, pick: 90, quiz: 190, tickets: 290, end: 378 };

function screenOpacity(frame: number, start: number, end: number) {
  return interpolate(frame, [start, start + 10, end - 8, end], [0, 1, 1, 0], clamp);
}

const CardScreen: React.FC = () => (
  <div style={{ borderRadius: 18, border: `1px solid ${C.line}`, background: C.surface, overflow: "hidden" }}>
    <PhotoBox src={DRAW.photo} style={{ height: 300 }} />
    <div style={{ padding: 16 }}>
      <div style={{ display: "inline-flex", gap: 6, alignItems: "center", border: `1px solid ${C.gold}80`, background: `${C.gold}1a`, color: C.gold, borderRadius: 99, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>● Live now · Guaranteed draw</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 26, lineHeight: 1.08, letterSpacing: "-0.03em", marginTop: 12 }}>
        Win a {DRAW.shortPrize}.<span style={{ color: C.gold, display: "block" }}>Or take {DRAW.cash} cash.</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 13, fontWeight: 600 }}>
        <span><span style={{ color: C.gold }}>212</span> <span style={{ color: C.muted }}>of {DRAW.cap} sold</span></span>
        <span style={{ color: C.muted }}>Closes in 5d 11h</span>
      </div>
      <div style={{ height: 6, borderRadius: 9, background: "#ffffff1a", marginTop: 8 }}>
        <div style={{ width: "61%", height: "100%", borderRadius: 9, background: C.gold }} />
      </div>
    </div>
  </div>
);

const PickScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const picked = frame >= 125 ? 10 : 5;
  const total = (picked * 2.49).toFixed(2);
  return (
    <div style={{ position: "relative" }}>
      <PhotoBox src={DRAW.photo} style={{ height: 230, borderRadius: 16 }} />
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 22, marginTop: 16 }}>Pick your tickets</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginTop: 12 }}>
        {[1, 5, 10, 20].map((n) => (
          <div key={n} style={{ height: 50, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 18, border: `1px solid ${picked === n ? C.gold : C.line}`, background: picked === n ? `${C.gold}1a` : C.raised, color: picked === n ? C.gold : C.fg, scale: picked === n && n === 10 ? interpolate(frame, [125, 130, 138], [0.92, 1.06, 1], clamp) : 1 }}>
            {n}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 10, height: 52, borderRadius: 10, background: C.gold, color: C.base, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 17, scale: interpolate(frame, [165, 170, 176], [1, 0.95, 1], clamp) }}>
        Enter now · £{total}
      </div>
      <div style={{ marginTop: 10, fontSize: 12, color: C.dim, textAlign: "center" }}>Max {DRAW.maxPerPerson} per person · {DRAW.cap} tickets only</div>
      <Tap at={125} x={225} y={311} />
      <Tap at={170} x={179} y={372} />
    </div>
  );
};

const QuizScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const answered = frame >= 240;
  return (
    <div style={{ position: "relative" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.gold, letterSpacing: "0.12em" }}>STEP 2 OF 3 — SKILL QUESTION</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 26, lineHeight: 1.1, marginTop: 10, letterSpacing: "-0.03em" }}>{DRAW.question}</div>
      <div style={{ display: "grid", gap: 10, marginTop: 20 }}>
        {DRAW.options.map((o, i) => {
          const on = answered && i === DRAW.correct;
          return (
            <div key={o} style={{ height: 58, borderRadius: 12, display: "flex", alignItems: "center", gap: 14, padding: "0 16px", fontSize: 16, fontWeight: 600, border: `1px solid ${on ? C.gold : C.line}`, background: on ? C.gold : C.surface, color: on ? C.base : C.fg }}>
              <span style={{ fontFamily: DISPLAY, fontWeight: 800 }}>{String.fromCharCode(65 + i)}</span>
              {o}
              {on && <span style={{ marginLeft: "auto", fontWeight: 900, scale: interpolate(frame, [242, 250], [0, 1], { ...clamp, easing: ease }) }}>✓</span>}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 18, height: 52, borderRadius: 10, background: answered ? C.gold : `${C.gold}55`, color: C.base, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 16 }}>
        Submit answer · pay £24.90
      </div>
      <Tap at={240} x={180} y={202} />
    </div>
  );
};

const TicketsScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const nums = Array.from({ length: 9 }, (_, i) => 213 + i);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: "0.12em" }}>PAYMENT CONFIRMED</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 30, letterSpacing: "-0.035em", marginTop: 6 }}>You&apos;re in the draw</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginTop: 16 }}>
        {nums.map((n, i) => {
          const t = interpolate(frame, [300 + i * 4, 312 + i * 4], [0, 1], { ...clamp, easing: ease });
          return (
            <div key={n} style={{ height: 104, borderRadius: 12, border: `1px solid ${C.gold}88`, background: "linear-gradient(180deg,#2b2412,#171a2b)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: t, scale: 0.8 + t * 0.2, rotate: `${(1 - t) * 10}deg` }}>
              <span style={{ fontSize: 10, color: C.muted, fontWeight: 700, letterSpacing: "0.12em" }}>TICKET</span>
              <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, color: C.gold }}>#{n}</span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 14, fontSize: 13, color: C.muted, textAlign: "center" }}>Live draw {DRAW.drawDate} on Instagram</div>
    </div>
  );
};

export const HowItWorks: React.FC = () => {
  const frame = useCurrentFrame();
  const phoneIn = useIn(4, 16);
  const phoneOut = interpolate(frame, [S.end - 6, S.end + 12], [0, 1], { ...clamp, easing: ease });
  return (
    <Bg>
      <Sequence from={S.hook} durationInFrames={S.pick - S.hook} layout="none">
        <Caption text="This jacket for [£2.49?]" />
      </Sequence>
      <Sequence from={S.pick} durationInFrames={S.quiz - S.pick} layout="none">
        <Caption text="Pick your [tickets]" />
      </Sequence>
      <Sequence from={S.quiz} durationInFrames={S.tickets - S.quiz} layout="none">
        <Caption text="Answer [one] question" />
      </Sequence>
      <Sequence from={S.tickets} durationInFrames={S.end - S.tickets} layout="none">
        <Caption text="Get your [numbers]" />
      </Sequence>

      <AbsoluteFill style={{ opacity: 1 - phoneOut, translate: `0 ${(1 - phoneIn) * 700 + phoneOut * 120}px` }}>
        <Phone y={150} scale={1.62}>
          <div style={{ position: "relative", height: 640 }}>
            <div style={{ position: "absolute", inset: 0, opacity: screenOpacity(frame, -10, S.pick) }}><CardScreen /></div>
            <div style={{ position: "absolute", inset: 0, opacity: screenOpacity(frame, S.pick, S.quiz) }}><PickScreen /></div>
            <div style={{ position: "absolute", inset: 0, opacity: screenOpacity(frame, S.quiz, S.tickets) }}><QuizScreen /></div>
            <div style={{ position: "absolute", inset: 0, opacity: screenOpacity(frame, S.tickets, S.end + 20) }}><TicketsScreen /></div>
          </div>
        </Phone>
      </AbsoluteFill>

      <Sequence from={S.end} layout="none">
        <EndCard />
      </Sequence>
    </Bg>
  );
};

export const EndCard: React.FC<{ line?: string; sub?: string; legal?: string }> = ({ line = `Live draw [${DRAW.drawDate}]`, sub = `Win a ${DRAW.shortPrize} or take ${DRAW.cash} cash`, legal = LEGAL }) => {
  const a = useIn(2);
  const b = useIn(10);
  const c = useIn(18);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 80, textAlign: "center" }}>
      <div style={{ opacity: a, scale: 0.9 + a * 0.1 }}>
        <Logo size={150} />
      </div>
      <div style={{ marginTop: 80, fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, lineHeight: 1.05, letterSpacing: "-0.035em", opacity: b, translate: `0 ${(1 - b) * 30}px` }}>
        {line.split(/(\[.*?\])/).map((p, i) => (p.startsWith("[") ? <span key={i} style={{ color: C.gold }}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>))}
      </div>
      <div style={{ marginTop: 24, fontSize: 44, color: C.muted, fontWeight: 600, opacity: b }}>{sub}</div>
      <div style={{ marginTop: 64, background: C.gold, color: C.base, borderRadius: 99, padding: "30px 64px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 52, opacity: c, scale: 0.9 + c * 0.1 }}>{DRAW.site}</div>
      <Legal text={legal} />
    </AbsoluteFill>
  );
};
