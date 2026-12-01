import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { C, DISPLAY, DRAW, LEGAL } from "../kit/brand";
import { Bg, clamp, ease, Legal, PhotoBox, useIn } from "../kit/ui";
import { EndCard } from "./HowItWorks";

/** "Ends soon" hype — like Crown's giveaway-countdown ads, with our real numbers. */
export const DrawCountdown: React.FC = () => {
  const frame = useCurrentFrame();
  const a = useIn(0);
  const b = useIn(8);
  const photo = useIn(4, 16);
  const out = interpolate(frame, [170, 186], [0, 1], { ...clamp, easing: ease });
  const sold = Math.round(interpolate(frame, [30, 110], [0, 212], { ...clamp, easing: ease }));
  const pct = (sold / DRAW.cap) * 100;
  return (
    <Bg>
      <AbsoluteFill style={{ opacity: 1 - out }}>
        <PhotoBox src={DRAW.photo} style={{ position: "absolute", left: 80, right: 80, top: 200, height: 760, borderRadius: 48, scale: 0.92 + photo * 0.08, opacity: photo }} />
        <div style={{ position: "absolute", left: 120, top: 240, background: "#FF3D6E", color: "#fff", borderRadius: 99, padding: "12px 28px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 34, opacity: a }}>ENDS SUNDAY</div>
        <div style={{ position: "absolute", left: 80, right: 80, top: 1010, textAlign: "center" }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 96, lineHeight: 1.02, letterSpacing: "-0.04em", opacity: b, translate: `0 ${(1 - b) * 30}px` }}>
            {DRAW.cap} tickets.
            <br />
            <span style={{ color: C.gold }}>{DRAW.price} each.</span>
          </div>
          <div style={{ marginTop: 40, display: "flex", justifyContent: "space-between", fontSize: 40, fontWeight: 700 }}>
            <span><span style={{ color: C.gold }}>{sold}</span> <span style={{ color: C.muted }}>sold</span></span>
            <span style={{ color: C.muted }}>{DRAW.cap - sold} left</span>
          </div>
          <div style={{ marginTop: 16, height: 22, borderRadius: 99, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: C.gold }} />
          </div>
          <div style={{ marginTop: 40, fontSize: 46, fontWeight: 600, color: C.fg }}>Or take <span style={{ color: C.gold, fontWeight: 800 }}>{DRAW.cash} cash</span> instead</div>
        </div>
        <Legal text={LEGAL} />
      </AbsoluteFill>
      <Sequence from={176} layout="none">
        <EndCard />
      </Sequence>
    </Bg>
  );
};
