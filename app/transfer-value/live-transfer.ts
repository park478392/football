export const transferPreviewFallbacks: Readonly<Record<string, { portrait: string; original: boolean } | undefined>> = {
  rice: { portrait: '/players/rice-west-ham-ai.png', original: false },
  maddison: { portrait: '/players/maddison-leicester-ai.png', original: false },
  palmer: { portrait: 'https://fco.dn.nexoncdn.co.kr/live/externalAssets/common/playersAction/p280257534.png', original: true },
}

export type LiveSeasonStats = {
  season: string
  league: string
  apps: number | null
  minutes: number | null
  goals: number | null
  assists: number | null
  penalties: number | null
}

export type LiveTransfer = {
  id: string
  season: string
  date: string
  name: string
  photo: string
  nexonPortrait?: string | null
  amount: number
  currency: string | null
  from: { name: string; crest: string | null }
  to: { name: string; crest: string | null }
  before: LiveSeasonStats | null
  after: LiveSeasonStats | null
  portrait: 'ready' | 'pending' | 'unavailable'
}
