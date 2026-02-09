import * as fs from 'node:fs';
import * as path from 'node:path';
import chalk from 'chalk';
import { loadConfig } from '../../core/config.js';
import {
  buildPrompt,
  runCursorAgent,
  checkSpecChanged,
  saveSpecHash,
} from '../../core/cursor-agent.js';

interface GenerateOptions {
  input?: string;
  output?: string;
  model?: string;
  force?: boolean;
  dryRun?: boolean;
  timeout?: string;
  ci?: boolean;
  validateOnly?: boolean;
}

function getSpecFiles(inputPath: string): string[] {
  const stats = fs.statSync(inputPath);

  if (stats.isFile()) {
    if (inputPath.endsWith('.md')) {
      return [inputPath];
    }
    throw new Error(`Input file must be a markdown file (.md): ${inputPath}`);
  }

  if (stats.isDirectory()) {
    const files = fs.readdirSync(inputPath)
      .filter(file => file.endsWith('.md'))
      .map(file => path.join(inputPath, file));

    if (files.length === 0) {
      throw new Error(`No markdown files found in directory: ${inputPath}`);
    }
    return files;
  }

  throw new Error(`Invalid input path: ${inputPath}`);
}

export async function generateCommand(options: GenerateOptions): Promise<void> {
  const cwd = process.cwd();
  const inputPath = path.isAbsolute(options.input || '')
    ? options.input!
    : path.join(cwd, options.input || 'src/cases');

  console.log(chalk.bold('\nAI E2E Test Generator & Validator\n'));

  if (!fs.existsSync(inputPath)) {
    console.log(chalk.red(`Input path not found: ${inputPath}`));
    process.exit(1);
  }

  let specFiles: string[];
  try {
    specFiles = getSpecFiles(inputPath);
  } catch (error) {
    console.log(chalk.red((error as Error).message));
    process.exit(1);
  }

  console.log(chalk.cyan(`Found ${specFiles.length} spec file(s):`));
  specFiles.forEach(f => console.log(chalk.gray(`  - ${f}`)));
  console.log();

  const config = await loadConfig(cwd);
  const testsDir = options.output || config.testsDir;
  const timeout = parseInt(options.timeout || String(config.cursorOptions.timeout), 10);
  const ciMode = options.ci || false;
  const validateOnly = options.validateOnly || false;

  const model = options.model || 'auto';
  const forceRegenerate = options.force || false;

  console.log(chalk.cyan('Configuration:'));
  console.log(`  Input: ${inputPath}`);
  console.log(`  Tests output: ${testsDir}`);
  console.log(`  Model: ${model}`);
  console.log(`  Timeout: ${timeout}ms`);
  console.log(`  Force regenerate: ${forceRegenerate ? 'yes' : 'no (skip unchanged specs)'}`);
  console.log(`  CI mode: ${ciMode ? 'enabled (skip review)' : 'disabled'}`);
  console.log(`  Validate only: ${validateOnly ? 'yes' : 'no'}`);

  const rulesDir = path.join(cwd, '.cursor', 'rules');
  if (!fs.existsSync(rulesDir)) {
    console.log(chalk.yellow('\nWarning: .cursor/rules/ directory not found.'));
    console.log(chalk.yellow('Run "ai-e2e init" first to set up the required rules.'));
    if (!ciMode) {
      const proceed = await askToProceed();
      if (!proceed) {
        console.log(chalk.red('Aborted.'));
        process.exit(1);
      }
    }
  }

  const results: { file: string; success: boolean; skipped?: boolean }[] = [];

  for (const specPath of specFiles) {
    const specName = path.basename(specPath, '.md');
    console.log(chalk.cyan(`\n${'─'.repeat(60)}`));
    console.log(chalk.bold(`Processing: ${specName}`));
    console.log(chalk.cyan('─'.repeat(60)));

    const changeResult = checkSpecChanged(specPath, testsDir);

    if (!forceRegenerate && !changeResult.changed) {
      console.log(chalk.yellow(`\n⊘ Skipped: ${changeResult.reason}`));
      console.log(chalk.gray(`  Use --force to regenerate anyway`));
      results.push({ file: specName, success: true, skipped: true });
      continue;
    }

    if (changeResult.changed) {
      console.log(chalk.gray(`  Change detected: ${changeResult.reason}`));
    }

    const prompt = buildPrompt(specPath, testsDir, {
      skipReview: ciMode,
      validateOnly,
    });

    if (options.dryRun) {
      console.log(chalk.yellow('\n[DRY RUN] Prompt for this spec:\n'));
      console.log(chalk.gray('─'.repeat(40)));
      console.log(prompt);
      console.log(chalk.gray('─'.repeat(40)));
      results.push({ file: specName, success: true });
      continue;
    }

    console.log(chalk.gray('\nThe agent will:'));
    console.log(chalk.gray('  1. Parse the specification'));
    console.log(chalk.gray('  2. Generate/update tests using Playwright MCP'));
    console.log(chalk.gray('  3. Run tests to validate'));
    console.log(chalk.gray('  4. Auto-fix failures (retry once)'));
    console.log(chalk.gray('  5. Create locators.txt and update plan.md\n'));

    const result = await runCursorAgent(prompt, {
      model,
      force: true,
      outputFormat: config.cursorOptions.outputFormat,
      timeout,
      cwd,
    });

    results.push({ file: specName, success: result.success });

    if (result.success) {
      saveSpecHash(specPath, testsDir, changeResult.currentHash);
      console.log(chalk.green(`\n✓ ${specName} completed successfully`));
      console.log(chalk.gray(`  Output: ${testsDir}/${specName}/`));
    } else {
      console.log(chalk.red(`\n✗ ${specName} failed`));
      if (result.error) {
        console.log(chalk.red(`  Error: ${result.error}`));
      }
    }
  }

  console.log(chalk.bold('\n' + '═'.repeat(60)));
  console.log(chalk.bold('Summary'));
  console.log('═'.repeat(60));

  const successful = results.filter(r => r.success && !r.skipped).length;
  const skipped = results.filter(r => r.skipped).length;
  const failed = results.filter(r => !r.success).length;

  results.forEach(r => {
    if (r.skipped) {
      console.log(`  ${chalk.yellow('⊘')} ${r.file} ${chalk.gray('(unchanged)')}`);
    } else {
      const icon = r.success ? chalk.green('✓') : chalk.red('✗');
      console.log(`  ${icon} ${r.file}`);
    }
  });

  console.log();
  const parts: string[] = [];
  if (successful > 0) parts.push(chalk.green(`Passed: ${successful}`));
  if (skipped > 0) parts.push(chalk.yellow(`Skipped: ${skipped}`));
  if (failed > 0) parts.push(chalk.red(`Failed: ${failed}`));
  console.log(`  ${parts.join('  ')}`);

  if (options.dryRun) {
    console.log(chalk.yellow('\nDry run complete. No agent was executed.'));
  } else if (failed > 0) {
    console.log(chalk.red('\nSome specs failed. Check the output above for details.'));
    process.exit(1);
  } else if (skipped === results.length) {
    console.log(chalk.yellow('\nAll specs unchanged. Use --force to regenerate.'));
  } else {
    console.log(chalk.bold.green('\nAll specs completed successfully!'));
  }
}

async function askToProceed(): Promise<boolean> {
  return new Promise((resolve) => {
    process.stdout.write('Proceed anyway? (y/N) ');
    process.stdin.once('data', (data) => {
      const answer = data.toString().trim().toLowerCase();
      resolve(answer === 'y' || answer === 'yes');
    });
    setTimeout(() => resolve(false), 30000);
  });
}
