import * as fs from 'fs';
import * as path from 'path';

interface ParsedSection {
  title: string;
  isCase: boolean;
  prompts: string[];
  dependOn: string[];
  level: number;
  normalizedName: string;
}

interface ParsedFile {
  sourcePath: string;
  testPath: string;
  sections: ParsedSection[];
}

interface ParserOutput {
  files: ParsedFile[];
}

export class TestParser {
  private srcDir: string;
  private testsDir: string;

  constructor(srcDir: string = 'src', testsDir: string = 'tests') {
    this.srcDir = srcDir;
    this.testsDir = testsDir;
  }

  normalizeTitle(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  parsePrompts(content: string): string[] {
    const lines = content.split('\n');
    const scenarios: string[] = [];
    let currentScenario: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ')) {
        const promptText = trimmed.substring(2); // Remove '- ' prefix

        // Check if it contains GIVEN, WHEN, THEN keywords or looks like a step
        if (
          promptText.includes('GIVEN') ||
          promptText.includes('WHEN') ||
          promptText.includes('THEN') ||
          promptText.includes('And ') ||
          promptText.includes('When ') ||
          promptText.includes('Then ')
        ) {
          // If this starts a new scenario (GIVEN), save previous and start new
          if (promptText.includes('GIVEN') && currentScenario.length > 0) {
            scenarios.push(currentScenario.join(' '));
            currentScenario = [];
          }

          currentScenario.push(promptText);
        }
      }
    }

    // Add the last scenario if exists
    if (currentScenario.length > 0) {
      scenarios.push(currentScenario.join(' '));
    }

    // If no GIVEN-WHEN-THEN structure found, treat all prompts as one scenario
    if (scenarios.length === 0 && currentScenario.length === 0) {
      const allPrompts: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ')) {
          const promptText = trimmed.substring(2);
          if (
            promptText.includes('GIVEN') ||
            promptText.includes('WHEN') ||
            promptText.includes('THEN') ||
            promptText.includes('And ') ||
            promptText.includes('When ') ||
            promptText.includes('Then ')
          ) {
            allPrompts.push(promptText);
          }
        }
      }
      if (allPrompts.length > 0) {
        scenarios.push(allPrompts.join(' '));
      }
    }

    return scenarios;
  }

  parseMarkdownFile(filePath: string): ParsedFile {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    const sections: ParsedSection[] = [];
    const fileName = path.basename(filePath, '.md');

    let currentSection: Partial<ParsedSection> | null = null;
    let currentContent: string[] = [];
    const sectionStack: ParsedSection[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      // Check for headers
      const headerMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (headerMatch) {
        // Save previous section if exists
        if (currentSection) {
          const prompts = this.parsePrompts(currentContent.join('\n'));
          const section: ParsedSection = {
            title: currentSection.title!,
            isCase: currentSection.isCase!,
            prompts,
            dependOn: currentSection.dependOn!,
            level: currentSection.level!,
            normalizedName: this.normalizeTitle(currentSection.title!),
          };
          sections.push(section);

          // Update stack for dependency tracking
          while (
            sectionStack.length > 0 &&
            sectionStack[sectionStack.length - 1].level >= section.level
          ) {
            sectionStack.pop();
          }
          sectionStack.push(section);
        }

        // Start new section
        const level = headerMatch[1].length;
        const title = headerMatch[2];
        const isCase = title.toLowerCase().includes('case');

        // Find dependencies (parent sections)
        const dependOn: string[] = [];
        for (let i = sectionStack.length - 1; i >= 0; i--) {
          if (sectionStack[i].level < level) {
            dependOn.push(sectionStack[i].title);
            break; // Only immediate parent
          }
        }

        currentSection = {
          title,
          isCase,
          level,
          dependOn,
        };
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }

    // Handle last section
    if (currentSection) {
      const prompts = this.parsePrompts(currentContent.join('\n'));
      const section: ParsedSection = {
        title: currentSection.title!,
        isCase: currentSection.isCase!,
        prompts,
        dependOn: currentSection.dependOn!,
        level: currentSection.level!,
        normalizedName: this.normalizeTitle(currentSection.title!),
      };
      sections.push(section);
    }

    return {
      sourcePath: filePath,
      testPath: path.join(this.testsDir, fileName, `${fileName}.spec.ts`),
      sections,
    };
  }

  parseAllMarkdownFiles(): ParserOutput {
    const files: ParsedFile[] = [];

    if (!fs.existsSync(this.srcDir)) {
      throw new Error(`Source directory ${this.srcDir} does not exist`);
    }

    const entries = fs.readdirSync(this.srcDir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.md')) {
        const filePath = path.join(this.srcDir, entry.name);
        try {
          const parsedFile = this.parseMarkdownFile(filePath);
          files.push(parsedFile);
        } catch (error) {
          console.error(`Error parsing ${filePath}:`, error);
        }
      }
    }

    return { files };
  }

  generateTestFile(parsedFile: ParsedFile): string {
    const imports = `import { test, expect } from '@playwright/test';`;

    const functions: string[] = [];
    const tests: string[] = [];

    for (const section of parsedFile.sections) {
      if (section.isCase) {
        // Generate test block(s) - one for each prompt sequence or one general test
        if (section.prompts.length > 0) {
          // Create separate tests for each GIVEN-WHEN-THEN sequence
          section.prompts.forEach((prompt, index) => {
            const testTitle =
              section.prompts.length > 1
                ? `${section.title} - ${index + 1}`
                : section.title;

            const dependencies = section.dependOn
              .map(dep => {
                const depSection = parsedFile.sections.find(
                  s => s.title === dep
                );
                return depSection
                  ? `  await ${depSection.normalizedName}();`
                  : '';
              })
              .filter(Boolean)
              .join('\n');

            const promptComment = `  // ${prompt.replace(/\s+/g, ' ')}`;
            const testBody = dependencies
              ? `${dependencies}\n\n${promptComment}\n  // TODO: Implement test logic`
              : `${promptComment}\n  // TODO: Implement test logic`;

            tests.push(`test('${testTitle}', async ({ page }) => {
${testBody}
});`);
          });
        } else {
          // Fallback for sections without prompts
          const dependencies = section.dependOn
            .map(dep => {
              const depSection = parsedFile.sections.find(s => s.title === dep);
              return depSection
                ? `  await ${depSection.normalizedName}();`
                : '';
            })
            .filter(Boolean)
            .join('\n');

          const testBody = dependencies
            ? `${dependencies}\n\n  // TODO: Implement test logic`
            : '  // TODO: Implement test logic';

          tests.push(`test('${section.title}', async ({ page }) => {
${testBody}
});`);
        }
      } else {
        // Generate function
        const dependencies = section.dependOn
          .map(dep => {
            const depSection = parsedFile.sections.find(s => s.title === dep);
            return depSection ? `  await ${depSection.normalizedName}();` : '';
          })
          .filter(Boolean)
          .join('\n');

        const promptComments =
          section.prompts.length > 0
            ? section.prompts
                .map(p => `  // ${p.replace(/\s+/g, ' ')}`)
                .join('\n') + '\n'
            : '';

        const functionBody = dependencies
          ? `${dependencies}\n\n${promptComments}  // TODO: Implement function logic`
          : `${promptComments}  // TODO: Implement function logic`;

        functions.push(`async function ${section.normalizedName}() {
${functionBody}
}`);
      }
    }

    return [imports, '', ...functions, '', ...tests].join('\n');
  }

  parseExistingTestFile(filePath: string): {
    functions: Set<string>;
    tests: Set<string>;
  } {
    const functions = new Set<string>();
    const tests = new Set<string>();

    if (!fs.existsSync(filePath)) {
      return { functions, tests };
    }

    const content = fs.readFileSync(filePath, 'utf-8');

    // Parse existing functions
    const functionMatches = content.matchAll(/async function (\w+)\s*\(/g);
    for (const match of functionMatches) {
      functions.add(match[1]);
    }

    // Parse existing tests
    const testMatches = content.matchAll(/test\s*\(\s*['"`]([^'"`]+)['"`]/g);
    for (const match of testMatches) {
      tests.add(match[1]);
    }

    return { functions, tests };
  }

  generateIdempotentTestFile(parsedFile: ParsedFile): string {
    const existing = this.parseExistingTestFile(parsedFile.testPath);
    const imports = `import { test, expect } from '@playwright/test';`;

    const functions: string[] = [];
    const tests: string[] = [];

    for (const section of parsedFile.sections) {
      if (section.isCase) {
        // Generate test block(s) - one for each prompt sequence or one general test
        if (section.prompts.length > 0) {
          // Create separate tests for each GIVEN-WHEN-THEN sequence
          section.prompts.forEach((prompt, index) => {
            const testTitle =
              section.prompts.length > 1
                ? `${section.title} - ${index + 1}`
                : section.title;

            // Skip if test already exists
            if (existing.tests.has(testTitle)) {
              console.log(`  Skipping existing test: ${testTitle}`);
              return;
            }

            const dependencies = section.dependOn
              .map(dep => {
                const depSection = parsedFile.sections.find(
                  s => s.title === dep
                );
                return depSection
                  ? `  await ${depSection.normalizedName}();`
                  : '';
              })
              .filter(Boolean)
              .join('\n');

            const promptComment = `  // ${prompt.replace(/\s+/g, ' ')}`;
            const testBody = dependencies
              ? `${dependencies}\n\n${promptComment}\n  // TODO: Implement test logic`
              : `${promptComment}\n  // TODO: Implement test logic`;

            tests.push(`test('${testTitle}', async ({ page }) => {
${testBody}
});`);
          });
        } else {
          // Fallback for sections without prompts
          if (existing.tests.has(section.title)) {
            console.log(`  Skipping existing test: ${section.title}`);
            continue;
          }

          const dependencies = section.dependOn
            .map(dep => {
              const depSection = parsedFile.sections.find(s => s.title === dep);
              return depSection
                ? `  await ${depSection.normalizedName}();`
                : '';
            })
            .filter(Boolean)
            .join('\n');

          const testBody = dependencies
            ? `${dependencies}\n\n  // TODO: Implement test logic`
            : '  // TODO: Implement test logic';

          tests.push(`test('${section.title}', async ({ page }) => {
${testBody}
});`);
        }
      } else {
        // Generate function only if it doesn't exist
        if (existing.functions.has(section.normalizedName)) {
          console.log(
            `  Skipping existing function: ${section.normalizedName}`
          );
          continue;
        }

        const dependencies = section.dependOn
          .map(dep => {
            const depSection = parsedFile.sections.find(s => s.title === dep);
            return depSection ? `  await ${depSection.normalizedName}();` : '';
          })
          .filter(Boolean)
          .join('\n');

        const promptComments =
          section.prompts.length > 0
            ? section.prompts
                .map(p => `  // ${p.replace(/\s+/g, ' ')}`)
                .join('\n') + '\n'
            : '';

        const functionBody = dependencies
          ? `${dependencies}\n\n${promptComments}  // TODO: Implement function logic`
          : `${promptComments}  // TODO: Implement function logic`;

        functions.push(`async function ${section.normalizedName}() {
${functionBody}
}`);
      }
    }

    // If file exists, preserve existing content and append new items
    if (fs.existsSync(parsedFile.testPath)) {
      const existingContent = fs.readFileSync(parsedFile.testPath, 'utf-8');

      // Append new functions and tests to existing content
      const newContent = [existingContent.trim()];

      if (functions.length > 0) {
        newContent.push('', ...functions);
      }

      if (tests.length > 0) {
        newContent.push('', ...tests);
      }

      return newContent.join('\n');
    } else {
      // Generate new file
      return [imports, '', ...functions, '', ...tests].join('\n');
    }
  }

  ensureTestStructure(parsedFile: ParsedFile): void {
    const testDir = path.dirname(parsedFile.testPath);

    // Ensure test directory exists
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
      console.log(`Created directory: ${testDir}`);
    }

    // Generate idempotent test content
    const testContent = this.generateIdempotentTestFile(parsedFile);

    if (!fs.existsSync(parsedFile.testPath)) {
      fs.writeFileSync(parsedFile.testPath, testContent);
      console.log(`Created test file: ${parsedFile.testPath}`);
    } else {
      // Only update if there are new functions or tests to add
      const existing = this.parseExistingTestFile(parsedFile.testPath);
      const hasNewContent = parsedFile.sections.some(section => {
        if (section.isCase) {
          return !existing.tests.has(section.title);
        } else {
          return !existing.functions.has(section.normalizedName);
        }
      });

      if (hasNewContent) {
        fs.writeFileSync(parsedFile.testPath, testContent);
        console.log(
          `Updated test file with new content: ${parsedFile.testPath}`
        );
      } else {
        console.log(`Test file is up to date: ${parsedFile.testPath}`);
      }
    }
  }

  run(): ParserOutput {
    const output = this.parseAllMarkdownFiles();

    console.log('Parsed structure:');
    console.log(JSON.stringify(output, null, 2));
    console.log('\nProcessing test files:');

    // Ensure test structure
    for (const file of output.files) {
      console.log(`\nProcessing: ${file.sourcePath}`);
      this.ensureTestStructure(file);
    }

    console.log('\n✅ Test parsing completed successfully!');
    console.log('\nSummary:');
    console.log(`- Processed ${output.files.length} markdown file(s)`);
    console.log(
      `- Generated ${output.files.reduce((acc, f) => acc + f.sections.length, 0)} section(s)`
    );
    console.log(
      `- Created ${output.files.reduce((acc, f) => acc + f.sections.filter(s => s.isCase).length, 0)} test case(s)`
    );
    console.log(
      `- Created ${output.files.reduce((acc, f) => acc + f.sections.filter(s => !s.isCase).length, 0)} helper function(s)`
    );

    return output;
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const parser = new TestParser();
  parser.run();
}
