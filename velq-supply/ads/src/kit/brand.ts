import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const C = {
  base: "#0C0E1A",
  surface: "#171A2B",
  raised: "#1F2337",
  line: "#252A42",
  fg: "#F3F5FA",
  muted: "#9AA0B8",
  dim: "#5B6080",
  gold: "#FFC23D",
};

export const DISPLAY = "Jakarta";
export const BODY = "InterV";

export const fontsReady = Promise.all([
  loadFont({ family: DISPLAY, url: staticFile("fonts/jakarta.woff2"), weight: "200 800" }),
  loadFont({ family: BODY, url: staticFile("fonts/inter.woff2"), weight: "100 900" }),
]);

/** Competition + giveaway data — mirrors the site seed. Change here if the draw changes. */
export const DRAW = {
  prize: "Supreme x The North Face shell jacket",
  shortPrize: "Supreme x TNF shell jacket",
  price: "£2.49",
  cap: 349,
  cash: "£400",
  maxPerPerson: 35,
  drawDate: "Sun 6 Dec · 8pm",
  drawLong: "Sunday 6 December, 8pm",
  photo: "prizes/shell-1.jpg",
  question: "Which company owns The North Face?",
  options: ["Adidas AG", "VF Corporation", "Kering", "Nike, Inc."],
  correct: 1,
  site: "velqsupply.co.uk",
  handle: "@velqsupplyuk",
};

export const GIVEAWAY = {
  prize: "Yeezy Slides",
  photo: "giveaway/slides-1.jpg",
  drawDate: "Sun 6 Dec · 8pm",
};

/** CAP-code significant conditions — keep on every competition ad. */
export const LEGAL = "18+ UK residents. Prize competition: skill question and free postal entry route apply. T&Cs at velqsupply.co.uk";
