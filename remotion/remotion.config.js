import { Config } from '@remotion/cli/config';

// PNG frames + explicit tv-range yuv420p: the default jpeg pipeline produces
// yuvj420p (full-range), which some players and Instagram re-encode with a
// visible color/contrast shift.
Config.setVideoImageFormat('png');
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
Config.setOverwriteOutput(true);
