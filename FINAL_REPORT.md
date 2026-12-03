# Software Engineering Practice Work 
## AI-driven Software Engineering — Smart Campus Room Availability Checker

**Updated: December 3, 2026**

## 1. Project Overview

The Smart Campus Room Availability Checker is a React and TypeScript application developed for Software Engineering Practice Work . It allows users to select a campus room and a time interval, then checks room availability using fictional room and booking data. The application also provides a short explanation of the availability result.

The system has two main responsibilities. First, the deterministic availability checker evaluates booking rules and makes the final availability decision. Second, the explanation feature describes the result in simple language. The explanation feature does not create bookings or change the availability decision.

The project uses React, TypeScript, Vite, and Tailwind CSS. Vitest and React Testing Library are used for automated testing.

**Project objective:** Apply AI-driven software engineering practices to inspect, improve, test, and review an existing software application while preserving its original business logic.

## 2. Task #01 — Baseline System

The baseline application includes:

- A pure room availability checker.
- Fictional room and booking data.
- Time conversion and validation helpers.
- A React user interface.
- Room filters for capacity and equipment.
- Availability results and room schedules.
- An explanation feature.

The checker validates time intervals, rejects past requests, limits bookings to 120 minutes, rejects blocked rooms, and detects overlapping bookings. It also allows bookings when one booking ends exactly when another begins.

The application uses fictional data and does not require a backend, database, authentication system, or booking creation functionality.

The baseline system was inspected before making changes. Existing functionality and project requirements were considered during implementation.

**Status: COMPLETED**

## 3. Task #02 — Feature Definition and Acceptance Criteria

The main booking acceptance criteria are:

- **AC1:** Reject invalid time intervals and past requests.
- **AC2:** Reject booking durations longer than 120 minutes.
- **AC3:** Reject blocked rooms.
- **AC4:** Reject overlapping bookings but allow endpoint touching.
- **AC5:** Do not modify room or booking fixture data during availability checks.
- **AC6:** Provide clear feedback in the user interface.
- **AC7:** Allow capacity and equipment filters to narrow the room list without changing availability rules.

The explanation feature has additional requirements:

- Validate explanation input.
- Handle adapter errors and timeouts safely.
- Keep explanation output separate from the confirmed availability result.
- Never allow an explanation to change the deterministic booking decision.

These criteria guided implementation, testing, and code review.

**Status: COMPLETED**

## 4. Task #03 — Explain Availability Implementation

The explanation feature processes a deterministic `CheckResult` and provides explanatory text for different availability outcomes.

It supports explanations for:

- Available rooms.
- Blocked rooms.
- Invalid time intervals.
- Past start times.
- Bookings longer than 120 minutes.
- Overlapping bookings.
- Missing rooms.
- Unknown validation reasons.

Input validation checks for missing or empty values, malformed time labels, control characters in room labels, and room labels longer than 80 characters.

The application uses a local `mockLlmAdapter`. It does not connect to an external LLM or API.

The `explainWithFallback` function handles adapter failures, error results, and timeouts. If the explanation process fails, the application displays a safe fallback message.

The default explanation timeout is five seconds.

The availability result and explanation are maintained separately. Therefore, an explanation error cannot change a confirmed availability decision.

**Status: COMPLETED**

## 5. Task #04 — Prompt Engineering

AI assistance was used throughout the development process to support project inspection, testing, code review, implementation planning, and error handling.

The prompting workflow included:

1. Inspecting the existing project structure and source code.
2. Identifying potential defects and testing scenarios.
3. Reviewing the deterministic availability logic.
4. Preparing a minimal fix plan.
5. Implementing approved improvements.
6. Adding regression tests.
7. Reviewing explanation errors and timeout handling.
8. Updating project documentation and the final report.

The prompts emphasized the following principles:

- Inspect actual project files before making recommendations.
- Preserve existing booking rules.
- Distinguish confirmed defects from possible future risks.
- Avoid unrelated changes.
- Do not claim tests passed without execution results.
- Avoid adding unnecessary external APIs or exposing API keys.
- Keep the deterministic checker as the source of truth.

AI assistance supported development and review, while implementation and verification were checked against the actual project files and test results.

**Status: COMPLETED**

## 6. Task #05 — Testing and Test Results

Automated testing was performed using Vitest and React Testing Library.

Testing covered:

- Room availability rules.
- Time interval validation.
- Booking duration limits.
- Overlapping bookings.
- Room filters.
- Explanation input validation.
- Explanation classification.
- Adapter errors and rejected promises.
- Simulated timeouts.
- Safe fallback behavior.
- Separation between availability results and explanations.

The latest full test execution on December 3, 2026, produced the following results:

| Test file | Passed tests |
|---|---:|
| `RoomAvailabilityChecker.test.tsx` | 16 |
| `checker.test.ts` | 66 |
| `roomFilters.test.ts` | 20 |
| `explainer.test.ts` | 29 |
| **Total** | **131 / 131** |

Command used:

```powershell
npm test
```

**Result: All 4 test files passed. All 131 tests passed.**

### Production Build Verification

The production build was also executed successfully on December 3, 2026.

Command used:

```powershell
npm run build
```

Build results:

- Vite version: 5.4.8.
- 1574 modules transformed.
- Production files generated in the `dist` directory.
- Build completed successfully in 6.58 seconds.

An outdated `caniuse-lite` warning appeared during the build. It did not prevent successful compilation.

**Status: COMPLETED**

## 7. Task #06 — AI Code Review

An AI-assisted code review was performed on the availability checker, time parsing, explanation logic, React component state, error handling, and test coverage.

The review examined:

- Input validation.
- Numeric time values.
- Invalid and malformed input.
- Explanation adapter failures.
- Timeout handling.
- Separation of availability and explanation state.
- Potential reliability and security concerns.
- Missing regression test scenarios.

The review identified two confirmed defects in the original validation logic and several explanation-related issues and design risks.

Findings were classified as confirmed defects, design concerns, or possible future risks. This distinction helped avoid presenting unverified problems as actual failures.

The review findings were used to prepare and implement improvements in the following task.

**Status: COMPLETED**

## 8. Task #07 — Fixes and Regression Testing

Two confirmed defects in `src/lib/checker.ts` were fixed.

### Fix 1 — Numeric Validation

The `validateInterval` function now requires `start`, `end`, and `currentTime` to be finite integers before applying the existing interval rules.

This prevents invalid values such as `NaN`, infinity, and fractional numbers from passing validation unexpectedly.

### Fix 2 — Time Field Parsing

The `toMinutesFromFields` function now trims input strings and validates that each complete field contains only digits before converting it.

This prevents malformed values with valid numeric prefixes and additional characters from being accepted.

Existing range validation and the special `24:00` boundary were preserved.

### Regression Testing

New tests were added to cover:

- `NaN` values.
- Infinite values.
- Fractional values.
- Malformed time strings.
- Whitespace around valid input.
- Valid time boundaries.

Additional improvements were made to explanation input validation, adapter failure handling, timeout handling, and UI fallback behavior.

These changes preserve the deterministic checker as the only source of availability decisions.

No external API or API key was added.

**Status: COMPLETED**

## 9. Task #08 — Improve Validation Feedback for Duration Over 120 Minutes

This task improved the user-facing validation message when a booking request exceeds the maximum permitted duration.

The original message was:

```text
Booking cannot be longer than 120 minutes.
```

The new message is:

```text
Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.
```

The original validation rule was preserved:

```ts
if (req.end - req.start > 120) {
  return {
    available: false,
    reason: 'Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.',
  };
}
```

The expected behavior remains:

- A booking lasting exactly 120 minutes is accepted.
- A booking lasting 121 minutes is rejected.
- Bookings longer than 120 minutes remain unavailable.
- Existing booking data and availability rules are preserved.

The regression test in `src/lib/checker.test.ts` was updated to verify the 121-minute scenario and the new validation message.

The explanation classifier in `src/lib/explainer.ts` was also updated to recognize the new message while maintaining compatibility with the previous wording.

The corresponding test in `src/lib/explainer.test.ts` verifies the correct `too_long` classification.

### GitHub Issue Tracking

Two issues were created:

- **Issue #1:** Improve validation feedback for duration greater than 120 minutes.
- **Issue #2:** Add a regression test for a 121-minute duration.

Both issues were linked to Pull Request #3.

The implementation, testing, and GitHub integration were completed. Pull Request #3 was successfully merged into the `main` branch.

**Status: COMPLETED**

## 10. Test Cases SC-01–SC-14

The following table summarizes the tested scenarios and their verification status.

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| SC-01 | Explain an available room | Explanation includes room and requested times | PASS |
| SC-02 | Room label is exactly 80 characters | Accept input | PASS |
| SC-03 | Room label is 81 characters | Reject input with a validation error | PASS |
| SC-04 | Malformed time labels and room label content | Reject malformed explanation input | PASS |
| SC-05 | Explain an overlap result | Identify overlap without inventing booking details | PASS |
| SC-06 | Explain a blocked-room result | Explain that the room is blocked | PASS |
| SC-07 | Simulated mock adapter rejects | Return a safe fallback | PASS |
| SC-08 | Mock adapter returns an error result | Return a safe fallback without exposing internal details | PASS |
| SC-09 | Simulated adapter exceeds timeout | Return a safe fallback after timeout | PASS |
| SC-10 | Explanation fails after checker returns Unavailable | Preserve Unavailable and show a separate explanation fallback | PASS |
| SC-11 | Real external API failure or timeout | Verify actual remote service failure handling | NOT VERIFIED |
| SC-12 | Empty or missing explanation input | Reject invalid input and provide feedback | PARTIAL |
| SC-13 | Booking duration is exactly 120 minutes | Accept the booking request | PASS |
| SC-14 | Booking duration is 121 minutes | Reject the request and display the new validation message | PASS |

The automated test suite passed all 131 tests across four files.

SC-11 is not verified because the project does not integrate a real external service. SC-12 is partially covered because the related UI submission scenario does not have a dedicated end-to-end test.

These limitations do not invalidate the implemented local functionality or the passing automated tests.

## 11. AI Code Review Findings CR-01–CR-05

| ID | Severity | Finding | Status |
|---|---|---|---|
| CR-01 | Medium | Non-finite or fractional values could pass interval comparisons, including `NaN`. | FIXED — finite integer validation and regression tests added. |
| CR-02 | Medium | `parseInt` accepted numeric prefixes and ignored trailing malformed characters. | FIXED — complete field validation and regression tests added. |
| CR-03 | Low | Empty time fields could be formatted as `00:00` in an explanation. | REMAINING LIMITATION — not implemented. |
| CR-04 | Low | Reason classification depends on human-readable messages and may be affected by wording changes. | REMAINING DESIGN LIMITATION — structured reason codes were not introduced. |
| CR-05 | Low | A slow asynchronous adapter could return an outdated explanation after the user changes the selected room or time. | FUTURE RISK — relevant if a slower or remote adapter is introduced. |

The two confirmed checker defects, CR-01 and CR-02, were fixed and covered by regression tests.

The remaining findings were documented as limitations or future improvements. They were not represented as fixed when no implementation change had been made.

## 12. Reflection

This project demonstrated how AI-assisted software engineering can support the development and improvement of an existing application.

AI assistance was used for project inspection, implementation planning, explanation logic, test scenario design, code review, and documentation.

An important principle throughout the work was preserving the deterministic availability checker. The explanation feature was kept separate so that generated or fallback text could never change the actual booking decision.

The review process helped identify input validation problems and improve reliability through regression testing.

The duration-feedback task also demonstrated that a small user-facing improvement can be implemented without changing the underlying business rules.

The project highlighted the importance of human oversight, test execution, clear acceptance criteria, and accurate documentation. AI-generated suggestions must be checked against actual source code and execution results.

## 13. Limitations and Conclusion

The project successfully implements the required room availability checking and explanation functionality using React and TypeScript.

The deterministic checker remains the single source of truth for availability decisions. The explanation feature uses a local mock adapter and safe fallback behavior.

The following limitations remain documented:

- No real external LLM or API integration is included.
- Real remote service failures and network timeouts are therefore not verified.
- The empty-time-field explanation issue (CR-03) remains a possible improvement.
- Reason classification still depends on message patterns (CR-04).
- Stale asynchronous responses are a future risk if a slower adapter is introduced (CR-05).

These limitations are documented honestly and do not prevent the current application from performing its implemented functionality.

### Final Verification Results

| Verification item | Result |
|---|---|
| Project implementation | COMPLETED |
| Acceptance criteria implementation | COMPLETED |
| Explanation feature | COMPLETED |
| Prompt engineering workflow | COMPLETED |
| Automated testing | 131 / 131 PASSED |
| AI-assisted code review | COMPLETED |
| Confirmed checker defects | FIXED |
| Duration validation feedback | COMPLETED |
| Production build | SUCCESSFUL |
| GitHub issues #1 and #2 | LINKED TO MERGED PR |
| Pull Request #3 | MERGED INTO MAIN |

### Final Conclusion

**All required tasks for Software Engineering Practice Work #11 have been completed.**

The project was implemented and improved, the AI-assisted code review was performed, confirmed defects were fixed, regression tests were added, and the full automated test suite passed all 131 tests.

The production build completed successfully. The final implementation was pushed to GitHub and Pull Request #3 was successfully merged into the `main` branch.

The project demonstrates the practical use of AI-assisted software engineering while maintaining deterministic business logic, automated verification, and clear documentation of technical limitations.

**Final Status: COMPLETED**