# QEC Orbit · v1.0.2 preview

**Review Air University course evaluations before sending them.** QEC Orbit is an independent browser extension by [M.UZAIR](https://github.com/uzair567c). It keeps answer profiles on your device and supports English and Urdu.

> [!WARNING]
> This is a **vibe-coded, AI-assisted preview**. It may contain bugs, and the live university portal has not been verified. Start with **Fill for review** and check your answers. **Submit all** sends real evaluations that Orbit cannot undo.

[Download v1.0.2](https://github.com/uzair567C/qec-orbit/releases/tag/v1.0.2) · [Creator](AUTHORS.md) · [Installation](#installation) · [Usage](#using-orbit) · [Privacy](PRIVACY.md) · [Testing](docs/TESTING.md) · [MIT license](LICENSE)

<p>
  <img src="docs/answers.png" alt="Default answer, comment and review controls in Lagoon" width="355">
  <img src="docs/urdu.png" alt="Right-to-left Urdu interface in Twilight" width="286">
</p>

## Installation

**Version 1.0.2 is a preview for personal testing.** Tests use simulated forms. Compatibility with the authenticated university portal has not been confirmed. Orbit is independent of Air University and has no university endorsement.

Download a package from [Releases](https://github.com/uzair567c/qec-orbit/releases) or build from the source below. Disable any older QEC autofill extension before you start. Use one copy at a time.

| Browser | How to install |
| --- | --- |
| Chrome 120+ | Extract the Chrome ZIP into a permanent folder. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Pick the folder containing `manifest.json`. |
| Edge or Brave | Use the Chrome ZIP with `edge://extensions` or `brave://extensions`. Compatibility is unverified. |
| Firefox desktop 140+ | Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select the unsigned XPI. Repeat after a restart. |

Minimum browser versions are manifest targets. The responsive interface supports narrow layouts. Firefox Android 142+ is experimental and untested. No signed mobile package is provided. Chrome mobile, Safari and iOS are outside this release.

## Using Orbit

1. Sign in to the QEC portal. Open a supported evaluation and select a subject. Grant portal access if prompted, then refresh the tab.
2. Set an answer and write your own comment. Preset comments start off. When you turn them on, the displayed sentence fills blank comment fields that have no matching custom note.
3. Add exceptions by course, teacher or question text. Matches are case-insensitive substrings. An optional question number starts at 1. Later matches win for ratings. Comments apply to the entire form. Conflicting custom comments stop the fill.
4. Choose **Fill for review**. Orbit can replace selected ratings. It preserves existing nonempty comments and leaves submission to you. Check that every answer reflects your experience.
5. **Submit all** is optional. After confirmation it starts at the first category and attempts all three, including categories other than the current one. Only use it where permitted. Keep the tab open. The portal box shows categories checked (0/3 to 3/3) and confirmed saves separately. A 3/3 result means all categories were scanned. Check the portal for remaining courses. Pause or stop from the popup. Already sent forms cannot be recalled.

If Orbit stops, check the portal before restarting. A missing confirmation does not prove a submission failed. The portal may already have saved it.

### Profiles and preferences

<img align="right" src="docs/profiles.png" width="235" alt="Profile editor and JSON backup controls">

- **Profiles** stores up to 20 named profiles with 80 rules each. Type a new name to create, duplicate or rename a profile.
- **Export JSON** backs up profiles, comments, rules, language and theme. **Import JSON** replaces those settings after validation and confirmation. Keep backups private.
- **History** shows the last 100 batch save acknowledgements on this browser. Manual submissions are excluded. Clear history at any time.
- **Settings** offers Lagoon, Twilight and Forest. Tap **اردو** to switch to the right-to-left interface. Language changes affect the interface and preset text, not the portal itself.

<br clear="right">

## Build from source

Use Node.js 22.15+ with npm. No package installation, account, API key or network connection is needed to build.

```sh
npm run build
npm test
```

The build creates unpacked directories under `dist/chrome` and `dist/firefox`, two ZIPs and an unsigned Firefox XPI. The Firefox ZIP and XPI contain the same files. GitHub Actions checks both archives and runs the test suite. It does not publish releases.

### Repository map

| Path | Purpose |
| --- | --- |
| `src/model.js` | Site checks, answer mapping, rule matching and backup validation |
| `src/panel.*`, `src/language.js` | Popup, profiles, themes and translations |
| `src/portal.js`, `src/receipt.js` | Form handling and portal save notifications |
| `src/worker.js` | Single-tab batch state and history |
| `build.mjs` | Icon rendering, browser manifests and ZIP packaging |
| `tests/` | Automated regression tests |

## Scope and limitations

Supported paths are `/QEC/p1.aspx`, `/QEC/p10.aspx` and `/QEC/p10a_learning_online_form.aspx` on `https://portals.au.edu.pk`. Orbit expects one identifiable subject selector, four-choice question groups with A–D values, letter labels or English agreement labels, optionally preceded by a Select placeholder, and a recognizable save button for batch mode. A changed layout, different wording or a missing save alert can halt automation. The checks cannot verify the meaning of every question or guarantee that all pending courses were found.

See [privacy](PRIVACY.md), [security reporting](SECURITY.md) and the [release notes](CHANGELOG.md). Code and original artwork are distributed under the [MIT License](LICENSE).
