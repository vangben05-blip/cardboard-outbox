import { Config } from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('swangle');       // software GL, works without a GPU
Config.setVideoImageFormat('jpeg'); Config.setJpegQuality(95);
Config.setCrf(17); Config.setDelayRenderTimeoutInMilliseconds(120000); Config.setOverwriteOutput(true);
