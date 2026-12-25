# QEC Orbit privacy policy

Version 1.0.0 · Maintainer [M.UZAIR](https://github.com/uzair567c)

## What the extension reads

Orbit checks whether the active tab is a supported Air University evaluation page. On those pages it uses visible form controls, course and teacher text, question labels and save notifications to apply your choices. It checks for a password field to stop on login screens. It does not read password values or access browser cookies.

## Where data goes

The extension has no analytics, advertisements, tracking identifiers, cloud sync or developer-operated backend. When you submit an evaluation, including through a confirmed batch, the university portal receives the form through your existing signed-in session. The university controls its own storage of submissions. Opening the optional GitHub link takes you to GitHub.

## What stays on your device

- Browser extension storage holds named profiles, answer preferences, comments, exception text, appearance and language until you change or remove them.
- History holds up to 100 confirmed batch events. Each contains a timestamp and category number. No course names, teacher names, answers or comments are saved in that history.
- During a batch, session storage holds the tab identifier, profile snapshot, current step, timing and previously processed course keys. Orbit removes batch state when it stops or finishes. An interrupted session may retain it until the browser session ends. A portal session marker contains a timestamp for recognizing a save alert.
- Export creates a plain JSON file containing settings, including personal comments and rule text. It excludes history. Anyone with access to this file can read it.

## Your controls

Use **History → Clear history** or edit and delete profiles in **Profiles**. Remove the extension and its data through browser settings to clear the entire local installation. Delete exported files separately. Avoid storing sensitive information on a shared computer. Stopping Orbit does not retract university submissions.

## Permissions

Storage supports profiles, batch progress and history. The portal host permission enables extension access to the university host. Content scripts run on QEC paths, and the form handler checks the three recognized pages. No all-sites permission is requested.

Report privacy concerns privately through the [security instructions](SECURITY.md). Never send login credentials or identifying student records.
