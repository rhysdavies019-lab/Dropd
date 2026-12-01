import React from "react";
import { AbsoluteFill } from "remotion";
import { C, DISPLAY, DRAW, GIVEAWAY, LEGAL } from "../kit/brand";
import { Bg, Logo, PhotoBox } from "../kit/ui";

/** Static offer ad — Crown-style "headline + product + CTA", for feed (4:5) and story (9:16). */
export const OfferStill: React.FC<{ story?: boolean }> = ({ story }) => {
  const pad = 80;
  return (
    <Bg>
      <AbsoluteFill style={{ padding: pad, paddingTop: story ? 220 : 80, paddingBottom: story ? 260 : 80, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Logo size={story ? 72 : 60} />
          <span style={{ border: `2px solid ${C.gold}`, color: C.gold, background: `${C.gold}1a`, borderRadius: 99, padding: "10px 22px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 28 }}>● LIVE DRAW {DRAW.drawDate.toUpperCase()}</span>
        </div>
        <PhotoBox src={DRAW.photo} style={{ marginTop: 48, borderRadius: 40, flex: 1 }} />
        <div style={{ marginTop: 44, fontFamily: DISPLAY, fontWeight: 800, fontSize: story ? 96 : 84, lineHeight: 1.02, letterSpacing: "-0.04em" }}>
          Win a {DRAW.shortPrize}
          <span style={{ display: "block", color: C.gold }}>for {DRAW.price}</span>
        </div>
        <div style={{ marginTop: 34, display: "flex", alignItems: "center", gap: 24 }}>
          <span style={{ background: C.gold, color: C.base, borderRadius: 99, padding: "24px 48px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 42 }}>Enter now</span>
          <span style={{ fontSize: 34, color: C.muted, fontWeight: 600 }}>
            {DRAW.cap} tickets · or {DRAW.cash} cash
          </span>
        </div>
        <div style={{ marginTop: 30, fontSize: 22, color: C.dim, fontWeight: 500 }}>{LEGAL}</div>
      </AbsoluteFill>
    </Bg>
  );
};

export const FreeSlidesStill: React.FC = () => (
  <Bg>
    <AbsoluteFill style={{ padding: 80, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Logo size={60} />
        <span style={{ border: `2px solid ${C.gold}`, color: C.gold, background: `${C.gold}1a`, borderRadius: 99, padding: "10px 22px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 28 }}>FREE GIVEAWAY</span>
      </div>
      <PhotoBox src={GIVEAWAY.photo} white style={{ marginTop: 48, borderRadius: 40, flex: 1 }} />
      <div style={{ marginTop: 44, fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, lineHeight: 1.02, letterSpacing: "-0.04em" }}>
        Win a pair of {GIVEAWAY.prize}
        <span style={{ display: "block", color: C.gold }}>Free to enter</span>
      </div>
      <div style={{ marginTop: 34, display: "flex", alignItems: "center", gap: 24 }}>
        <span style={{ background: C.gold, color: C.base, borderRadius: 99, padding: "24px 48px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 42 }}>Enter free</span>
        <span style={{ fontSize: 34, color: C.muted, fontWeight: 600 }}>No purchase needed</span>
      </div>
      <div style={{ marginTop: 30, fontSize: 22, color: C.dim, fontWeight: 500 }}>One entry per person. UK residents. Drawn live {GIVEAWAY.drawDate}. Not affiliated with adidas or Yeezy.</div>
    </AbsoluteFill>
  </Bg>
);
