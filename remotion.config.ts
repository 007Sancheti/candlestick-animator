import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setConcurrency(4);
Config.overrideWebpackConfig((c) => ({
  ...c,
  module: {
    ...c.module,
    rules: [
      ...(c.module?.rules ?? []),
      { test: /\.json$/, type: 'json' },
    ],
  },
}));
