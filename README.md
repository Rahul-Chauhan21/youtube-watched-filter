# YouTube Watched Filter

A tiny Chrome extension that hides (or dims) YouTube videos you've already watched, so you stop clicking the same video twice.

No tracking, no servers, no accounts. Everything stays in your browser.

## Install

1. Download this repo: **Code → Download ZIP**, then unzip it (or `git clone` it).
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `yt-watched-filter` folder.
4. Reload youtube.com.

## How it decides "watched"

- YouTube's red progress bar on the thumbnail is at or past your threshold (default 80%), or
- the extension saw you play the video past the threshold. That list is stored locally, so it still works when your YouTube watch history is paused.

## Settings (click the toolbar icon)

- On / off
- **Hide** or **Dim** watched videos (dimmed ones light up on hover)
- Threshold: 5–100%
- Forget the videos the extension remembered

It works on the home page, search, subscriptions, channel pages and the "Up next" sidebar. Your History page and playlists are left alone.

## Permissions

- `storage`: saves your settings and the list of videos you played.
- `youtube.com`: the only site it runs on.

## Development

`test/index.html` is a mock page that runs the filter outside Chrome:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/test/.

YouTube changes its markup often. If watched videos stop hiding, update `CARD_SELECTOR` or `PROGRESS_SELECTOR` in `yt-watched-filter/content.js`. PRs welcome.

## License

MIT
