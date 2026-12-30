# TasteRelay

## Connect Spotify and YouTube Music directly

Download and extract the full project. Open **TasteRelay.cmd** on Windows or run `node connect.mjs` with Node.js 24+. If needed, open the private link printed in your terminal. Keep that link private. The stand-alone HTML remains the offline edition described below.

1. On the [Spotify Dashboard](https://developer.spotify.com/dashboard), register the exact redirect `http://127.0.0.1:43827/spotify` for your personal Web API app. Enter its Client ID and connect with Spotify. No Spotify secret required.
2. Enable [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com), configure Google consent and add yourself as a test user if testing. Create a [Desktop OAuth client](https://console.cloud.google.com/apis/credentials), choose the downloaded client JSON on the local screen and connect the correct channel. This is client configuration. No song file is needed.
3. Choose top tracks, saved songs or your own playlists. Auto-match sends title and artist to YouTube. Review alternatives and omissions, name the list and explicitly approve. Each group of up to 50 creates a new private YouTube playlist. Resume a partial batch before moving on. YouTube Music displays eligible music only. API quotas apply. Likes and subscriptions stay unchanged.

Use only on a trusted personal machine. Spotify access is read-only. YouTube requires a broad management permission. Credentials are held in memory. Disconnect and close the server when done. Revoke access on [Google](https://myaccount.google.com/connections) and [Spotify](https://www.spotify.com/account/apps/). Never commit client files. Run `node qa/connect.cjs` with the optional Playwright environment to test both providers using local fixtures.

## Offline edition

**Build a YouTube Music starter mix from the songs you actually return to on Spotify.** Explore an old month, rediscover unsaved favorites, and see how much of your listening a small playlist covers. One offline HTML file, in English and Turkish.

[**Türkçe**](README.tr.md) · [Open the HTML file on GitHub](TasteRelay.html) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

![TasteRelay showing 30 picks covering 77% of the demo’s plays, a monthly chart and a generated record sleeve](docs/profile.jpg)

## Try it before your Spotify export arrives

1. On GitHub open [TasteRelay.html](TasteRelay.html) and choose **Download raw file**, or use **Code → Download ZIP** on the project page and extract the folder.
2. Open **TasteRelay.html** in a recent desktop browser. No installation, server, or account needed.
3. Select **Try the demo**. The fictional 90-day history has 718 eligible plays. Its first 30 picks cover 77% of those plays. Change the limit to 10 and compare.
4. Choose **Hidden favorites** or click a month. Use **Why this track?** to inspect the counts behind a pick. Select the cover to design a 1600 × 1600 PNG. Side B shows the first ten titles and artists.

The app does not play music, connect accounts, or transfer a recommendation algorithm. You decide which recordings to add.

## Build your own list

Request **Extended streaming history** at [Spotify account privacy](https://www.spotify.com/account/privacy/). Also request **Account data** if you want library matching. Select all ZIPs together or drop them on the opening screen. For a failed ZIP, extract the matching JSON files first.

| Input | What it adds |
| --- | --- |
| `Streaming_History_Audio*.json` or `endsong*.json` | Plays, skips and completion flags when available |
| `StreamingHistory_music*.json` or `StreamingHistory*.json` | Standard history when no valid extended music records are present |
| `YourLibrary.json` | Saved songs, a ranking bonus and the Hidden favorites view |

**Picks** starts with up to 30 songs and two per artist. Adjust those limits before editing. Switch to **Songs** to add other tracks, or **Artists** to explore a musician. Once you add, remove, move or check a song, changing the date or style preserves your edits. **Replace with picks** lets you start again. Search filters the view and report, leaving your transfer list intact.

| Mix | Selection rule |
| --- | --- |
| Balanced | Highest scores for the period |
| On repeat | Most eligible plays in the last 30 days of the period, or the entire period if shorter |
| Rising | Biggest play-count increases over the immediately preceding equal-length window, with at least two active days per song. Requires prior history. |
| Hidden favorites | At least two listening days and no match in the supplied library |

The percentage next to the cover is the share of eligible plays in the current period represented by the tracks on your list. For example, a song played 12 times out of 60 contributes 20%. It does not predict how a service will rank recommendations.

## Get the list into YouTube Music

Open **Review & export**. Use the arrows to reorder songs. Choose one route.

- **Manual.** With a real export, open the play-circle search link beside a track, check the recording in YouTube Music and add it there. Tick it in TasteRelay to keep your place. Demo search links are disabled.
- **Batch.** Download **Playlist CSV** and follow the [Soundiiz file import guide](https://soundiiz.com/tutorial/import-excel-to-youtube-music). Choose **Import Playlist → From File**, review the matches, then select YouTube Music. This external provider receives the file you choose and may require an account or payment. Only send the playlist. See [YouTube Music transfer options](https://support.google.com/youtubemusic/answer/14729358?hl=en).

**Compare CSV** checks unchecked songs against a local list with artist and title columns, up to 2 MB. Album is optional. Review matching names before confirming. Mismatched albums remain unchecked. **Remaining only** limits the next download to unchecked songs.

| Output | Contents |
| --- | --- |
| Playlist CSV, TXT or Artists CSV | Title, artist and optional album, plain `Artist - Title` lines, or unique artist names |
| Report CSV | Filtered analysis with play counts. The artist report includes one representative song. |
| Save progress | A JSON file with the ordered list, checkmarks, demo flag, cover palette and title. Use **Open saved list** to continue without the original archive. |
| Cover art | A locally drawn print whose geometry depends on the list order. Use the front to omit track names. |

## How the numbers work

Windows end on the last recorded UTC day. Recognized private sessions, podcasts, audiobooks, skips and unfinished plays under 30 seconds are excluded. A completed short track counts. Standard history may lack the flags needed to filter these.

A play earns one point per minute up to four, multiplied by 1.25 for a completed play. Each distinct listening day adds two points per song. Library matches add 15% to the total. A three-minute completed play on one day earns 5.75 points, or 6.6125 when saved. Artist scores sum song scores. Bars show scores relative to the highest in the filtered view.

Extended music records take precedence over standard history for the entire selection, even for a partial archive. Exact artist, title, timestamp and duration duplicates count once. Identical artist and title pairs may merge versions. Spelling differences can split them. The monthly chart shows up to 12 months containing eligible plays. The date menu includes earlier active months.

## Privacy and limits

Analysis runs in memory in a local worker. There are no analytics, remote libraries or automatic browser saves. A search sends that query to YouTube Music. Closing or clearing the app leaves downloaded files on your device. Keep personal archives, reports, saved lists and tracklist artwork private. See [Spotify’s description of exported data](https://support.spotify.com/us/article/understanding-your-data/).

Use trusted exports in a modern browser with Web Workers and raw DEFLATE support. Ordinary stored and deflated ZIPs are supported. Extract encrypted or ZIP64 archives first. Limits are 100 MB per JSON, 400 MB total uncompressed, 500 selected tracks and 8 MB per saved list. Large files may exceed device memory.

## Development

Node.js 24 or later. The build and core tests have no package dependencies.

```sh
node build.mjs
node --test
```

The [contributor guide](CONTRIBUTING.md) includes optional offline Chrome checks. Independent community project, unaffiliated with Spotify, Google or Soundiiz.
