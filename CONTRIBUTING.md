# Contributing to TasteRelay

Run `node build.mjs` and `node --test` with Node.js 24 or later. Commit the regenerated TasteRelay.html with your source changes. No package install is required.

- Keep parsing in src/import.mjs, ranking in src/core.mjs and browser interactions in src/ui.js.
- Provide both English and Turkish strings. Keep the app usable offline and preserve the single-file build.
- Generate fictional records for tests. Never attach personal archives, real listening data, session details or account screenshots to issues or pull requests.
- Explain ranking changes with a small example and a regression test.

## Browser checklist

Open TasteRelay.html locally with the network disconnected. Try the demo in both languages. Switch periods and views, filter by a name, export CSV and clear the profile. Check keyboard focus and a narrow window. Before testing external links, reconnect and use fictional JSON. Check that a search opens only after a click.

## Good first contributions

- Improve keyboard navigation and screen reader announcements.
- Add a fixture for an unrecognized Spotify export format.
- Compare two date ranges side by side.
