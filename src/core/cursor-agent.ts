import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';

export interface AgentOptions {
  model?: string;
  outputFormat?: 'text' | 'json' | 'stream-json';
  force?: boolean;
  timeout?: number;
  cwd?: string;
}

export interface AgentResult {
  success: boolean;
  exitCode: number | null;
  output?: string;
  error?: string;
}

export interface BuildPromptOptions {
  skipReview?: boolean;
  validateOnly?: boolean;
}

export interface SpecChangeResult {
  changed: boolean;
  reason: string;
  currentHash: string;
}

export function computeSpecHash(specContent: string): string {
  return crypto.createHash('md5').update(specContent).digest('hex');
}

export function checkSpecChanged(specPath: string, testsDir: string): SpecChangeResult {
  const specContent = fs.readFileSync(specPath, 'utf-8');
  const currentHash = computeSpecHash(specContent);
  const specName = path.basename(specPath, '.md');
  const hashFile = path.join(testsDir, specName, '.spec-hash');

  if (!fs.existsSync(hashFile)) {
    return { changed: true, reason: 'No previous hash found (first run)', currentHash };
  }

  const previousHash = fs.readFileSync(hashFile, 'utf-8').trim();

  if (previousHash === currentHash) {
    return { changed: false, reason: 'Spec content unchanged', currentHash };
  }

  return { changed: true, reason: 'Spec content has changed', currentHash };
}

export function saveSpecHash(specPath: string, testsDir: string, hash: string): void {
  const specName = path.basename(specPath, '.md');
  const testDir = path.join(testsDir, specName);

  if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
  }

  const hashFile = path.join(testDir, '.spec-hash');
  fs.writeFileSync(hashFile, hash);
}

export function buildPrompt(
  specPath: string,
  testsDir: string,
  options: BuildPromptOptions = {}
): string {
  const specContent = fs.readFileSync(specPath, 'utf-8');
  const specName = path.basename(specPath, '.md');
  const testDir = `${testsDir}/${specName}`;
  const testFile = `${testDir}/${specName}.spec.ts`;

  const modeNotes: string[] = [];
  if (options.skipReview) {
    modeNotes.push('**CI MODE**: Skip user review steps (step4) and execute automatically.');
  }
  if (options.validateOnly) {
    modeNotes.push('**VALIDATE-ONLY MODE**: Only validate existing tests, do not generate new ones.');
  }

  const modeSection = modeNotes.length > 0
    ? `\n# Mode\n${modeNotes.join('\n')}\n`
    : '';

  return `You are an AI-powered E2E test generator. Execute the following workflow based on the mk-e2e command.
${modeSection}
# Target Spec
- **Spec File**: ${specPath}
- **Test Output Directory**: ${testDir}/
- **Test File**: ${testFile}

# Specification Content
\`\`\`markdown
${specContent}
\`\`\`

# Workflow (based on mk-e2e command)

## Terms
- \`file\`: the markdown test prompt file
- \`title section\`: headings (#/##/###/####/#####)
- \`GIVEN-WHEN-THEN\`: test case format
- \`test section\`: code like \`test("title") { ... }\`

## Step 0: Timestamp
Save the current time for execution tracking.

## Step 1: Parse
Follow @test-parser rules to parse the spec file.
- Read the markdown specification
- Generate test structure in \`${testFile}\`

## Step 2: Create Test File
For every \`\${file}-\${Case title}\` combination:
- Ensure \`${testDir}/\` directory exists
- Ensure \`${testFile}\` exists (create if needed)

## Step 3: Record Plan & Todo
Create \`${testDir}/plan.md\` with detailed execution plan:

### 3.1 Create Basic Structure
- Each section with "Case" in title + GIVEN-WHEN-THEN → \`test("title") { ... }\`
- Each non-Case section → \`function <normalizedTitle>() {}\`
- Mark empty cases as "needs generation"

### 3.2 Create Page Objects
- Analyze GIVEN-WHEN-THEN prompts
- Follow @page-object rules to create PageObject files in \`${testDir}/pages/\`

### 3.3 Generate Test Content Plan
For each empty test section/function, plan generation using **Playwright MCP**:

#### Sub-step: Run with MCP
- Follow @playwright-gen rules
- Use browser_navigate, browser_snapshot, browser_click, browser_type
- **NEVER use browser_take_screenshot** (use browser_snapshot instead)
- Close browser after each scenario

#### Sub-step: Refactor Code
- Follow @playwright-testing rules
- Fill PageObject content with discovered locators
- Use chaining and filtering for robust locators

#### Sub-step: Run Test
- Run: \`npm run test -- ${specName}.spec.ts\`
- If test fails: re-run the failed GIVEN-WHEN-THEN with MCP **ONCE**
- If still failing: add \`#TODO:\` comment and continue (no infinite loops)

## Step 4: Review Plan
${options.skipReview ? '**SKIPPED (CI mode)** - Execute immediately without user review.' : '- Review plan.md for correctness\n- Summarize steps as todo list\n- Pause for user review before execution'}

## Step 5: Execute Plan
- Follow the plan in \`${testDir}/plan.md\`
- Update todo list as steps complete
- Flag failures with \`#TODO:\` comments

**CRITICAL: ONLY change test content based on Playwright MCP execution! NEVER guess locators!**

## Step 6: Finalize
- Write total execution time in plan.md
- Create \`${testDir}/locators.txt\` with format: \`locator_name:selector\`

# Rules References
- @test-parser - Parse markdown specifications
- @playwright-gen - Playwright MCP browser automation
- @playwright-testing - Test best practices
- @page-object - Page Object Model patterns

Begin execution now.`;
}

export function runCursorAgent(prompt: string, options: AgentOptions = {}): Promise<AgentResult> {
  return new Promise((resolve) => {
    const args: string[] = ['-p'];

    const model = options.model || 'auto';
    args.push('--model', model);

    if (options.force !== false) {
      args.push('--force');
    }

    if (options.outputFormat) {
      args.push('--output-format', options.outputFormat);
    }

    args.push(prompt);

    const child: ChildProcess = spawn('agent', args, {
      stdio: 'inherit',
      cwd: options.cwd || process.cwd(),
    });

    let timeoutId: NodeJS.Timeout | undefined;

    if (options.timeout) {
      timeoutId = setTimeout(() => {
        child.kill('SIGTERM');
        resolve({
          success: false,
          exitCode: null,
          error: `Agent timed out after ${options.timeout}ms`,
        });
      }, options.timeout);
    }

    child.on('close', (code) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      resolve({
        success: code === 0,
        exitCode: code,
      });
    });

    child.on('error', (err) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      resolve({
        success: false,
        exitCode: null,
        error: err.message,
      });
    });
  });
}

export function checkCursorCliInstalled(): boolean {
  try {
    const result = spawn('agent', ['--version'], { stdio: 'pipe' });
    return result.pid !== undefined;
  } catch {
    return false;
  }
}
