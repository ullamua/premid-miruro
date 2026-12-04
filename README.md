<div align="center">

<img src="assets/logo.png" width="96" alt="Miruro" />

# Miruro for PreMiD

Discord Rich Presence for [Miruro](https://miruro.cx) through the [PreMiD](https://premid.app) extension.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PreMiD](https://img.shields.io/badge/PreMiD-activity-7289DA?style=flat-square&logo=discord&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-e0af68?style=flat-square)

</div>

## Features

- Anime title, episode number with total, episode name, and sub or dub
- Real cover art from AniList instead of page thumbnails
- Live progress while watching, exact timestamp while paused
- Browsing status for home, search, schedule, trending, discover, history and profile
- Two configurable buttons: episode, Miruro page, AniList, MyAnimeList, or none
- Custom rows, hover text, images and time display through placeholders
- Privacy mode that hides what you are watching

Works on `miruro.cx`, `miruro.tv`, `miruro.to` and `miruro.bz`.

## Settings

| Setting | What it does |
| --- | --- |
| Top / bottom row | Templates for the two text lines |
| Large / small image | Cover, logo, or play state icon |
| Hover text | Template shown on image hover |
| Time display | Elapsed, remaining, or off |
| Buttons | Pick what each of the two buttons opens |
| Show search | Show or hide search queries |
| Custom logo | Use your own image URL |
| Privacy mode | Generic status only |

## Placeholders

| Always | While paused |
| --- | --- |
| `%title%` `%episode%` `%ep%` `%total%` `%progress%` | `%current%` `%duration%` |
| `%epname%` `%audio%` `%format%` `%season%` `%score%` | `%remaining%` `%percent%` |

Separate parts with ` • ` and empty ones are dropped automatically.

Example: `%title% • S%season%` and `Ep %ep%/%total% • %audio%`

## Build

Needs Node.js and git. The first run asks for your Discord Application ID and saves it to `.activity.conf`.

```
./build.sh
```

The compiled activity ends up in `dist/Miruro.zip`.

## Load it

1. Open the PreMiD extension settings
2. Enable Activity Developer Mode
3. Load `dist/Miruro.zip` as a compiled activity
4. Open an episode on Miruro with Discord running

## Store status

Miruro is on PreMiD's DMCA list, so this activity can't be submitted to the official store. It's meant for loading locally.

## References

- [PreMiD Activities](https://github.com/PreMiD/Activities)
- [Activity docs](https://github.com/PreMiD/Activities/tree/main/docs/v1)
- [AniList API](https://docs.anilist.co)

## License

MIT. Not affiliated with Miruro, PreMiD or Discord.
