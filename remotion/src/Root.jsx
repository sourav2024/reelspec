import React from 'react';
import { Composition } from 'remotion';
import { VIDEO } from './theme.js';
import { Reel } from './Reel.jsx';
import { PipelineDemoReel } from './PipelineDemoReel.jsx';
import { PromoReel } from './PromoReel.jsx';
import { CharsTestSheet } from './CharsTestSheet.jsx';
import { Chars3DTestSheet } from './Chars3DTestSheet.jsx';
import { Chars3DSweep } from './Chars3DSweep.jsx';
import binarySearch from './specs/binary-search.js';
import pipelineDemo from './specs/pipeline-demo.js';
import promoReel from './specs/promo-reel.js';

/**
 * Two kinds of composition live here:
 *
 *  - algorithm reels drive the generic <Reel> player from a step-timeline spec
 *    (specs/binary-search.js is the reference);
 *  - synthetic reels get a bespoke component per topic that reuses the shell
 *    (PipelineDemoReel + specs/pipeline-demo.js is the reference pair).
 *
 * The test sheets are render-as-a-still tools, not deliverables: render one
 * whenever a rig or pose changes, BEFORE trusting the change in a video.
 * Anything using the 3D rig needs `--gl=angle` on the render/still command.
 */
export const RemotionRoot = () => (
  <>
    <Composition
      id="binary-search"
      component={Reel}
      durationInFrames={Math.round(binarySearch.duration * VIDEO.fps)}
      fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height}
      defaultProps={{ spec: binarySearch }}
    />
    <Composition
      id="pipeline-demo"
      component={PipelineDemoReel}
      durationInFrames={Math.round(pipelineDemo.duration * VIDEO.fps)}
      fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height}
      defaultProps={{ spec: pipelineDemo }}
    />
    <Composition
      id="promo-reel"
      component={PromoReel}
      durationInFrames={Math.round(promoReel.duration * VIDEO.fps)}
      fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height}
      defaultProps={{ spec: promoReel }}
    />
    <Composition
      id="chars-testsheet"
      component={CharsTestSheet}
      durationInFrames={30} fps={30} width={1080} height={1920}
    />
    <Composition
      id="chars3d-testsheet"
      component={Chars3DTestSheet}
      durationInFrames={30} fps={30} width={1080} height={1920}
    />
    <Composition
      id="chars3d-sweep"
      component={Chars3DSweep}
      durationInFrames={30} fps={30} width={1080} height={1920}
    />
  </>
);
