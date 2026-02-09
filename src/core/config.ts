import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

export interface AiE2eConfig {
  specsDir: string;
  testsDir: string;
  cursorOptions: {
    outputFormat: 'text' | 'json' | 'stream-json';
    timeout: number;
  };
}

const DEFAULT_CONFIG: AiE2eConfig = {
  specsDir: 'src/cases',
  testsDir: 'tests',
  cursorOptions: {
    outputFormat: 'text',
    timeout: 300000,
  },
};

export async function loadConfig(cwd: string = process.cwd()): Promise<AiE2eConfig> {
  const configPaths = [
    path.join(cwd, 'ai-e2e.config.js'),
    path.join(cwd, 'ai-e2e.config.mjs'),
  ];

  for (const configPath of configPaths) {
    if (fs.existsSync(configPath)) {
      const configUrl = pathToFileURL(configPath).href;
      const userConfig = await import(configUrl);
      const config = userConfig.default || userConfig;
      return {
        ...DEFAULT_CONFIG,
        ...config,
        cursorOptions: {
          ...DEFAULT_CONFIG.cursorOptions,
          ...(config.cursorOptions || {}),
        },
      };
    }
  }

  return DEFAULT_CONFIG;
}

export function getDefaultConfig(): AiE2eConfig {
  return { ...DEFAULT_CONFIG };
}
