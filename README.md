# TasteRelay

**Bring your listening habits to YouTube Music.** Open a Spotify export to find the tracks you keep coming back to, even when you never saved them. TasteRelay runs locally in one HTML file.

[**Download the project ZIP**](https://github.com/atasardacagan/TasteRelay/archive/refs/heads/main.zip) · [Türkçe rehber](README.tr.md) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

## Try it in a minute

1. Extract the ZIP and open **TasteRelay.html** in a recent desktop browser. No installation or sign-in.
2. Select **Try a demo** to explore fictional plays, or **Open ZIP or JSON** to choose a Spotify export.
3. Compare **90 days** with **All time**. **Starter mix** picks up to 30 songs and limits each artist to two tracks. Switch to **Artists** for a shortlist of musicians.
4. With your own data, open **YT Music ↗** beside a result. Check the artist and recording before you like a song or follow an artist. The artist picker may only offer a subset of artists.

TasteRelay never plays songs or changes your accounts. You choose which suggestions to act on. Spotify play dates, counts and recommendation models stay out of YouTube Music.

## Which data should I request?

At [Spotify account privacy](https://www.spotify.com/account/privacy/), request **Extended streaming history**. Optionally request **Account data** and select both ZIPs together. Reopening the file picker replaces the analysis. If a ZIP fails, extract it and select all matching JSON files at once.

| File | Use |
| --- | --- |
| Streaming_History_Audio*.json or endsong*.json | Extended plays, skips and completion when available |
| StreamingHistory_music*.json or StreamingHistory*.json | Standard history fallback |
| YourLibrary.json | Optional boost for saved tracks |

Standard and extended records often overlap. Any usable extended history takes precedence for the entire selection. Partial extended exports can therefore omit periods. Identical artist, title, timestamp and duration tuples count once. Matching uses normalized artist and title text, so alternate spellings may split tracks and identically named recordings may merge.

## How ranking works

The date window ends on the latest valid music date in the export, in UTC. Known skips, identifiable private sessions, podcasts, audiobooks and unfinished plays shorter than 30 seconds are excluded. A completed short track still counts. Standard history may omit these flags.

- Each play earns one point per minute up to four, multiplied by 1.25 when marked completed.
- Each distinct listening day adds two points per track. A matching saved track gets a 15% bonus on the total.
- Artist scores sum track scores. A bar shows the score relative to the first result in the filtered view.

These rules are transparent heuristics. TasteRelay does not infer genre labels or reproduce either service’s algorithm. CSV exports the full filtered view. In artist view the track column is a representative song and plays are artist totals.

## Privacy and compatibility

The downloaded app has no analytics, remote libraries or persistent browser storage. Analysis can run with the network disconnected. External links open only on request. A YouTube Music search sends the selected search terms to Google. Closing the tab or clearing the analysis leaves any exported CSV on your device. Keep exports and CSV files private.

Use a browser with DecompressionStream support for raw DEFLATE. Stored and deflated ordinary ZIPs are supported. Extract encrypted, ZIP64 or unsupported archives yourself. Limits are 100 MB per JSON and 400 MB total uncompressed. Large selections may be slow or exceed device memory. Use trusted exports only.

## Development

Node.js 24 or newer. No npm install. Edit the files under [src](src), then run these commands from the project root.

```sh
node build.mjs
node --test
```

The build embeds the styles and scripts into TasteRelay.html. Tests generate synthetic history and ZIPs in memory. See [CONTRIBUTING.md](CONTRIBUTING.md) for the browser checklist.

Independent community project. No affiliation with Spotify or Google.
