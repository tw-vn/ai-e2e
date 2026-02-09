import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface InitOptions {
  force?: boolean;
}

function getTemplatesDir(): string {
  return path.resolve(__dirname, '../../../templates');
}

function copyDir(src: string, dest: string, force: boolean): number {
  let copiedCount = 0;

  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copiedCount += copyDir(srcPath, destPath, force);
    } else {
      if (fs.existsSync(destPath) && !force) {
        console.log(chalk.yellow(`  Skipped (exists): ${destPath}`));
      } else {
        fs.copyFileSync(srcPath, destPath);
        console.log(chalk.green(`  Created: ${destPath}`));
        copiedCount++;
      }
    }
  }

  return copiedCount;
}

function createDefaultConfig(cwd: string, force: boolean): boolean {
  const configPath = path.join(cwd, 'ai-e2e.config.js');

  if (fs.existsSync(configPath) && !force) {
    console.log(chalk.yellow(`  Skipped (exists): ${configPath}`));
    return false;
  }

  const configContent = `/** @type {import('ai-e2e').AiE2eConfig} */
export default {
  specsDir: 'src/cases',
  testsDir: 'tests',
  cursorOptions: {
    outputFormat: 'text',
    timeout: 300000,
  },
};
`;

  fs.writeFileSync(configPath, configContent);
  console.log(chalk.green(`  Created: ${configPath}`));
  return true;
}

export async function initCommand(options: InitOptions): Promise<void> {
  const cwd = process.cwd();
  const templatesDir = getTemplatesDir();
  const force = options.force || false;

  console.log(chalk.bold('\nInitializing ai-e2e...\n'));

  if (!fs.existsSync(templatesDir)) {
    console.log(
      chalk.red(
        `Templates directory not found at ${templatesDir}. Package may not be installed correctly.`
      )
    );
    process.exit(1);
  }

  console.log(chalk.cyan('Copying Cursor rules...'));
  const rulesDir = path.join(cwd, '.cursor', 'rules');
  const rulesCopied = copyDir(path.join(templatesDir, 'rules'), rulesDir, force);

  console.log(chalk.cyan('\nCopying Cursor commands...'));
  const commandsDir = path.join(cwd, '.cursor', 'commands');
  const commandsCopied = copyDir(path.join(templatesDir, 'commands'), commandsDir, force);

  console.log(chalk.cyan('\nCreating configuration...'));
  const configCreated = createDefaultConfig(cwd, force);

  console.log(chalk.cyan('\nCreating specs directory...'));
  const specsDir = path.join(cwd, 'src', 'cases');
  if (!fs.existsSync(specsDir)) {
    fs.mkdirSync(specsDir, { recursive: true });
    console.log(chalk.green(`  Created: ${specsDir}`));
  } else {
    console.log(chalk.yellow(`  Exists: ${specsDir}`));
  }

  console.log(chalk.bold.green('\nInitialization complete!'));
  console.log(
    `\n${chalk.cyan('Files created:')} ${rulesCopied + commandsCopied + (configCreated ? 1 : 0)}`
  );

  console.log(chalk.bold('\nNext steps:'));
  console.log('  1. Create a test specification in src/cases/my-test.md');
  console.log('  2. Run: ai-e2e generate src/cases/my-test.md');
  console.log('  3. Or use /mk-e2e command in Cursor IDE');

  console.log(chalk.bold('\nExample specification:'));
  console.log(chalk.gray(`
  # Login Flow

  ## Case: Successful Login
  - GIVEN a user visits the login page
  - WHEN the user enters valid credentials
  - THEN the user is redirected to the dashboard
  `));
}
