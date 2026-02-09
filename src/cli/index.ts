#!/usr/bin/env node

import { program } from 'commander';
import { initCommand } from './commands/init.js';
import { generateCommand } from './commands/generate.js';

program
  .name('ai-e2e')
  .description('AI-powered E2E test generation using Cursor CLI')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize ai-e2e in current project')
  .option('-f, --force', 'Overwrite existing files')
  .action(initCommand);

program
  .command('execute')
  .description('Execute test generation, validation, and auto-fix from markdown specification')
  .option('-i, --input <path>', 'Spec file or directory containing spec files', 'src/cases')
  .option('-o, --output <dir>', 'Output directory for tests', 'tests')
  .option('-m, --model <name>', 'Cursor model to use', 'auto')
  .option('-f, --force', 'Force regeneration even if spec unchanged')
  .option('--dry-run', 'Show the prompt without executing Cursor agent')
  .option('--timeout <ms>', 'Timeout for Cursor agent in milliseconds', '300000')
  .option('--ci', 'CI mode: skip user review steps and execute automatically')
  .option('--validate-only', 'Only validate existing tests, do not generate new ones')
  .action(generateCommand);

program.parse();
