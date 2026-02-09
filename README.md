# ai-e2e

AI-powered E2E test generation CLI using Cursor. Generate Playwright tests from natural language specifications.

## Features

- Generate Playwright test cases from markdown specifications
- Uses Cursor's headless agent for CI/CD pipeline integration
- Automatic Page Object Model generation
- Browser automation via Playwright MCP

## Installation

```bash
npm install ai-e2e
```

Or install globally:

```bash
npm install -g ai-e2e
```

### Prerequisites

- Node.js v18 or higher
- [Cursor CLI](https://cursor.com/docs/cli/installation) installed and authenticated
- Playwright browsers installed (`npx playwright install`)

## Quick Start

### 1. Initialize in your project

```bash
ai-e2e init
```

This will:
- Copy Cursor rules to `.cursor/rules/`
- Copy the `mk-e2e` command to `.cursor/commands/`
- Create `ai-e2e.config.js` configuration file
- Create `src/cases/` directory for test specifications

### 2. Write a test specification

Create a markdown file in `src/cases/`:

```markdown
# Login Flow

## Case: Successful Login
- GIVEN a user visits the login page at https://example.com/login
- WHEN the user enters "testuser" in the username field
- AND the user enters "password123" in the password field
- AND the user clicks the login button
- THEN the user is redirected to the dashboard (take screenshot)
```

### 3. Generate tests

```bash
ai-e2e generate src/cases/login-flow.md
```

This will invoke Cursor's headless agent to:
- Parse the specification
- Navigate the website using Playwright MCP
- Generate test code with Page Objects
- Validate the tests pass

### 4. Run the tests

```bash
npm test
```

## CLI Commands

### `ai-e2e init`

Initialize ai-e2e in the current project.

```bash
ai-e2e init [options]

Options:
  -f, --force    Overwrite existing files
```

### `ai-e2e generate <spec>`

Generate tests from a markdown specification.

```bash
ai-e2e generate <spec> [options]

Arguments:
  spec           Path to the markdown specification file

Options:
  -o, --output <dir>    Output directory for tests (default: "tests")
  --dry-run             Show the prompt without executing Cursor agent
  --timeout <ms>        Timeout in milliseconds (default: "300000")
```

## Configuration

Create `ai-e2e.config.js` in your project root:

```javascript
export default {
  specsDir: 'src/cases',
  testsDir: 'tests',
  cursorOptions: {
    outputFormat: 'text',
    timeout: 300000,
  },
};
```

## CI/CD Integration

### GitHub Actions

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
      
      - name: Install Cursor CLI
        run: curl https://cursor.com/install -fsS | bash
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      
      - name: Generate E2E Tests
        env:
          CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
        run: npx ai-e2e generate src/cases/smoke-tests.md
      
      - name: Run tests
        run: npm test
```

## Writing Test Specifications

Test specifications use a GIVEN-WHEN-THEN format:

### Basic Format

```markdown
# Feature Name

## Case: Test Case Title
- GIVEN [precondition]
- WHEN [action]
- AND [additional action]
- THEN [expected result]
```

### With Screenshots

Add `(take screenshot)` to capture visual evidence:

```markdown
- THEN the dashboard page is displayed (take screenshot)
```

### Feature/Scenario Format

```markdown
- Feature: User Authentication
  - Background:
    - Given the user is on the login page

  - Scenario: Successful login
    - When the user enters valid credentials
    - Then the user sees the dashboard
```

## Generated Output

For a spec file `src/cases/login-flow.md`, the tool generates:

```
tests/login-flow/
├── login-flow.spec.ts      # Test implementation
├── pages/                   # Page Object Models
│   ├── LoginPage.ts
│   └── DashboardPage.ts
├── plan.md                  # Execution plan & results
└── locators.txt             # All locators used
```

## Using with Cursor IDE

You can also use the `/mk-e2e` command directly in Cursor:

```
/mk-e2e @src/cases/login-flow.md
```

## Programmatic Usage

```typescript
import { TestParser, runCursorAgent, buildPrompt } from 'ai-e2e';

const parser = new TestParser('src/cases', 'tests');
const parsed = parser.parseMarkdownFile('src/cases/login.md');

const prompt = buildPrompt('src/cases/login.md', 'tests');
const result = await runCursorAgent(prompt, { force: true });
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Type check
npm run type-check

# Lint
npm run lint
```

## License

ISC
