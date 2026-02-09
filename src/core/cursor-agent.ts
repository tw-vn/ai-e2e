import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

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

export function buildPrompt(
  specPath: string,
  testsDir: string,
  options: BuildPromptOptions = {}
): string {
  const specContent = fs.readFileSync(specPath, 'utf-8');
  const specName = path.basename(specPath, '.md');
  const testDir = `${testsDir}/${specName}`;
  const testFile = `${testDir}/${specName}.spec.ts`;

  const skipReviewNote = options.skipReview
    ? '\n**NOTE: Running in CI mode - skip user review steps and execute automatically.**'
    : '';

  const validateOnlyNote = options.validateOnly
    ? '\n**NOTE: Running in validate-only mode - only validate existing tests, do not generate new ones.**'
    : '';

  return `You are an AI-powered E2E test generator and validator. Follow the instructions below and the rules in .cursor/rules/ directory.
${skipReviewNote}${validateOnlyNote}

# Task
Generate, validate, and auto-fix E2E tests from the markdown specification.

# Spec File: ${specPath}
# Test Output Directory: ${testDir}/

# Specification Content:
\`\`\`markdown
${specContent}
\`\`\`

# Execution Steps

## Step 1: Parse Specification
Follow @test-parser rules to parse the markdown specification.
- Identify all test cases (sections with "Case" in title)
- Extract GIVEN-WHEN-THEN prompts
- Map dependencies between sections

## Step 2: Create/Update Test Structure
- Ensure directory exists: ${testDir}/
- Ensure test file exists: ${testFile}
- Create pages/ directory for Page Objects
- For each Case section: create a \`test("title", async ({ page }) => { ... })\`
- For each non-Case section: create helper functions

## Step 3: Create Execution Plan
Create ${testDir}/plan.md with:
- List of all test cases to generate/validate
- Dependencies between tests
- Page Objects needed
- Todo checklist for tracking progress

## Step 4: Generate Test Content with MCP
For each test case that needs implementation:

### 4a. Use Playwright MCP
- Follow @playwright-gen rules
- Use browser_navigate, browser_snapshot, browser_click, browser_type tools
- **IMPORTANT**: Never use browser_take_screenshot, use browser_snapshot instead
- Close browser after each test scenario

### 4b. Generate Code from MCP Execution
- Create Page Objects following @page-object rules
- Use locators discovered from MCP browser automation
- Follow @playwright-testing rules for best practices
- Use chaining and filtering for robust locators

### 4c. Run Tests to Validate
\`\`\`bash
npm run test -- ${specName}.spec.ts
\`\`\`

### 4d. Auto-Fix on Failure
If tests fail:
1. Re-run the failed GIVEN-WHEN-THEN with Playwright MCP **ONCE**
2. Update test code based on MCP execution
3. Re-run tests to verify fix
4. If still failing: add #TODO comment and continue (do not loop)

## Step 5: Finalize
- Update plan.md with execution results and timing
- Create ${testDir}/locators.txt with all locators in format: name:selector
- Mark all completed items in plan.md

# Rules References
- @test-parser - Parse markdown specifications
- @playwright-gen - Use Playwright MCP for browser automation
- @playwright-testing - Test best practices and locator strategies
- @page-object - Page Object Model patterns

# Important
- **ONLY change test content based on actual Playwright MCP execution**
- **Never assume locators - always verify with browser_snapshot**
- **Each test must be independent**
- **Use Page Objects for maintainability**

Begin by reading the specification and creating the execution plan.`;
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
      shell: true,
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
