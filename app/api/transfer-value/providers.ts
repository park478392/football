import 'server-only'
import { createHash } from 'node:crypto'
import type { LiveSeasonStats, LiveTransfer } from '../../transfer-value/live-transfer'

const quotaPause = () => new Promise<void>((resolve) => setTimeout(resolve, 61_000))

type Club = { id: number; name: string; logo: string }
type TeamResult = { team: Club }
type TransferPlayer = {
  player: { id: number; name: string }
  transfers: Array<{ date: string; type: string | null; teams: { in: Club; out: Club } }>
}
type StatsResult = {
  player: { name: string; photo: string }
  statistics: Array<{
    team: Club
    league: { id: number; name: string; season: number }
    games: { appearences?: number | null; appearances?: number | null; minutes: number | null }
    goals: { total: number | null; assists: number | null }
    penalty: { scored: number | null }
  }>
}

async function apiFootball<T>(resource: string, params: Record<string, string>, revalidate: number, retry = true): Promise<T[]> {
  const url = new URL('https://v3.football.api-sports.io/' + resource)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const response = await fetch(url, {
    headers: { 'x-apisports-key': process.env.API_FOOTBALL_KEY?.trim() ?? '' },
    ...(revalidate ? { next: { revalidate } } : { cache: 'no-store' as const }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error('API-Football HTTP ' + response.status)
  const data = await response.json() as { response: T[]; errors?: Record<string, string> | [] }
  if (data.errors && 'rateLimit' in data.errors && retry) {
    await quotaPause()
    return apiFootball<T>(resource, params, 0, false)
  }
  if (Object.keys(data.errors ?? {}).length) throw new Error('API-Football request unavailable')
  return data.response
}

const normalizeClub = (name: string) => name.toLowerCase().replace(/\b(?:afc|fc)\b/g, '').replace(/[^a-z]/g, '')
const aliases: Record<string, string[]> = {
  BOU: ['Bournemouth'], COV: ['Coventry'], LIV: ['Liverpool'], BHA: ['Brighton'], TOT: ['Tottenham'], MCI: ['Manchester City'], MUN: ['Manchester United'],
  NOT: ['Nottingham Forest'], NEW: ['Newcastle'], IPS: ['Ipswich'], LEE: ['Leeds'],
}

async function premierLeagueClubs() {
  const [response, england] = await Promise.all([
    fetch('https://api.football-data.org/v4/competitions/PL/teams', {
      headers: { 'X-Auth-Token': process.env.FOOTBALL_DATA_KEY?.trim() ?? '' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    }),
    apiFootball<TeamResult>('teams', { country: 'England' }, 86400),
  ])
  if (!response.ok) throw new Error('Premier League teams unavailable')
  const data = await response.json() as { teams: Array<{ name: string; shortName: string; tla: string }> }
  const byExactName = new Map(england.map(({ team }) => [team.name.toLowerCase(), team]))
  const byName = new Map(england.map(({ team }) => [normalizeClub(team.name), team]))
  return data.teams.map(({ name, shortName, tla }) => {
    const candidates = [...(aliases[tla] ?? []), shortName, name]
    for (const candidate of candidates) {
      const exact = byExactName.get(candidate.toLowerCase())
      if (exact) return exact
    }
    for (const candidate of candidates) {
      const match = byName.get(normalizeClub(candidate))
      if (match) return match
    }
    throw new Error('Unmapped Premier League club: ' + name)
  })
}

function euroFee(value: string | null) {
  const match = value?.trim().match(/^€\s*(\d+(?:[.,]\d+)?)\s*([KMB])?$/i)
  if (!match) return null
  const scale = { K: 1e3, M: 1e6, B: 1e9 }[match[2]?.toUpperCase() ?? ''] ?? 1
  return Math.round(Number(match[1].replace(',', '.')) * scale)
}

function statsFrom(entry: StatsResult['statistics'][number] | undefined): LiveSeasonStats | null {
  if (!entry) return null
  const year = entry.league.season
  return {
    season: `${year}/${String(year + 1).slice(-2)}`,
    league: entry.league.name,
    apps: entry.games.appearances ?? entry.games.appearences ?? null,
    minutes: entry.games.minutes,
    goals: entry.goals.total,
    assists: entry.goals.assists,
    penalties: entry.penalty.scored,
  }
}

function playerStats(id: number, season: number, league?: number) {
  const params: Record<string, string> = { id: String(id), season: String(season) }
  if (league) params.league = String(league)
  return apiFootball<StatsResult>('players', params, 43200)
    .then(([result]) => result ?? null)
    .catch(() => null)
}

export async function getLiveTransfer(): Promise<Omit<LiveTransfer, 'portrait'> | null> {
  if (!process.env.API_FOOTBALL_KEY?.trim() || !process.env.FOOTBALL_DATA_KEY?.trim()) return null

  const today = new Date()
  const year = today.getUTCFullYear() - (today.getUTCMonth() < 6 ? 1 : 0)
  const start = `${year}-07-01`
  const end = today.toISOString().slice(0, 10)
  const clubs = await premierLeagueClubs()
  if (!clubs.length) return null

  type Candidate = TransferPlayer['transfers'][number] & { player: TransferPlayer['player']; amount: number }
  let best: Candidate | null = null

  // The free plan allows ten requests per minute. Leave room for roster and player lookups.
  for (let index = 0; index < clubs.length; index += 7) {
    if (index > 0) await quotaPause()
    const batch = await Promise.all(clubs.slice(index, index + 7).map(async ({ id }) => ({
      id, players: await apiFootball<TransferPlayer>('transfers', { team: String(id) }, 0),
    })))
    for (const { id, players } of batch) {
      for (const { player, transfers } of players) {
        for (const transfer of transfers) {
          const amount = euroFee(transfer.type)
          if (amount == null || amount < 50_000_000 || transfer.date < start || transfer.date > end
            || transfer.teams.in.id !== id || !transfer.teams.out.id || transfer.teams.out.id === id) continue
          if (!best || amount > best.amount || (amount === best.amount && transfer.date > best.date)) {
            best = { ...transfer, player, amount }
          }
        }
      }
    }
  }
  if (!best) return null

  const { player, teams: { in: to, out: from }, date, amount } = best
  const winterMove = date.slice(5, 7) < '07'
  const [oldSeason, newSeason] = await Promise.all([
    playerStats(player.id, winterMove ? year : year - 1),
    playerStats(player.id, year, 39),
  ])
  const oldClubStats = oldSeason?.statistics
    .filter((entry) => entry.team.id === from.id)
    .sort((a, b) => (b.games.minutes ?? 0) - (a.games.minutes ?? 0))[0]
  const newClubStats = newSeason?.statistics.find((entry) => entry.team.id === to.id && entry.league.id === 39)
  const id = createHash('sha256').update([player.id, from.id, to.id, date].join(':')).digest('hex').slice(0, 24)

  return {
    id, date, season: `${year}/${String(year + 1).slice(-2)}`, name: newSeason?.player.name ?? player.name,
    amount, currency: 'EUR',
    photo: `https://media.api-sports.io/football/players/${player.id}.png`,
    from: { name: from.name, crest: from.logo }, to: { name: to.name, crest: to.logo },
    before: statsFrom(oldClubStats), after: statsFrom(newClubStats),
  }
}