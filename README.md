# Playwright E2E Test Automation Framework

An AI-powered Playwright end-to-end testing framework with TypeScript. This framework uses Cursor AI and Playwright MCP to generate test automation from natural language specifications.

## 🤖 AI-Powered Test Generation

Generate Playwright test cases from markdown specifications using the `/mk-e2e` command in Cursor.

### How It Works

1. **Write test specifications** in markdown (`src/cases/*.md`)
2. **Run `/mk-e2e`** command in Cursor
3. **AI generates complete tests** with Page Object Models
4. **Tests validated** with Playwright MCP browser automation

### Example Workflow

**Markdown Specification** (`src/cases/03-test-playwright-sourcelab-web-2.md`):

```markdown
- Feature: Complete checkout flow successfully
  - Background:
    - Given the user is on the login page
    - And the user logs in with standard_user / secret_sauce

  - Scenario: Successfully purchase "Sauce Labs Fleece Jacket"
    - When the user adds Sauce Labs Fleece Jacket to the cart
    - And the user navigates to the cart page
    - And the user clicks the checkout button
    - And the user enters checkout information
    - Then the checkout overview page should be displayed
    - When the user clicks the finish button
    - Then the order confirmation page should be displayed (take screenshot)
```

**Generated Files** (by AI):

```
tests/03-test-playwright-sourcelab-web-2/
├── 03-test-playwright-sourcelab-web-2.spec.ts    # Test implementation
├── pages/                                         # Page Object Models
│   ├── LoginPage.ts
│   ├── InventoryPage.ts
│   ├── CartPage.ts
│   ├── CheckoutInfoPage.ts
│   ├── CheckoutOverviewPage.ts
│   └── CheckoutCompletePage.ts
├── locators.txt                                   # All locators used
└── plan.md                                        # Execution plan & results
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher, v20+ recommended)
- npm

### Installation

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests with visible browser
npm run test:headed

# Run tests with Playwright UI
npm run test:ui

# Debug tests
npm run test:debug

# Show test report
npm run test:report
```

## 📖 Available Scripts

### Testing
- `npm test` - Run all tests (headless)
- `npm run test:headed` - Run with visible browser
- `npm run test:ui` - Playwright UI mode
- `npm run test:debug` - Debug mode
- `npm run test:report` - View test report

### Code Quality
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run type-check` - TypeScript type checking
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check formatting

## 🎯 Using with Cursor IDE

### Main Command

**`/mk-e2e`** - Complete test generation workflow:
1. Parses markdown test specifications
2. Uses Playwright MCP to explore the web application
3. Generates test code based on actual browser interactions
4. Creates Page Object Models
5. Runs tests and validates results
6. Creates locators.txt with all discovered selectors

### Example Usage

```
/mk-e2e @src/cases/03-test-playwright-sourcelab-web-2.md
```

The AI will:
- Navigate to the target website using Playwright MCP
- Discover and validate all locators
- Generate robust test code
- Create Page Objects following best practices
- Run the test and verify it passes

## 📁 Project Structure

```
.
├── .cursor/
│   ├── rules/              # AI assistance rules
│   │   ├── test-parser.mdc         # Parse markdown specs
│   │   ├── playwright-gen.mdc      # Generate with MCP
│   │   ├── playwright-testing.mdc  # Testing best practices
│   │   ├── page-object.mdc         # Page Object patterns
│   │   ├── typescript-coding.mdc   # TypeScript standards
│   │   └── code-quality.mdc        # Code quality rules
│   └── commands/
│       └── mk-e2e.md       # Main test generation command
├── src/
│   ├── cases/              # Markdown test specifications
│   └── tools/
│       └── test-parser.ts  # Test specification parser
├── tests/                  # Generated Playwright tests
│   └── <test-name>/
│       ├── <test-name>.spec.ts     # Test implementation
│       ├── pages/                  # Page Object Models
│       ├── plan.md                 # Test generation plan
│       └── locators.txt            # Locator references
├── playwright.config.ts    # Playwright configuration
├── tsconfig.json          # TypeScript configuration
├── eslint.config.js       # ESLint configuration
└── package.json           # Dependencies and scripts
```

## 📝 Writing Test Specifications

Test specifications use GIVEN-WHEN-THEN or Feature/Scenario format:

### Example 1: GIVEN-WHEN-THEN Format

```markdown
# Login Flow

- GIVEN a user visits the login page
- WHEN the user enters valid credentials
- THEN the user is redirected to the dashboard

## Successful Login Case

- WHEN user enters "username" and "password"
- AND clicks the login button
- THEN dashboard page is displayed (take screenshot)
```

### Example 2: Feature/Scenario Format

```markdown
- Feature: User Authentication
  - Background:
    - Given the user is on the login page

  - Scenario: Successful login
    - When the user enters valid credentials
    - Then the user sees the dashboard
```

### Key Features

- **Page Objects**: Automatically generated for maintainability
- **MCP Validation**: Locators verified against live browser
- **Screenshots**: Add `(take screenshot)` for visual evidence
- **Test Plans**: Detailed execution plans in `plan.md`
- **Locator Documentation**: All selectors documented in `locators.txt`

## 🌐 Browser Support

Tests run on Chromium by default. Configure additional browsers in `playwright.config.ts`:

- Chromium (Chrome/Edge)
- Firefox
- WebKit (Safari)

## 🎓 Learning Resources

- [Playwright Documentation](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Page Object Model Pattern](https://playwright.dev/docs/pom)
- [Cursor AI Documentation](https://cursor.sh/docs)

## 📄 License

ISC

## 🙏 Acknowledgments

- Built with [Playwright](https://playwright.dev/)
- Powered by [Cursor AI](https://cursor.sh/)
- Browser automation via [Playwright MCP](https://github.com/microsoft/playwright-mcp)
