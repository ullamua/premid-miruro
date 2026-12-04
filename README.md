# PreMiD Activity for Miruro

Discord Rich Presence for Miruro (miruro.cx, .tv, .to, .bz) through the PreMiD extension.

Shows the anime title, episode (with total from AniList), episode name, sub or dub, the real cover art, a live progress bar, and exactly where you paused. Rows, hover text, images, time display and both buttons (episode, Miruro page, AniList, MyAnimeList) are customizable with placeholders. Browsing pages (search, schedule, trending, discover, history, profile) show too. Everything can be toggled in the extension, including a privacy mode.

## Placeholders

`%title%` `%episode%` `%ep%` `%total%` `%progress%` `%epname%` `%audio%` `%format%` `%season%` `%score%`, and while paused `%current%` `%duration%` `%remaining%` `%percent%`. Separate parts with ` • ` and empty ones are dropped.

## Build

```
./build.sh
```

Then in the PreMiD extension: Settings, enable Activity Developer Mode, open the Developer tab, Load Compiled Activity, pick `dist/Miruro.zip`.

## Reference

- PreMiD Activities: https://github.com/PreMiD/Activities
- Docs: https://github.com/PreMiD/Activities/tree/main/docs/v1
