# Verification

Run `npm run build` and then `npm test` from the project root. Tests exercise URL restrictions, profile validation, rule precedence, scale mapping, session ownership, duplicate protection, pause and stop, dialog filtering and browser manifests.

## Local browser checks

The Windows development checks used isolated browser profiles. The production packages were loaded independently. Separate test copies used an HTTP loopback origin with fictional data. No student credentials or live submissions were used.

| Environment | Checks |
| --- | --- |
| Chrome 159 desktop | Unpacked installation, popup, language and color switch, profile duplication, rule creation, review without POST, cancel, confirmed run, pause, resume, three POSTs, history and clearing |
| Firefox 162 desktop | Temporary XPI installation, simulated three-category run initiated by a test harness, save dialogs and mixed-case route changes |
| Narrow layout | Chrome at 355 pixels wide with Urdu text. This is a layout check, not a mobile-device test. |

The v1.0.1 toolbar was also opened directly in desktop Chrome. Local batch tests check the on-page category counter separately from the saved form count.

## Manual regression checklist

1. Use an authorized test system or local fixture. Include one course and two questions per category. Include a checked Select placeholder and labels A through D with numeric values. Also test four radios without a placeholder and a save response containing “saved successfully”.
2. Select B, add a rule for question 2 of the course with answer D and a custom comment. Check that review fills B and D, preserves an existing comment and performs no POST.
3. Cancel batch confirmation. Check that no POST was sent. Confirm in a fresh fixture, pause, resume and check for one submission in each category.
4. Simulate a failed save, a genuine five-answer group without a placeholder, a second save button and an unexpected redirect. Verify that none are treated as success.
5. Export settings, change a profile, import and confirm restoration. Try malformed input and verify that the current profiles stay intact.
6. Check keyboard access, Urdu layout and the three themes. Inspect history for category and time only.

Before advertising production support, verify current form markup, save behavior, access permissions and allowed usage on an authorized university test account. Do not use real student submissions as test data.
