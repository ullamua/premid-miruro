import { ActivityType, Assets, getTimestamps, StatusDisplayType } from 'premid'

const presence = new Presence({
  clientId: '1578340426757177395',
})

const DEFAULT_LOGO = 'https://raw.githubusercontent.com/ullamua/premid-miruro/main/assets/logo.png'
const IDLE_MINUTES = [0, 5, 15, 30]
const browsingSince = Math.floor(Date.now() / 1000)

interface VideoState {
  currentTime: number
  duration: number
  paused: boolean
  ended: boolean
}

interface Anime {
  id: number
  idMal: number | null
  siteUrl: string
  episodes: number | null
  format: string | null
  season: string | null
  seasonYear: number | null
  averageScore: number | null
  cover: string | null
}

let frameVideo: VideoState | null = null
let frameSeenAt = 0
let pausedSince: number | null = null

const animeCache = new Map<string, Anime | null>()
const pending = new Set<string>()

presence.on('iFrameData', (data: { video?: VideoState }) => {
  if (!data?.video)
    return
  frameVideo = data.video
  frameSeenAt = Date.now()
})

const ANILIST_QUERY = `query ($id: Int, $search: String) {
  Media(id: $id, search: $search, type: ANIME) {
    id idMal siteUrl episodes format season seasonYear averageScore
    coverImage { extraLarge large }
  }
}`

async function fetchAnime(key: string, variables: { id?: number, search?: string }) {
  pending.add(key)
  try {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ query: ANILIST_QUERY, variables }),
    })
    const media = (await res.json())?.data?.Media
    animeCache.set(key, media
      ? {
          id: media.id,
          idMal: media.idMal,
          siteUrl: media.siteUrl,
          episodes: media.episodes,
          format: media.format,
          season: media.season,
          seasonYear: media.seasonYear,
          averageScore: media.averageScore,
          cover: media.coverImage?.extraLarge ?? media.coverImage?.large ?? null,
        }
      : null)
  }
  catch {
    animeCache.set(key, null)
  }
  finally {
    pending.delete(key)
  }
}

function lookupAnime(title: string): Anime | null {
  const link = document.querySelector<HTMLAnchorElement>('a[href*="anilist.co/anime/"]')?.href
  const id = Number(link?.match(/anime\/(\d+)/)?.[1])
  const key = id ? `id:${id}` : `title:${title.toLowerCase()}`

  if (animeCache.has(key))
    return animeCache.get(key) ?? null
  if (!pending.has(key) && (id || title))
    void fetchAnime(key, id ? { id } : { search: title })
  return null
}

function pageVideo(): VideoState | null {
  const video = [...document.querySelectorAll<HTMLVideoElement>('video')]
    .find(v => !Number.isNaN(v.duration) && v.duration > 0)
  if (video) {
    return {
      currentTime: video.currentTime,
      duration: video.duration,
      paused: video.paused,
      ended: video.ended,
    }
  }
  if (frameVideo && Date.now() - frameSeenAt < 5000)
    return frameVideo
  return null
}

function cleanTitle(raw: string): string {
  return raw
    .replace(/^watch\s+/i, '')
    .replace(/\s+episode\s+\d.*$/i, '')
    .replace(/\s*[-·|]\s*miruro.*$/i, '')
    .trim()
}

function animeTitle(): string {
  const fromTitle = cleanTitle(document.title)
  if (fromTitle && !/^miruro$/i.test(fromTitle))
    return fromTitle
  const og = document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content
  if (og)
    return cleanTitle(og)
  return document.querySelector('h1')?.textContent?.trim() ?? ''
}

function pageCover(): string | null {
  const covers = [...document.querySelectorAll<HTMLImageElement>('img')]
    .filter(i => /\/media\/anime\/cover\//i.test(i.src) && !/avatar/i.test(i.src))
    .sort((a, b) => b.width * b.height - a.width * a.height)
  return covers[0]?.src ?? null
}

function episodeTitle(episode: string | null): string | null {
  const selectors = [
    '[class*="episode"][class*="active"] [class*="title"]',
    '[class*="episode"][aria-current] [class*="title"]',
    '[class*="ep-title"]',
    '[class*="episodeTitle"]',
  ]
  for (const selector of selectors) {
    const text = document.querySelector(selector)?.textContent?.trim()
    if (!text)
      continue
    const name = text.replace(/^ep(?:isode)?\.?\s*\d+\s*[:·•\-.|]?\s*/i, '').trim()
    if (name && name !== episode && !/^\d+$/.test(name) && name.length < 90)
      return name
  }
  return null
}

function infoLink(title: string): string | null {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[href*="/info/"]')]
  const match = links.find(a => a.textContent?.trim().toLowerCase() === title.toLowerCase())
  return (match ?? links[0])?.href ?? null
}

function searchQuery(): string | null {
  const params = new URLSearchParams(location.search)
  const fromUrl = params.get('query') ?? params.get('q') ?? params.get('search') ?? params.get('keyword')
  if (fromUrl)
    return fromUrl
  return document.querySelector<HTMLInputElement>('input[type="search"], input[name*="search" i], input[placeholder*="search" i]')?.value?.trim() || null
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

function titleCase(value: string | null): string | null {
  if (!value)
    return null
  if (['TV', 'OVA', 'ONA'].includes(value))
    return value
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ')
}

function fill(template: string, values: Record<string, string | null>): string {
  return template
    .split(/\s+[•|·-]\s+/)
    .map(part => part.replace(/%(\w+)%/g, (_, key: string) => values[key] ?? '').trim())
    .filter(part => part && !/^[\s/:]*$/.test(part))
    .join(' • ')
}

const PAGES: Record<string, string> = {
  '': 'Home',
  'home': 'Home',
  'schedule': 'Release Schedule',
  'trending': 'Trending Anime',
  'discover': 'Discover',
  'history': 'Watch History',
  'profile': 'Profile',
  'settings': 'Settings',
  'watchlist': 'Watchlist',
  'community': 'Community',
  'announcements': 'Announcements',
  'search': 'Search',
}

presence.on('UpdateData', async () => {
  const [privacy, nameMode, statusText, rowTop, rowBottom, rowPaused, imageText, largeImage, smallImage, timeMode, button1, button2, hidePaused, idleClear, showBrowsing, hideHome, showSearch, logoUrl] = await Promise.all([
    presence.getSetting<boolean>('privacy'),
    presence.getSetting<number>('nameMode'),
    presence.getSetting<number>('statusText'),
    presence.getSetting<string>('rowTop'),
    presence.getSetting<string>('rowBottom'),
    presence.getSetting<string>('rowPaused'),
    presence.getSetting<string>('imageText'),
    presence.getSetting<number>('largeImage'),
    presence.getSetting<number>('smallImage'),
    presence.getSetting<number>('timeMode'),
    presence.getSetting<number>('button1'),
    presence.getSetting<number>('button2'),
    presence.getSetting<boolean>('hidePaused'),
    presence.getSetting<number>('idleClear'),
    presence.getSetting<boolean>('browsing'),
    presence.getSetting<boolean>('hideHome'),
    presence.getSetting<boolean>('search'),
    presence.getSetting<string>('logoUrl'),
  ])

  const logo = logoUrl?.trim().startsWith('http') ? logoUrl.trim() : DEFAULT_LOGO
  const { href, pathname } = location
  const section = pathname.split('/')[1]?.toLowerCase() ?? ''

  const data: PresenceData = {
    type: ActivityType.Watching,
    largeImageKey: logo,
    largeImageText: 'Miruro',
  }

  if (section === 'watch' || section === 'info') {
    const params = new URLSearchParams(location.search)
    const title = animeTitle()
    const anime = privacy ? null : lookupAnime(title)
    const info = section === 'info' ? href : infoLink(title)
    const cover = anime?.cover ?? pageCover() ?? document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ?? null

    const episode = section === 'watch'
      ? params.get('ep') ?? document.querySelector('h1')?.textContent?.match(/episode\s*(\d+)/i)?.[1] ?? null
      : null
    const video = section === 'watch' ? pageVideo() : null
    const paused = !video || video.paused || video.ended

    const values: Record<string, string | null> = {
      title: title || 'Anime',
      ep: episode,
      episode: episode ? `Episode ${episode}` : null,
      total: anime?.episodes ? String(anime.episodes) : null,
      progress: episode ? (anime?.episodes ? `Episode ${episode} of ${anime.episodes}` : `Episode ${episode}`) : null,
      epname: section === 'watch' ? episodeTitle(episode) : null,
      audio: params.get('audio')?.toUpperCase() ?? null,
      format: titleCase(anime?.format ?? null),
      season: anime?.season ? `${titleCase(anime.season)} ${anime.seasonYear ?? ''}`.trim() : anime?.seasonYear ? String(anime.seasonYear) : null,
      score: anime?.averageScore ? `★ ${anime.averageScore}%` : null,
      current: video ? clock(video.currentTime) : null,
      duration: video ? clock(video.duration) : null,
      remaining: video ? `${clock(video.duration - video.currentTime)} left` : null,
      percent: video ? `${Math.round((video.currentTime / video.duration) * 100)}%` : null,
    }

    if (section === 'watch') {
      if (video && paused)
        pausedSince ??= Date.now()
      else
        pausedSince = null

      const idleLimit = IDLE_MINUTES[idleClear] ?? 0
      if (video && paused && (hidePaused || (idleLimit && pausedSince && Date.now() - pausedSince > idleLimit * 60000)))
        return presence.clearActivity()
    }
    else {
      pausedSince = null
      if (!showBrowsing)
        return presence.clearActivity()
    }

    if (privacy) {
      data.details = section === 'watch' ? 'Watching anime' : 'Browsing anime'
    }
    else if (section === 'watch') {
      data.details = fill(rowTop || '%title%', values) || values.title!
      data.state = fill(video && paused ? rowPaused || '%episode% • Paused at %current% / %duration%' : rowBottom || '%progress%', values) || undefined
      data.detailsUrl = info ?? anime?.siteUrl ?? href
      if (nameMode === 1 && title)
        data.name = title
      data.statusDisplayType = [StatusDisplayType.Name, StatusDisplayType.Details, StatusDisplayType.State][statusText] ?? StatusDisplayType.Name
    }
    else {
      data.details = title || 'Viewing an anime'
      data.state = fill('%format% • %season% • %eps% • %score%', { ...values, eps: values.total ? `${values.total} episodes` : null }) || 'Viewing an anime'
      data.detailsUrl = href
    }

    if (!privacy && largeImage === 0 && cover) {
      data.largeImageKey = cover
      data.largeImageText = fill(imageText || '%title%', values) || title
      data.largeImageUrl = anime?.siteUrl ?? info ?? href
    }

    if (smallImage === 0) {
      if (section === 'info') {
        data.smallImageKey = Assets.Reading
        data.smallImageText = 'Reading details'
      }
      else if (video) {
        data.smallImageKey = paused ? Assets.Pause : Assets.Play
        data.smallImageText = paused ? `Paused at ${values.current}` : 'Playing'
      }
      else {
        data.smallImageKey = Assets.Viewing
        data.smallImageText = 'Loading episode'
      }
    }
    else if (smallImage === 1 && data.largeImageKey !== logo) {
      data.smallImageKey = logo
      data.smallImageText = 'Miruro'
    }

    if (section === 'watch' && video && !paused) {
      if (timeMode === 0)
        [data.startTimestamp, data.endTimestamp] = getTimestamps(video.currentTime, video.duration)
      else if (timeMode === 1)
        data.startTimestamp = Math.floor(Date.now() / 1000 - video.currentTime)
    }
    else if (section === 'info' && timeMode !== 2) {
      data.startTimestamp = browsingSince
    }

    if (!privacy) {
      const links: (ButtonData | null)[] = [
        section === 'watch' ? { label: episode ? `Watch Episode ${episode}` : 'Watch on Miruro', url: href } : null,
        info ? { label: 'View on Miruro', url: info } : null,
        anime ? { label: 'AniList', url: anime.siteUrl } : null,
        anime?.idMal ? { label: 'MyAnimeList', url: `https://myanimelist.net/anime/${anime.idMal}` } : null,
      ]
      const buttons = [...new Set([button1, button2])]
        .map(choice => links[choice] ?? null)
        .filter((b): b is ButtonData => !!b)
      if (buttons.length)
        data.buttons = buttons.slice(0, 2) as [ButtonData, ButtonData?]
    }

    return presence.setActivity(data)
  }

  pausedSince = null

  if (!showBrowsing || (hideHome && (section === '' || section === 'home')))
    return presence.clearActivity()

  if (timeMode !== 2)
    data.startTimestamp = browsingSince

  if (privacy) {
    data.details = 'Browsing anime'
  }
  else if (section === 'search') {
    const query = showSearch ? searchQuery() : null
    data.details = 'Searching anime'
    data.state = query ? `“${query}”` : undefined
    data.smallImageKey = smallImage === 0 ? Assets.Search : undefined
    data.smallImageText = 'Searching'
  }
  else {
    data.details = 'Browsing'
    data.state = PAGES[section] ?? (cleanTitle(document.title) || 'Miruro')
    data.smallImageKey = smallImage === 0 ? Assets.Viewing : undefined
    data.smallImageText = 'Browsing'
  }

  presence.setActivity(data)
})
