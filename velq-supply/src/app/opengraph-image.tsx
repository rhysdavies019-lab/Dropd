import { ogCard, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Velq Supply — Quality goods. Real community.";

export default async function Image() {
  return ogCard({ eyebrow: "UK STREETWEAR", title: "Quality goods. Real community.", banner: "Competitions · Free giveaways · Checked-in-hand shop" });
}
