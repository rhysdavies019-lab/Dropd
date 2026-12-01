import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { C, DISPLAY, DRAW, GIVEAWAY } from "../kit/brand";
import { Bg, clamp, ease, Legal, PhotoBox, useIn } from "../kit/ui";
import { EndCard } from "./HowItWorks";

const Step: React.FC<{ n: number; text: string; at: number }> = ({ n, text, at }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: ease });
  const tick = interpolate(frame, [at + 14, at + 22], [0, 1], { ...clamp, easing: ease });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: t, translate: `${(1 - t) * -60}px 0`, background: C.surface, border: `2px solid ${C.line}`, borderRadius: 32, padding: "26px 34px" }}>
      <span style={{ width: 64, height: 64, borderRadius: 99, background: tick > 0.5 ? C.gold : C.raised, color: C.base, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 34 }}>
        {tick > 0.5 ? "✓" : <span style={{ color: C.fg }}>{n}</span>}
      </span>
      <span style={{ fontSize: 46, fontWeight: 700 }}>{text}</span>
    </div>
  );
};

export const FreeSlides: React.FC = () => {
  const frame = useCurrentFrame();
  const pill = useIn(0);
  const title = useIn(6);
  const photo = useIn(14, 14);
  const out = interpolate(frame, [205, 222], [0, 1], { ...clamp, easing: ease });
  return (
    <Bg>
      <AbsoluteFill style={{ opacity: 1 - out }}>
        <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "0 80px" }}>
          <div style={{ border: `2px solid ${C.gold}`, color: C.gold, background: `${C.gold}1a`, borderRadius: 99, padding: "12px 30px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 36, opacity: pill, scale: 0.8 + pill * 0.2 }}>FREE GIVEAWAY</div>
          <div style={{ marginTop: 34, fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, lineHeight: 1, letterSpacing: "-0.04em", opacity: title, translate: `0 ${(1 - title) * 40}px` }}>
            Win a pair of <span style={{ color: C.gold }}>{GIVEAWAY.prize}</span>
          </div>
          <div style={{ marginTop: 22, fontSize: 48, fontWeight: 600, color: C.muted, opacity: title }}>No purchase needed.</div>
        </div>
        <div style={{ position: "absolute", left: "50%", top: 690, width: 440, height: 440, translate: "-50% 0", rotate: `${interpolate(photo, [0, 1], [-14, -4])}deg`, scale: 0.6 + photo * 0.4, opacity: photo, borderRadius: 48, overflow: "hidden", boxShadow: "0 50px 100px -30px rgba(0,0,0,0.9), 0 0 0 4px rgba(255,255,255,0.06)" }}>
          <PhotoBox src={GIVEAWAY.photo} white style={{ width: "100%", height: "100%" }} />
        </div>
        <Sequence from={92} layout="none">
          <div style={{ position: "absolute", left: 80, right: 80, top: 1200, display: "grid", gap: 22 }}>
            <Step n={1} text="Enter your details" at={0} />
            <Step n={2} text={`Follow ${DRAW.handle}`} at={28} />
            <Step n={3} text="Tag 2 mates" at={56} />
          </div>
        </Sequence>
        <Legal text={`Free to enter. One entry per person. UK residents. Drawn live ${GIVEAWAY.drawDate}. Not affiliated with adidas or Yeezy.`} />
      </AbsoluteFill>
      <Sequence from={210} layout="none">
        <EndCard line="Enter [free] now" sub={`Drawn live ${GIVEAWAY.drawDate} on Instagram`} legal="No purchase necessary. UK residents. Not affiliated with adidas or Yeezy. Terms at velqsupply.co.uk" />
      </Sequence>
    </Bg>
  );
};
