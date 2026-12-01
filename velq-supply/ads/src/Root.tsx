import React from "react";
import { Composition, Folder, Still } from "remotion";
import { fontsReady } from "./kit/brand";
import { HowItWorks } from "./ads/HowItWorks";
import { FreeSlides } from "./ads/FreeSlides";
import { DrawCountdown } from "./ads/DrawCountdown";
import { OfferStill, FreeSlidesStill } from "./ads/Stills";

void fontsReady;
const V = { width: 1080, height: 1920, fps: 30 } as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Folder name="Videos-9x16">
      <Composition id="HowItWorks" component={HowItWorks} durationInFrames={450} {...V} />
      <Composition id="FreeSlides" component={FreeSlides} durationInFrames={300} {...V} />
      <Composition id="DrawCountdown" component={DrawCountdown} durationInFrames={270} {...V} />
    </Folder>
    <Folder name="Stills">
      <Still id="OfferFeed" component={OfferStill} width={1080} height={1350} />
      <Still id="OfferStory" component={() => <OfferStill story />} width={1080} height={1920} />
      <Still id="FreeSlidesFeed" component={FreeSlidesStill} width={1080} height={1350} />
    </Folder>
  </>
);
