import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";

export const ogSize = { width: 1200, height: 630 };

async function font() {
  try {
    return await readFile(path.join(process.cwd(), "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff"));
  } catch {
    return null;
  }
}

/** Shared OG card: black, huge condensed type, gold draw banner. */
export async function ogCard(p: { eyebrow: string; title: string; sub?: string; banner?: string; tone?: "ink" | "cream" }) {
  const anton = await font();
  const dark = p.tone !== "cream";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: dark ? "#0A0A0A" : "#F7F3EA", color: dark ? "#fff" : "#0A0A0A", padding: 60, fontFamily: anton ? "Anton" : "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 0.85 }}>
            <span style={{ fontSize: 64, letterSpacing: -1 }}>VELQ</span>
            <span style={{ fontSize: 17, letterSpacing: 5, marginTop: 4 }}>SUPPLY</span>
          </div>
          <span style={{ fontSize: 24, background: dark ? "#C9A227" : "#0F2040", color: dark ? "#0A0A0A" : "#F7F3EA", padding: "8px 16px", letterSpacing: 3 }}>{p.eyebrow}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 96, lineHeight: 0.9, textTransform: "uppercase" }}>{p.title}</span>
          {p.sub && <span style={{ fontSize: 56, marginTop: 16, textTransform: "uppercase" }}>{p.sub}</span>}
        </div>
        {p.banner && <div style={{ display: "flex", fontSize: 28, borderLeft: "8px solid #C9A227", paddingLeft: 16, letterSpacing: 2, textTransform: "uppercase" }}>{p.banner}</div>}
      </div>
    ),
    { ...ogSize, fonts: anton ? [{ name: "Anton", data: anton, weight: 400, style: "normal" }] : undefined },
  );
}
