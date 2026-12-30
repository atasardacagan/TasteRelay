# Contributing to TasteRelay

Use fictional data in tests, issues, pull requests and screenshots. Keep real listening records, credentials, session details, transfer CSVs and progress files private.

## Build and test

Use Node.js 24 or later. No packages are needed for the build or the default tests.

```sh
node build.mjs
node --test
```

Commit the rebuilt `TasteRelay.html` alongside its sources. The tests compare the shipped page with the build, exercise its embedded worker and check for network calls and persistent storage. Reference ZIPs are generated in memory by the tests.

## Code map

| File | Responsibility |
| --- | --- |
| `src/core.mjs` | Music-only event collection, UTC windows, scoring, curation and exports |
| `src/import.mjs` | Allowlisted files, ZIP bounds, decompression and checksums |
| `src/worker.js` | Background analysis and the deterministic demo |
| `src/transfer.mjs` | List comparison, listening share and validated progress files |
| `src/art.js` | Local canvas artwork |
| `src/copy.js` | English and Turkish strings |
| `src/ui.js`, `src/page.html`, `src/style.css` | Browser interactions, markup and responsive layout |

The build joins plain scripts and strips named function exports. Keep shared functions dependency-free. The browser starts a worker using the embedded core and worker scripts. Keep raw records in that worker. Use text nodes for imported strings. Avoid network dependencies, persistent storage and account actions. Add a small numerical example and a regression test for any ranking change.

## Browser checks

To run the optional integration script, make the `playwright` package and Chromium available in a separate development environment. With Playwright on Node’s module path, run `node qa/browser.cjs`. Set the environment variable `BROWSER_CHANNEL` to `chrome` to use an installed Chrome instead of Playwright Chromium. The script opens the local file in an isolated offline context. It checks layout, bilingual navigation, date changes, list editing, downloads, CSV comparison, progress restoration, invalid input and clearing.

For a manual review, open the HTML file with the network disconnected. Try both languages, keyboard navigation, a narrow window, changes to the artist cap and a calendar month. Confirm that manual choices survive period changes. Check both sides of the artwork. Save progress, clear the app, restore the list, and export remaining tracks. Reconnect only if testing an external link and use fictional data.

Confirm that the README screenshots use the built-in demo. Do not attach archives or reports from real accounts.
