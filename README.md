# GIF Grabber

PWA that saves GIFs from X (Twitter) posts as **MP4** — the original file X actually serves
(every "GIF" on X is a silent looping H.264 MP4 under the hood: smaller and sharper than any
converted `.gif`, and it loops like a GIF in WhatsApp, Telegram, iMessage, Discord, browsers).

Fully static — no backend, no API keys, no server costs. Deployable on any static host
(Cloudflare Pages, GitHub Pages, Vercel, Netlify).

## How it works

```
browser
  ├─ 1. parse status ID from any x.com / twitter.com / vxtwitter / fxtwitter link
  ├─ 2. GET api.fxtwitter.com/status/{id}      → JSON media list (type: gif | video)
  │     └─ fallback: api.vxtwitter.com/Twitter/status/{id}
  └─ 3. stream video.twimg.com/…/{file}.mp4    → blob → save as {handle}-{tweetId}-{n}.mp4
```

Both APIs and the twimg CDN send open CORS headers, so everything runs client-side.

## Features

- Paste any post link (query strings, `/video/1` suffixes, mobile links all handled)
- Multi-video posts: one download card each, with thumbnail and dimensions
- Streaming download with progress percentage
- Installable PWA (manifest + service worker, offline app shell)
- Android share sheet: share an x.com link directly into the app (`share_target`)
- iOS: Add to Home Screen supported (apple-touch-icon, standalone meta)

## Dev

```sh
git clone https://github.com/melbanna40/gif-grabber.git
cd gif-grabber
python3 -m http.server 8080
# open http://localhost:8080
```

Service worker requires http**s** or `localhost`.

## Deploy notes

- Hosted on **GitHub Pages** (project site, subpath). The manifest uses *relative*
  `"start_url": "."` / `"scope": "."` / `"id": "."` / `"share_target.action": "."` — these
  resolve against the manifest URL, so the same files work at a root domain OR any subpath.
  No per-host edits needed.
- Enable Pages once: repo **Settings → Pages → Source: "Deploy from a branch" → `main` /
  `(root)` → Save**. First deploy takes ~1 minute.
- Bump `VERSION` in `sw.js` on every content change so installed clients pick up updates.

## Sources & credits

- Media data: [FxTwitter](https://github.com/FxEmbed/FxEmbed) public API (`api.fxtwitter.com`, no key needed, be nice — ~1000 req/min/IP)
- Fallback: [vxtwitter](https://github.com/determ1ne/BetterTwitFix) API (`api.vxtwitter.com`) — public API only; the upstream project ships no license, no code is copied
- Media files: `video.twimg.com` (X's own CDN)

## Supported platforms

**X (Twitter)** — GIFs/videos via fxtwitter API → vxtwitter fallback.
**TikTok** — watermark-free HD MP4s via the [tikwm](https://www.tikwm.com) public resolver
(short `vm.tiktok.com` links work; downloads stream with progress from TikTok's CDN).

Extension feasibility (probed 2026-12):

| Platform | Feasibility | Why |
|---|---|---|
| Imgur | Easy-medium | Official API with a free Client-ID; direct `.mp4`/`.gifv` files |
| Reddit | Medium — needs a tiny proxy | Native `.json` API, but no CORS and aggressive bot-blocking; `v.redd.it` video is split audio+video streams that need muxing (ffmpeg) |
| Instagram / Facebook | Not practical for a static app | Login walls, Graph API needs app review + tokens, CDN URLs are signed/expiring; scraping breaks constantly and violates ToS |

Adding a platform = one adapter in `app.js` (URL parse + JSON normalize) plus, where a
platform lacks CORS, a tiny Cloudflare Worker proxy.

## Limitations

- Private/deleted posts can't be fetched (friendly error shown).
- Age-restricted posts may fail on the public APIs.
- Photos-only posts are reported as "no GIF or video".
- Depends on third-party public APIs — if fxtwitter and vxtwitter are both down, add
  yt-dlp-backed endpoint later (last-resort layer from the architecture discussion).

## License

[MIT](LICENSE) — © melbanna40. Media files downloaded through the tool belong to their
original posters; re-share responsibly.
