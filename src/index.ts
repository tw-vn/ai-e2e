export { TestParser } from './core/test-parser.js';
export type { ParsedSection, ParsedFile, ParserOutput } from './core/test-parser.js';

export { loadConfig, getDefaultConfig } from './core/config.js';
export type { AiE2eConfig } from './core/config.js';

export {
  runCursorAgent,
  buildPrompt,
  checkCursorCliInstalled,
  checkSpecChanged,
  saveSpecHash,
  computeSpecHash,
} from './core/cursor-agent.js';
export type { AgentOptions, AgentResult, BuildPromptOptions, SpecChangeResult } from './core/cursor-agent.js';
