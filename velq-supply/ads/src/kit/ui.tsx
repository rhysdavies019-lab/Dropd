import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY, C, DISPLAY } from "./brand";

export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Time in "30fps units" — the ads render at 60fps but all timings are written at 30. */
export function useT() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame * 30) / fps;
}
/** Convert 30fps timing to real frames (for <Sequence from/durationInFrames>). */
export const F = (n: number) => n * 2;

/** Spring 0→1 starting at `delay` (30fps units). Heavier damping = no wobble. */
export function useIn(delay = 0, damping = 26) {
  const t = useT();
  return spring({ frame: t - delay, fps: 30, config: { damping, mass: 1, stiffness: 90 } });
}

export const Bg: React.FC<{ children?: React.ReactNode; glow?: boolean }> = ({ children, glow = true }) => (
  <AbsoluteFill style={{ backgroundColor: C.base, fontFamily: BODY, color: C.fg }}>
    {glow && (
      <AbsoluteFill
        style={{ background: "radial-gradient(ellipse 80% 45% at 50% 18%, rgba(255,194,61,0.16), transparent 70%), radial-gradient(ellipse 70% 40% at 50% 100%, rgba(37,70,184,0.22), transparent 70%)" }}
      />
    )}
    {children}
  </AbsoluteFill>
);

export const Logo: React.FC<{ size?: number }> = ({ size = 64 }) => (
  <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "stretch", fontFamily: DISPLAY, color: C.fg, lineHeight: 1 }}>
    <div style={{ fontSize: size, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.8, position: "relative" }}>
      VEL
      <span style={{ position: "relative", display: "inline-block" }}>
        Q
        <span style={{ position: "absolute", left: "44%", top: "40%", height: size * 0.09, width: size * 0.6, background: C.base, rotate: "38deg" }} />
      </span>
    </div>
    <div style={{ fontSize: size * 0.3, fontWeight: 700, letterSpacing: "0.4em", paddingLeft: "0.4em", textAlign: "center", marginTop: size * 0.1 }}>SUPPLY</div>
    <div style={{ height: size * 0.07, background: C.gold, borderRadius: 99, marginTop: size * 0.1 }} />
  </div>
);

/** Big two-tone caption like Crown's ads. Wrap highlighted words in [brackets]. */
export const Caption: React.FC<{ text: string; delay?: number; size?: number; top?: number }> = ({ text, delay = 0, size = 92, top = 220 }) => {
  const frame = useT();
  const words = text.split(" ");
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: "-0.035em" }}>
      {words.map((w, i) => {
        const hl = w.startsWith("[") || w.endsWith("]");
        const t = interpolate(frame, [delay + i * 3, delay + i * 3 + 16], [0, 1], { ...clamp, easing: ease });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.25em", opacity: t, translate: `0 ${(1 - t) * 28}px`, color: hl ? C.gold : C.fg }}>
            {w.replace(/[[\]]/g, "")}
          </span>
        );
      })}
    </div>
  );
};

/** Phone frame. Children render inside the screen (390×844 logical, scaled). */
export const Phone: React.FC<{ children: React.ReactNode; scale?: number; y?: number }> = ({ children, scale = 1.72, y = 0 }) => (
  <div style={{ position: "absolute", left: "50%", top: "50%", translate: `-50% calc(-50% + ${y}px)`, scale, width: 390, height: 780 }}>
    <div style={{ position: "absolute", inset: -12, borderRadius: 62, background: "#05060c", boxShadow: "0 0 0 2px #2a2f47, 0 60px 120px -30px rgba(0,0,0,0.9), 0 0 120px -20px rgba(255,194,61,0.25)" }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: 50, overflow: "hidden", background: C.base, fontFamily: BODY, color: C.fg }}>
      <div style={{ height: 44, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", fontSize: 14, fontWeight: 700 }}>
        <span>9:41</span>
        <span style={{ width: 110, height: 30, borderRadius: 20, background: "#05060c" }} />
        <span style={{ opacity: 0.8 }}>●●●</span>
      </div>
      <div style={{ height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px", borderBottom: `1px solid ${C.line}` }}>
        <Logo size={22} />
        <div style={{ display: "flex", gap: 8 }}>
          <span style={{ width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.line}` }} />
          <span style={{ width: 34, height: 34, borderRadius: 8, border: `1px solid ${C.line}` }} />
        </div>
      </div>
      <div style={{ position: "relative", padding: 16 }}>{children}</div>
    </div>
  </div>
);

/** Finger-tap ripple at a point inside the phone screen. */
export const Tap: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const frame = useT();
  const t = interpolate(frame, [at - 6, at, at + 14], [0, 1, 0], clamp);
  const ring = interpolate(frame, [at, at + 16], [0.6, 1.6], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: x - 22, top: y - 22, width: 44, height: 44, borderRadius: 99, background: "rgba(255,255,255,0.35)", opacity: t, scale: 0.7 + t * 0.3, zIndex: 50 }} />
      <div style={{ position: "absolute", left: x - 22, top: y - 22, width: 44, height: 44, borderRadius: 99, border: "3px solid rgba(255,255,255,0.7)", opacity: interpolate(frame, [at, at + 16], [0.8, 0], clamp), scale: ring, zIndex: 50 }} />
    </>
  );
};

export const PhotoBox: React.FC<{ src: string; style?: React.CSSProperties; white?: boolean }> = ({ src, style, white }) => (
  <div style={{ position: "relative", overflow: "hidden", background: white ? "#fff" : C.raised, ...style }}>
    <Img src={staticFile(src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
  </div>
);

export const Legal: React.FC<{ text: string; bottom?: number }> = ({ text, bottom = 120 }) => (
  <div style={{ position: "absolute", left: 80, right: 80, bottom, textAlign: "center", fontSize: 26, lineHeight: 1.35, color: C.muted, fontWeight: 500 }}>{text}</div>
);
