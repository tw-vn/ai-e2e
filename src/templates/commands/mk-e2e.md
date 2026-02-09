# Goal

This is the instruction to run e2e test with the support of playwright mcp.

<terms>
  <term>
  `file`: a markdown format test prompt file inside `/src/cases`
  </term>
  <term>
  `title section`: headings `#`/`##`/`###`/`####`/`#####`
  </term>
  <term>
  `GIVEN-WHEN-THEN`: a line of test case in `GIVEN ... WHEN ... THEN ...` format
  </term>
  <term>
  `test section`: test code like `test("title") { ... }`
  </term>
</terms>

# Steps

You should follow the following steps to run the test:

<step0 name="timestamp">
Save the current time.
</step0>

<step1 name="parse">
Follow @test-parser rules to read `.md` inside `/src/cases`, and generate the test file in `tests/<name>/<name>.spec.ts`
</step1>

<step2 name="create_test_file">
According to the output from step1, every combination of `${file}-${Case title}`, there should be a playwright test case map to it
  Ensure `tests/<name>/` directory exists
  Ensure `tests/<name>/<name>.spec.ts` exists, create a new file if it doesn't exist
</step2>

<step3 name="record_plan_todo">
According to the output from step1, every combination of `${file}-${Case title}`, there should be a playwright test case map to it.
Deep thinking a plan, record it in `tests/<name>/plan.md` for all the combination to check the test existence and create test if not exist, follow think steps below:
  <think-step1 name="create_basic_structure">
    Breaks test cases into multiple functions(steps).
    <rule>
    Each title section that contains `Case` in title and have test prompt in GIVEN-WHEN-THEN format, should have a `test("title") { ... }` in the test file
    </rule>
    <rule>
    For each Non-Case section: ensure `function <normalizedTitle>() {}` exists
    </rule>
    <rule>
    For each case with empty body: mark as needs generation; and add the call for function if depends on the function.
    </rule>
  </think-step1>
  <think-step2 name="create_page_object">
  Analysis the `Given when Then` prompt to create the page object, and add it to the test file. Follow the @page-object rules to create pageObject file with basic class structure.
  </think-step2>
  <think-step3 name="generate_test_content">
  For each empty `test section` and `functions`, you MUST create a plan to generate the test content by **using playwright mcp**
  Don't generate test content in a big step, follow the dependency of the test section and functions, break it into multiple steps with mcp execution, and use the add comment `#TODO: Implement test logic` to mark the empty test section and functions.
  Every planned step need include every step below list and at the end of each step:
  <sub-step1 name="run_test_prompt_with_mcp">
  Follow @playwright-gen rules to run test prompt with playwright mcp and generate test content code based on the mcp execution.
  **IMPORTANT**: all planned running mcp steps need to mention the @playwright-gen rules.
  </sub-step1>
  <sub-step2 name="refactor_code">
  After code generated, follow the @playwright-testing rules to refactor the code, especially to fill the content in PageObject.
  **IMPORTANT**: all planned refactor steps need to mention the @playwright-testing rules.
  </sub-step2>
  <sub-step3 name="run_test">
  - Use `npm run test -- {test_name}.spec.ts` to run test in playwright format to check if the test is generated correctly.
  - If there is any test fail from playwright test, it might because the system/page is slightly changed, and not compatible with the test in the `${file}.spec.ts`, you MUST use the **playwright mcp** to run the failed `GIVEN-WHEN-THEN` again ONLY ONCE, to update the test code according the mcp execution.
  - If failures: re-run the failed prompt with MCP once and update the code
  - If still failing: stop and flag for review (do not loop again)
  </sub-step3>
  </think-step3>
</step3>

<step4 name="review_plan">
  - Review the plan in `tests/<name>/plan.md` to check if the plan is correct.
  - Summary all the steps add a todo list to the `tests/<name>/plan.md`
  - Then stop action to ask user to review.
</step4>

<step5 name="execute_plan">
Follow the plan in `tests/<name>/plan.md` to execute the test.
Update the Todo list in `tests/<name>/plan.md` to mark the step as completed when it is executed.
If you encounter any failures during testing, flag the corresponding task for review using `#TODO:` comments.

**YOU MUST ONLY CHANGE THE TEST CONTENT BASED ON THE PLAYWRIGHT EXECUTION! NEVER MAKE CHANGE BEFORE YOU RUN PLAYWRIGHT MCP!**
</step5>

<step6 name="get-execute-time">
Write the total time execution in plan.md file by comparing the current time to the time at step 0.
Create a locators.txt — Simple text format with all locators name:selector 
</step6>
