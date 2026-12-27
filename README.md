# Curtain for LG TVs

A TV app for LG TVs from 2020 on (webOS 5 and newer). It plays films, series and live streams from sources its owner adds: a debrid account, addons, links and playlists. It comes with no sources and suggests none.

**Early version.** It has been tried in the same web engines LG TVs use, but not yet on a real LG TV.

The Fire TV app is at [o6ori/tv-streaming-app](https://github.com/o6ori/tv-streaming-app).

## Get it

- **[Download](https://github.com/o6ori/curtain-lg/releases)**: `Curtain-webOS-….ipk` for 4K and 8K TVs, `Curtain-webOS-FullHD-….ipk` for HD and Full HD TVs.
- **[How to install and set it up](docs/setup-guide.md)**. The first time it needs a computer on the same network.
- Curtain looks for new versions here and asks before it installs one.

Found a problem? Open an [issue](https://github.com/o6ori/curtain-lg/issues) and say which TV you have. Leave out keys and links: anyone can read issues.

## What it does

- Home, Shows, Movies, For you and Search, with a row to continue watching.
- Profiles with a kids lock and rating limits, and private viewing.
- An account that keeps profiles, lists and progress the same on every TV, also on Fire TVs. Keys, links and PINs are never sent.
- Trakt, SIMKL and AniList.
- Watch parties, also with Fire TVs: encrypted, over public Nostr relays, each viewer with their own sources.
- Sports from the owner's own links, with games, scores and tables from a free Highlightly key.
- All keys and links are typed on a phone page that only answers in the home network.

## Built on Nuvio

Curtain for LG is a modified version of [NuvioWeb](https://github.com/NuvioMedia/NuvioWeb) 1.8.2 by Tapframe and contributors, under the GPL v3. Nuvio's own description is in [docs/nuvio-readme.md](docs/nuvio-readme.md). Curtain is a separate app, not made or supported by the Nuvio project or by LG. It does not use Nuvio's servers or accounts.

What was changed: the name, logo and look; Curtain's own pages, accounts and watch parties; no torrenting on the TV, no Usenet, no plugins and no media servers. `js/core/appScope.js` lists what is off.

`shared/` holds code of the Fire TV app, itself based on [Nuvio Arc](https://github.com/ysosrs123/NuvioTV-Fork), compiled to JavaScript. The folders for Samsung (Tizen) and Vega OS come from NuvioWeb and are neither used nor tried here.

## Building

Needs Node 22 or newer.

```
npm ci --ignore-scripts
npm run package:webos        # 4K and 8K TVs
npm run package:webos:720    # HD and Full HD TVs
npm test
```

`node tools/tv/tv.mjs <engine> <folder> tools/tv/walk.mjs` opens the built app in an old Chromium at 1920x1080 and walks through it with the remote's keys, on invented titles.

`assets/curtain/core.js` is built from `shared/` with JDK 21 and Gradle 8.13: `gradle jsProductionLibraryCompileSync`, then `node pack.mjs`.

## License

[GPL v3](LICENSE).
