'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { transferPreviewFallbacks, type LiveSeasonStats, type LiveTransfer } from './live-transfer'
import { leagueRecords, leagues, type League, type LeagueRecord } from './league-records'
import styles from './transfer-value.module.css'

const seasonRecords = [
  { season: '2026/27', from: '첼시', to: '맨체스터 시티', role: '중앙 미드필더', position: 'central', name: '엔소 페르난데스', fee: 125, feeNote: '보도 이적료', photo: '/players/102603-current.webp', apps: 10, minutes: 672, goals: 2, assists: 0, penalties: 0, statsSource: 'https://theanalyst.com/players/3897/enzo-fernandez/career', statsAsOf: '2026.12.01' },
  { season: '2025/26', from: '뉴캐슬', to: '리버풀', role: '스트라이커', position: 'forward', name: '알렉산데르 이사크', fee: 125, feeNote: '', photo: '/players/6486.png', apps: 14, minutes: 702, goals: 3, assists: 1, penalties: 0, statsSource: 'https://theanalyst.com/players/4199/alexander-isak/career' },
  { season: '2024/25', from: '본머스', to: '토트넘', role: '스트라이커', position: 'forward', name: '도미닉 솔란케', fee: 65, feeNote: '옵션 포함 최대 · 기본 £55m', photo: '/players/7878-current.webp', apps: 27, minutes: 2205, goals: 9, assists: 3, penalties: 1, statsSource: 'https://theanalyst.com/players/4309/dominic-solanke/career' },
  { season: '2023/24', from: '브라이턴', to: '첼시', role: '수비형 미드필더', position: 'central', name: '모이세스 카이세도', fee: 115, feeNote: '옵션 포함 최대 · 기본 £100m', photo: '/players/121103-current.webp', apps: 35, minutes: 2874, goals: 1, assists: 3, penalties: 0, statsSource: 'https://theanalyst.com/players/3902/moises-caicedo/career' },
  { season: '2022/23', from: '벤피카', to: '첼시', role: '중앙 미드필더', position: 'central', name: '엔소 페르난데스', fee: 106.8, feeNote: '', photo: '/players/102603.webp', apps: 18, minutes: 1551, goals: 0, assists: 2, penalties: 0, statsSource: 'https://theanalyst.com/players/3897/enzo-fernandez/career' },

]

const groups = [
  {
    label: '£100m급 이적', headline: '같은 금액, 다른 역할', summary: '라이스와 그릴리시 · 각각 £100m',
    players: [
      { name: '데클런 라이스', photo: '/players/8215-current.webp', role: '중앙 미드필더', position: 'central', from: '웨스트햄', to: '아스널', season: '2023/24', fee: 100, apps: 38, minutes: 3232, goals: 7, assists: 8, penalties: 0, statsSource: 'https://theanalyst.com/players/3768/declan-rice/career' },
      { name: '잭 그릴리시', photo: '/players/3895.webp', role: '윙어', position: 'attacking', from: '애스턴 빌라', to: '맨체스터 시티', season: '2021/22', fee: 100, apps: 26, minutes: 1917, goals: 3, assists: 3, penalties: 0, statsSource: 'https://theanalyst.com/players/4131/jack-grealish/career' },
    ],
  },
  {
    label: '£40m대 이적', headline: '첼시 첫 시즌에 22골', summary: '콜 파머 · £42.5m · 22골 11도움',
    players: [
      { name: '콜 파머', photo: '/players/144892.png', role: '공격형 미드필더 / 윙어', position: 'attacking', from: '맨체스터 시티', to: '첼시', season: '2023/24', fee: 42.5, apps: 33, minutes: 2618, goals: 22, assists: 11, penalties: 9, statsSource: 'https://theanalyst.com/players/3933/cole-palmer/career' },
      { name: '제임스 매디슨', photo: '/players/3992-current.webp', role: '공격형 미드필더', position: 'attacking', from: '레스터 시티', to: '토트넘', season: '2023/24', fee: 40, apps: 28, minutes: 2154, goals: 4, assists: 9, penalties: 0, statsSource: 'https://theanalyst.com/players/4300/james-maddison/career' },
    ],
  },
]

const previousPhotos: Record<string, { image: string; original?: boolean }> = {
  '2026/27': { image: '/players/102603.webp', original: true },
  '2025/26': { image: '/players/isak-newcastle-ai.png' },
  '2024/25': { image: '/players/solanke-bournemouth-ai.png' },
  '2023/24': { image: '/players/caicedo-brighton-ai.png' },
  '2022/23': { image: '/players/enzo-benfica-ai.png' },
  '2021/22': { image: '/players/grealish-aston-villa-ai.png' },
}
type BargainPlayer = {
  league: League
  name: string
  role: string
  position: string
  from: string
  to: string
  season: string
  fee: number
  feeNote?: string
  apps: number
  minutes: number
  goals: number
  assists: number
  penalties: number
  photo: string
  statsSource: string
  highlight: string
}

const currentBargains: BargainPlayer[] = [
  {
    league: 'PL', name: '니코 엘베디', role: '중앙 수비수', position: 'defender', from: '묀헨글라트바흐', to: '리즈 유나이티드',
    season: '2026/27', fee: 6.8, feeNote: '보도 이적료', apps: 10, minutes: 862, goals: 0, assists: 0, penalties: 0,
    photo: '/players/bargains/elvedi.png',
    statsSource: 'https://theanalyst.com/players/177/nico-elvedi',
    highlight: '리즈에서 리그 10경기 · 862분',
  },
  {
    league: 'PL', name: '앤디 로버트슨', role: '왼쪽 풀백', position: 'defender', from: '리버풀', to: '토트넘',
    season: '2026/27', fee: 0, feeNote: '자유계약', apps: 11, minutes: 769, goals: 0, assists: 3, penalties: 0,
    photo: '/players/bargains/robertson.png',
    statsSource: 'https://theanalyst.com/players/4117/andy-robertson/career',
    highlight: '토트넘에서 리그 11경기 · 3도움',
  },
  {
    league: 'PD', name: '피에르에메릭 오바메양', role: '스트라이커', position: 'forward', from: '마르세유', to: '데포르티보', season: '2026/27',
    fee: 1.3, apps: 11, minutes: 805, goals: 6, assists: 2, penalties: 0,
    statsSource: 'https://theanalyst.com/players/6603/pierre-emerick-aubameyang/career', highlight: '라리가 11경기 · 6골 2도움', feeNote: '보도 이적료',
    photo: '/players/bargains/auba-deportivo.png',
  },
  {
    league: 'BL1', name: '다나카 사토시', role: '수비형 미드필더', position: 'central', from: '포르투나 뒤셀도르프', to: '샬케 04', season: '2026/27',
    fee: 0.9, apps: 9, minutes: 671, goals: 0, assists: 0, penalties: 0,
    statsSource: 'https://theanalyst.com/players/19584/satoshi-tanaka/career', highlight: '분데스리가 9경기 · 671분', feeNote: '보도 이적료',
    photo: '/players/bargains/tanaka.png',
  },
  {
    league: 'SA', name: '호드리구 모라', role: '공격형 미드필더', position: 'attacking', from: '포르투', to: 'AS 로마', season: '2026/27',
    fee: 21.4, apps: 11, minutes: 571, goals: 5, assists: 1, penalties: 0,
    statsSource: 'https://theanalyst.com/players/11380/rodrigo-mora/career', highlight: '세리에 A 11경기 · 5골 1도움', feeNote: '보도 이적료 · 재판매 조항 별도',
    photo: '/players/bargains/mora.png',
  },
  {
    league: 'FL1', name: '조반니 레이나', role: '공격형 미드필더', position: 'attacking', from: '묀헨글라트바흐', to: '스트라스부르', season: '2026/27',
    fee: 2.6, apps: 11, minutes: 669, goals: 3, assists: 0, penalties: 0,
    statsSource: 'https://theanalyst.com/players/97/giovanni-reyna/career', highlight: '리그 1 11경기 · 3골', feeNote: '보도 이적료',
    photo: '/players/bargains/reyna.jpg',
  },
]

const historicalBargains: BargainPlayer[] = [
  {
    league: 'PL', name: '은골로 캉테', role: '수비형 미드필더', position: 'central', from: '캉', to: '레스터 시티',
    season: '2015/16', fee: 5.6, apps: 37, minutes: 3020, goals: 1, assists: 4, penalties: 0,
    photo: '/players/bargains/kante.png',
    statsSource: 'https://theanalyst.com/players/8887/ngolo-kante/career',
    highlight: '첫 시즌 프리미어리그 우승 · 37경기 출전',
  },
  {
    league: 'PL', name: '미추', role: '공격형 미드필더 / 공격수', position: 'attacking', from: '라요 바예카노', to: '스완지 시티',
    season: '2012/13', fee: 2, apps: 35, minutes: 3013, goals: 18, assists: 2, penalties: 0,
    photo: '/players/bargains/michu.png',
    statsSource: 'https://www.statmuse.com/fc/ask/michu-stats-by-season',
    highlight: '첫 시즌 리그 18골 · 리그컵 우승',
  },
  {
    league: 'PL', name: '리야드 마레즈', role: '오른쪽 윙어', position: 'attacking', from: '르아브르', to: '레스터 시티',
    season: '2014/15', fee: .4, feeNote: '2014년 1월 영입 · 2014/15는 첫 프리미어리그 시즌',
    apps: 30, minutes: 2084, goals: 4, assists: 3, penalties: 0,
    photo: '/players/bargains/mahrez.png',
    statsSource: 'https://theanalyst.com/players/7590/riyad-mahrez/career',
    highlight: '2015/16 프리미어리그 우승 · PFA 올해의 선수',
  },
  {
    league: 'PD', name: '피에르에메릭 오바메양', role: '스트라이커', position: 'forward', from: '아스널', to: '바르셀로나', season: '2021/22',
    fee: 0, apps: 17, minutes: 1092, goals: 11, assists: 1, penalties: 0,
    statsSource: 'https://theanalyst.com/players/6603/pierre-emerick-aubameyang/career', highlight: '겨울에 합류해 라리가 17경기 11골', feeNote: '자유계약',
    photo: '/players/bargains/auba-barca.png',
  },
  {
    league: 'BL1', name: '로베르트 레반도프스키', role: '스트라이커', position: 'forward', from: '레흐 포즈난', to: '도르트문트', season: '2010/11',
    fee: 4, apps: 33, minutes: 1585, goals: 8, assists: 1, penalties: 0,
    statsSource: 'https://theanalyst.com/players/1404/robert-lewandowski/career', highlight: '이적 첫 시즌 분데스리가 우승 · 8골', feeNote: '€4.5m · 약 £4m',
    photo: '/players/bargains/lewandowski.png',
  },
  {
    league: 'SA', name: '안드레아 피를로', role: '중앙 미드필더', position: 'central', from: 'AC 밀란', to: '유벤투스', season: '2011/12',
    fee: 0, apps: 37, minutes: 3317, goals: 3, assists: 11, penalties: 0,
    statsSource: 'https://www.statmuse.com/fc/ask?q=andrea+pirlo+2011%2F12', highlight: '무패 우승 시즌 · 리그 11도움', feeNote: '자유계약',
    photo: '/players/bargains/pirlo.png',
  },
  {
    league: 'FL1', name: '즐라탄 이브라히모비치', role: '스트라이커', position: 'forward', from: 'AC 밀란', to: '파리 생제르맹', season: '2012/13',
    fee: 15.7, apps: 34, minutes: 2973, goals: 30, assists: 7, penalties: 4,
    statsSource: 'https://www.statmuse.com/fc/player/zlatan-ibrahimovic-6618/career-stats?seasonYear=2012', highlight: '이적 첫 시즌 리그 1 우승 · 30골로 득점왕', feeNote: '약 €20m · £15.7m 보도',
    photo: '/players/bargains/ibrahimovic.png',
  },
]

const byFee = (a: { fee: number; season: string }, b: { fee: number; season: string }) =>
  b.fee - a.fee || b.season.localeCompare(a.season)

const records: Array<(typeof seasonRecords)[number] & { previewId?: string }> = [
  ...seasonRecords,
  { ...groups[0].players[1], feeNote: '' },
  { ...groups[0].players[0], feeNote: '보도 기본 이적료', previewId: 'rice' },
  { ...groups[1].players[0], feeNote: '옵션 포함 최대 이적료', previewId: 'palmer' },
  { ...groups[1].players[1], feeNote: '보도 이적료', previewId: 'maddison' },
].sort(byFee)
const players = [...seasonRecords, ...groups.flatMap((group) => group.players), ...currentBargains, ...historicalBargains].sort(byFee)
type Player = (typeof players)[number] & { feeNote?: string; league?: League }

const getLeague = (player: Player) => player.league ?? 'PL'

const feeLabel = (fee: number) => fee > 0 && fee < 1 ? `£${Math.round(fee * 1000)}k` : `£${fee}m`
const positionAbbreviations: Record<string, string> = {
  '공격형 미드필더': 'CAM',
  '수비형 미드필더': 'CDM',
  '중앙 미드필더': 'CM',
  '스트라이커': 'ST',
  '공격수': 'FW',
  '오른쪽 윙어': 'RW',
  '윙어': 'WG',
  '왼쪽 풀백': 'LB',
  '중앙 수비수': 'CB',
}
const comparisonOptionLabel = (player: Player) =>
  `${player.name} · ${player.role.split(' / ').map((role) => positionAbbreviations[role] ?? role).join(' / ')} · ${player.fee === 0 ? '자유계약' : feeLabel(player.fee)}`
const playerKey = (player: Player) => player.name + ':' + player.season
const feeDistance = (a: Player, b: Player) => Math.abs(a.fee - b.fee)
const formatGap = (a: Player, b: Player) => feeLabel(Number(feeDistance(a, b).toFixed(2)))

function getOpponents(player: Player, samePosition: boolean) {
  return players
    .filter((other) => playerKey(other) !== playerKey(player) && (!samePosition || other.position === player.position))
    .sort((a, b) => feeDistance(player, a) - feeDistance(player, b))
}

const metrics: { label: string; value: (player: Player) => number; unit?: string; rate?: boolean }[] = [
  { label: '출전', value: (p) => p.apps, unit: '경기' },
  { label: '출전 시간', value: (p) => p.minutes, unit: '분' },
  { label: '득점', value: (p) => p.goals, rate: true },
  { label: '도움', value: (p) => p.assists, rate: true },
  { label: '페널티킥 제외 득점', value: (p) => p.goals - p.penalties, rate: true },
  { label: '공격포인트', value: (p) => p.goals + p.assists, rate: true },
]

const clubCrestIds: Record<string, number> = {
  '웨스트햄': 563,
  '아스널': 57,
  '레스터 시티': 338,
  '뉴캐슬': 67,
  '리버풀': 64,
  '본머스': 1044,
  '토트넘': 73,
  '브라이턴': 397,
  '첼시': 61,
  '벤피카': 1903,
  '애스턴 빌라': 58,
  '맨체스터 시티': 65,
}

function ClubMark({ name, crest }: { name: string; crest?: string | null }) {
  const image = crest ?? (clubCrestIds[name] ? 'https://crests.football-data.org/' + clubCrestIds[name] + '.png' : null)
  return (
    <div className={styles.clubMark}>
      {image && <Image src={image} alt="" width={72} height={72} unoptimized />}
      <span>{name}</span>
    </div>
  )
}

type SeasonPerformance = Pick<Player, 'apps' | 'minutes' | 'goals' | 'assists' | 'penalties' | 'statsSource'>

function SeasonStats({ stats }: { stats: SeasonPerformance & { statsAsOf?: string } }) {
  const entries = [
    ['출전', stats.apps + '경기'],
    ['출전 시간', stats.minutes.toLocaleString('ko-KR') + '분'],
    ['득점', stats.goals],
    ['도움', stats.assists],
    ['PK 제외 득점', stats.goals - stats.penalties],
    ['90분당 공격포인트', ((stats.goals + stats.assists) * 90 / stats.minutes).toFixed(2)],
  ] as const

  return (
    <div className={styles.seasonStats}>
      <p>이적 후 첫 프리미어리그 시즌{stats.statsAsOf && ` · ${stats.statsAsOf} 기준`}</p>
      <dl>
        {entries.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <a href={stats.statsSource}>경기 기록 출처</a>
    </div>
  )
}

function formatLiveAmount(amount: number) {
  return new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format(amount / 1_000_000) + 'm'
}

function liveFee(transfer: LiveTransfer) {
  const amount = formatLiveAmount(transfer.amount)
  return transfer.currency ? `${amount} ${transfer.currency}` : amount
}

function LiveStats({ title, stats }: { title: string; stats: LiveSeasonStats | null }) {
  const entries = stats && [
    ['출전', stats.apps, '경기'], ['출전 시간', stats.minutes, '분'],
    ['득점', stats.goals, '골'], ['도움', stats.assists, ''],
  ] as const
  return (
    <section>
      <h2>{title}{stats && ` · ${stats.season} ${stats.league}`}</h2>
      {entries && entries.some(([, value]) => value != null) ? (
        <dl>
          {entries.map(([label, value, unit]) => (
            <div key={label}><dt>{label}</dt><dd>{value == null ? '—' : value.toLocaleString('ko-KR') + unit}</dd></div>
          ))}
        </dl>
      ) : <p>이 팀에서 뛴 시즌의 리그 기록 데이터가 없습니다.</p>}
    </section>
  )
}

function LivePoster({ transfer, leaguePicker, historical }: { transfer: LiveTransfer; leaguePicker: ReactNode; historical?: LeagueRecord }) {
  const [archivePhotos, setArchivePhotos] = useState<{ previous?: LeagueRecord['previousPhoto']; destination: string | null } | null>(null)
  const fallbackPrevious = historical?.fallbackPreviousPhoto
  const previousPhoto = historical?.previousPhoto ?? archivePhotos?.previous
    ?? (fallbackPrevious ? { url: fallbackPrevious, generated: true } : undefined)
  const destinationPhoto = archivePhotos?.destination ?? historical?.displayPhoto ?? transfer.photo
  const generatedDestination = !archivePhotos?.destination && historical?.generatedPhoto
  const enhancedDestination = !archivePhotos?.destination && historical?.photoEnhanced
  const profileDestination = historical?.profilePhoto && !archivePhotos?.destination && !generatedDestination
  const destinationAlt = profileDestination
    ? `${transfer.name} 선수 프로필`
    : `${transfer.to.name} 유니폼을 입은 ${transfer.name}${generatedDestination ? ' · AI 재현' : enhancedDestination ? ' · 넥슨 원본 AI 화질 보정' : ''}`
  const portraitUrl = previousPhoto?.url ?? transfer.nexonPortrait ?? '/api/transfer-value/portrait?id=' + transfer.id
  const generatedPrevious = previousPhoto?.generated ?? !transfer.nexonPortrait
  const [ready, setReady] = useState(transfer.portrait === 'ready')

  useEffect(() => {
    if (!historical?.portraitLookup || (historical.previousPhoto && !historical.profilePhoto)) return
    const controller = new AbortController()
    fetch('/api/transfer-value/league-portrait?id=' + encodeURIComponent(historical.id), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const photos = await response.json() as { previous?: LeagueRecord['previousPhoto']; destination: string | null }
        if (!controller.signal.aborted) setArchivePhotos(photos)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [historical])

  useEffect(() => {
    if (ready || transfer.portrait !== 'pending') return
    const controller = new AbortController()
    let count = 0
    const timer = window.setInterval(async () => {
      if (++count >= 24) window.clearInterval(timer)
      try {
        const response = await fetch(portraitUrl, { method: 'HEAD', cache: 'no-store', signal: controller.signal })
        if (response.ok && !controller.signal.aborted) setReady(true)
      } catch { /* An interrupted image lookup leaves the source portrait visible. */ }
    }, 4000)
    return () => { window.clearInterval(timer); controller.abort() }
  }, [portraitUrl, ready, transfer.portrait])

  return (
    <div className={styles.record}>
      <div className={styles.recordDetails}>
        <div className={styles.recordText}>
          {leaguePicker}
          <h1>{transfer.name}</h1>
          <strong>
            {formatLiveAmount(transfer.amount)}
            {transfer.currency && <span className={styles.feeCurrency}>{transfer.currency}</span>}
          </strong>
          <p className={styles.feeNote}>
            {transfer.date}
            {historical && <> · <a href={historical.source}>{historical.reported ? '보도 이적료' : '이적료 출처'}</a></>}
            {!transfer.currency && <><br />API-Football 제공 금액 · 통화 미표기</>}
          </p>
        </div>
        <div className={styles.transferRoute} aria-label="이적 경로">
          <ClubMark name={transfer.from.name} crest={transfer.from.crest} />
          <span className={styles.transferArrow} aria-label="에서">→</span>
          <ClubMark name={transfer.to.name} crest={transfer.to.crest} />
        </div>
        <div className={styles.portraitStage} data-record={historical?.id}>
          {(previousPhoto || transfer.nexonPortrait || ready) && (
            <div className={generatedPrevious ? `${styles.previousFrame} ${styles.aiPreviousFrame}` : styles.previousFrame}>
              <Image className={styles.previousPortrait} src={portraitUrl} alt={`${transfer.name}의 ${transfer.from.name} 유니폼 · ${previousPhoto?.enhanced ? '넥슨 원본 AI 화질 보정' : generatedPrevious ? 'AI 재현' : '넥슨 FC 온라인 액션샷'}`} width={360} height={440} unoptimized />
            </div>
          )}
          <div className={styles.portraitFrame}>
            <Image className={styles.portrait} src={destinationPhoto} alt={destinationAlt} width={360} height={440} unoptimized />
          </div>
        </div>
      </div>
      <div className={styles.liveStats}>
        <LiveStats title={transfer.from.name} stats={transfer.before} />
        <LiveStats title={transfer.to.name} stats={transfer.after} />
      </div>
    </div>
  )
}



function BargainCards({ entries, onSelect, historical = false }: { entries: BargainPlayer[]; onSelect: (player: Player) => void; historical?: boolean }) {
  const rail = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!historical || !rail.current) return
    const container = rail.current
    const cards = Array.from(container.children) as HTMLElement[]

    function updateCards() {
      const left = container.getBoundingClientRect().left
      const right = left + container.clientWidth
      for (const card of cards) {
        const bounds = card.getBoundingClientRect()
        const offset = Math.max(left - bounds.left, bounds.right - right, 0)
        const turn = Math.min(offset / (bounds.width * .65), 1)
        const direction = bounds.left < left ? 1 : -1
        card.style.setProperty('--card-angle', `${direction * turn * 150}deg`)
        card.style.setProperty('--card-shift', `${direction * turn * 25}%`)
        card.style.setProperty('--card-scale', String(1 - turn * .28))
      }
    }

    updateCards()
    container.addEventListener('scroll', updateCards, { passive: true })
    const observer = new ResizeObserver(updateCards)
    observer.observe(container)
    return () => {
      container.removeEventListener('scroll', updateCards)
      observer.disconnect()
    }
  }, [entries, historical])

  return (
    <div
      ref={historical ? rail : undefined}
      className={`${styles.cases} ${historical ? styles.historyCases : ''}`}
      role={historical ? 'group' : undefined}
      aria-labelledby={historical ? 'historical-cases-heading' : undefined}
      tabIndex={historical ? 0 : undefined}
    >
      {entries.map((player) => {
        const key = playerKey(player)
        const card = (
          <a className={styles.case} key={key} href="#comparison" onClick={() => onSelect(player)}>
            <div>
              <p className={styles.caseLabel}>{player.fee === 0 ? '자유계약' : feeLabel(player.fee)} · {player.to} · {leagues[player.league]} · {player.season}</p>
              <h3>{player.name}</h3>
              <p>{player.highlight}</p>
              <span className={styles.caseAction}>기록 비교하기</span>
            </div>
            <Image className={player.photo.endsWith('/reyna.jpg') ? styles.bargainPhoto + ' ' + styles.matchPhoto : styles.bargainPhoto} src={player.photo} alt="" width={128} height={160} />
          </a>
        )
        return historical ? <div className={styles.historyCard} key={key}>{card}</div> : card
      })}
    </div>
  )
}

export default function TransferComparison() {
  const heroRef = useRef<HTMLElement>(null)
  const seasonStripRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    const strip = seasonStripRef.current
    if (!hero || !strip) return

    function scrollPlayers(event: WheelEvent) {
      if (!strip || !event.cancelable || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      if (event.target instanceof Element && event.target.closest('select')) return

      const max = strip.scrollWidth - strip.clientWidth
      const current = strip.scrollLeft
      if (max <= 1 || (event.deltaY < 0 ? current <= 0 : current >= max - 1)) return

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? strip.clientWidth : 1
      event.preventDefault()
      strip.scrollLeft = current + event.deltaY * unit
    }

    hero.addEventListener('wheel', scrollPlayers, { passive: false })
    return () => hero.removeEventListener('wheel', scrollPlayers)
  }, [])

  const [heroLeague, setHeroLeague] = useState<League>('PL')
  const [leagueRecordId, setLeagueRecordId] = useState('')
  const [recordIndex, setRecordIndex] = useState<number | null>(null)
  const [live, setLive] = useState<LiveTransfer | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const liveSelected = heroLeague === 'PL' && recordIndex === null && live !== null
  const availableRecords = heroLeague === 'PL' ? [] : [...leagueRecords[heroLeague]].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date))
  const leagueRecord = availableRecords.find((entry) => entry.id === leagueRecordId) ?? availableRecords[0]
  const record = records[recordIndex ?? 0]
  const previewId = liveSelected || leagueRecord ? undefined : record.previewId
  const [preview, setPreview] = useState<{ id: string; portrait: string | null; original?: boolean } | null>(null)

  useEffect(() => {
    if (!previewId) return
    const controller = new AbortController()
    fetch('/api/transfer-value/nexon-preview?id=' + previewId, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const data = await response.json() as { portrait: string | null; original?: boolean }
        if (!controller.signal.aborted) setPreview({ id: previewId, ...data })
      })
      .catch(() => {})
    return () => controller.abort()
  }, [previewId])

  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    async function loadTransfer() {
      try {
        const response = await fetch('/api/transfer-value', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) return
        const data = await response.json() as { transfer: LiveTransfer | null; refreshing: boolean }
        if (controller.signal.aborted) return
        setLive(data.transfer)
        setRefreshing(data.refreshing)
        if (data.refreshing) timer = window.setTimeout(loadTransfer, 15_000)
      } catch { /* The initial season records remain visible during an unavailable request. */ }
    }
    void loadTransfer()
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [])
  const selectedPreview = preview?.id === previewId && preview?.portrait
    ? preview
    : previewId ? transferPreviewFallbacks[previewId] : undefined
  const enhancedPalmerPhoto = previewId === 'palmer'
    && selectedPreview?.portrait === transferPreviewFallbacks.palmer?.portrait
  const previousPhoto = previewId
    ? {
        image: enhancedPalmerPhoto ? '/players/palmer-man-city-enhanced.png' : selectedPreview?.portrait,
        original: selectedPreview?.original,
      }
    : previousPhotos[record.season]
  const selections = records.map((entry, index) => ({
    key: playerKey(entry), season: entry.season, name: entry.name, fee: entry.fee, label: feeLabel(entry.fee), index,
  }))
  if (live) selections.push({
    key: live.id, season: live.season + ' · 최신 이적', name: live.name,
    // ECB reference rate on 2026-11-30, used only to order the mixed-currency test list.
    fee: live.amount / 1_000_000 * (live.currency === 'EUR' ? .8349 : 1),
    label: liveFee(live), index: -1,
  })
  selections.sort(byFee)
  const leaguePicker = (
    <div className={styles.eyebrow}>
      <select className={styles.heroLeague} aria-label="최고 이적료 리그 선택" value={heroLeague} onChange={(event) => {
        setHeroLeague(event.target.value as League)
        setLeagueRecordId('')
      }}>
        {(Object.keys(leagues) as League[]).map((key) => <option key={key} value={key}>{leagues[key]}</option>)}
      </select>
      {' · '}{previewId ? '주요 이적' : '시즌 최고 이적료'}
    </div>
  )
  const [anchor, setAnchor] = useState<Player>(records[0])
  const [opponentKey, setOpponentKey] = useState('')
  const [samePosition, setSamePosition] = useState(false)
  const [per90, setPer90] = useState(false)
  const [league, setLeague] = useState<League | 'all'>('all')
  const matchesLeague = (player: BargainPlayer) => league === 'all' || player.league === league
  const currentEntries = currentBargains.filter(matchesLeague).sort(byFee)
  const pastEntries = historicalBargains.filter(matchesLeague).sort(byFee)
  const opponents = getOpponents(anchor, samePosition)
  const opponent = opponents.find((player) => playerKey(player) === opponentKey) ?? opponents[0]
  const comparison: Player[] = opponent ? [anchor, opponent] : [anchor]

  function selectComparison(player: Player, other?: Player) {
    setAnchor(player)
    setOpponentKey(other ? playerKey(other) : '')
    setSamePosition(false)
  }

  return (
    <main className={styles.main}>
      <header ref={heroRef} className={styles.hero} data-season={leagueRecord?.season ?? (liveSelected ? live.season : record.season)}>
        {leagueRecord ? <LivePoster key={leagueRecord.id} transfer={leagueRecord} historical={leagueRecord} leaguePicker={leaguePicker} />
          : liveSelected ? <LivePoster key={live.id} transfer={live} leaguePicker={leaguePicker} /> : <div className={styles.record} aria-live="polite">
          <div className={styles.recordDetails}>
            <div className={styles.recordText}>
              {leaguePicker}
              <h1>{record.name}</h1>
              <strong>{feeLabel(record.fee)}</strong>
              <p className={styles.feeNote}>{record.feeNote}</p>
              <a className={styles.jump} href="#comparison" onClick={() => selectComparison(record)}>{record.name} 비교하기</a>
            </div>
            <div className={styles.transferRoute} aria-label="이적 경로">
              <ClubMark name={record.from} />
              <span className={styles.transferArrow} aria-label="에서">→</span>
              <ClubMark name={record.to} />
            </div>
            <div className={styles.portraitStage}>
              {previousPhoto?.image && <div className={previousPhoto.original ? styles.previousFrame : `${styles.previousFrame} ${styles.aiPreviousFrame}`}>
                <Image
                  className={styles.previousPortrait}
                  src={previousPhoto.image}
                  alt={`${record.from} 유니폼을 입은 ${record.name}${enhancedPalmerPhoto ? " · AI 화질 보정" : previousPhoto.original ? "" : " · AI 재현"}`}
                  width={360}
                  height={440}
                  loading="eager"
                  unoptimized
                />
              </div>}
              <div className={styles.portraitFrame}>
                <Image className={styles.portrait} src={record.photo} alt={`${record.to} 이적 후 ${record.name}`} width={360} height={440} unoptimized />
              </div>
            </div>
          </div>
          <SeasonStats stats={record} />
        </div>}
        {heroLeague === 'PL' && refreshing && <p className={styles.feedStatus} role="status">최신 이적 내역 확인 중</p>}
        <div ref={seasonStripRef} className={styles.seasonStrip} role="group" aria-label="이적 선수 선택" tabIndex={0}>
          {leagueRecord ? availableRecords.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={entry.id === leagueRecord.id} onClick={() => setLeagueRecordId(entry.id)}>
              <span>{entry.season}</span>
              <b>{entry.name}</b>
              <strong>{liveFee(entry)}</strong>
            </button>
          )) : selections.map(({ key, season, name, label, index }) => (
            <button type="button" key={key} aria-pressed={index === -1 ? liveSelected : !liveSelected && (recordIndex ?? 0) === index} onClick={() => setRecordIndex(index === -1 ? null : index)}>
              <span>{season}</span>
              <b>{name}</b>
              <strong>{label}</strong>
            </button>
          ))}
        </div>
      </header>

      <section id="comparison" className={styles.section} aria-labelledby="comparison-heading">
        <h2 id="comparison-heading">비슷한 이적료, 첫 시즌 비교</h2>
        <div className={styles.compareControls}>
          <label>
            <span>기준 선수</span>
            <select value={playerKey(anchor)} onChange={(event) => {
              const next = players.find((player) => playerKey(player) === event.target.value)
              if (next) selectComparison(next)
            }}>
              {players.map((player) => <option key={playerKey(player)} value={playerKey(player)}>{comparisonOptionLabel(player)}</option>)}
            </select>
          </label>
          <label>
            <span>비교 상대 · 이적료 차이순</span>
            <select value={opponent ? playerKey(opponent) : ''} onChange={(event) => setOpponentKey(event.target.value)} disabled={!opponent}>
              {!opponent && <option value="">조건에 맞는 선수가 없습니다</option>}
              {opponents.map((player) => (
                <option key={playerKey(player)} value={playerKey(player)}>{comparisonOptionLabel(player)}</option>
              ))}
            </select>
          </label>
          <label className={styles.positionFilter}>
            <input type="checkbox" checked={samePosition} onChange={(event) => setSamePosition(event.target.checked)} />
            같은 포지션군만 보기
          </label>
        </div>

        <div aria-live="polite">
          <div className={styles.cards}>
            {comparison.map((player) => (
              <article className={styles.card} key={playerKey(player)}>
                <p className={styles.playerMeta}>{player.season} · {player.role}</p>
                <div className={styles.playerHeading}>
                  <Image className={player.photo.endsWith('/reyna.jpg') ? styles.matchPhoto : undefined} src={player.photo} alt="" width={52} height={62} unoptimized={!player.photo.startsWith('/players/bargains/')} />
                  <h3>{player.name}</h3>
                </div>
                <p className={styles.playerRoute}>{player.from} → {player.to}</p>
                <strong>{player.fee === 0 ? '자유계약' : feeLabel(player.fee)}</strong>
                {player.feeNote && <p>{player.feeNote}</p>}
                <div className={styles.sources}>
                  <a href={player.statsSource}>기록 출처</a>
                </div>
              </article>
            ))}
          </div>
          {opponent && <p className={styles.gap}>보도 이적료 차이 <strong>{formatGap(anchor, opponent)}</strong></p>}
          <div className={styles.statsHeading}>
            <h3 id="comparison-stats">이적 후 첫 리그 시즌</h3>
            <div className={styles.options} role="group" aria-label="경기 기록 단위">
              <button type="button" aria-pressed={!per90} onClick={() => setPer90(false)}>시즌 누적</button>
              <button type="button" aria-pressed={per90} onClick={() => setPer90(true)}>90분당</button>
            </div>
          </div>
          <table className={styles.table} aria-labelledby="comparison-stats">
            <thead>
              <tr>
                <th scope="col">지표</th>
                {comparison.map((player) => (
                  <th key={playerKey(player)} scope="col">
                    {player.name}<small>{player.to} · {leagues[getLeague(player)]} · {player.season}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map(({ label, value, unit = '', rate }) => {
                const normalized = per90 && rate
                const decimals = normalized ? 2 : 0
                const amounts = comparison.map((player) => normalized ? value(player) * 90 / player.minutes : value(player))
                const scaleMax = Math.max(...amounts) || 1
                return (
                  <tr key={label}>
                    <th scope="row">
                      {label}{normalized && <small>90분당</small>}
                    </th>
                    {comparison.map((player, index) => {
                      const display = amounts[index].toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
                      return (
                        <td key={playerKey(player)}>
                          <span className={styles.statValue}>{display}</span>{unit && <small className={styles.statUnit}>{unit}</small>}
                          <span className={styles.statBar} aria-hidden="true">
                            <span style={{ width: `${amounts[index] / scaleMax * 100}%` }} />
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className={styles.note}>이적료는 파운드화 보도 금액이며 출처에 따라 옵션 포함 여부가 다릅니다. 경기 기록은 컵 대회를 제외합니다. 90분당 보기에서도 출전 경기와 출전 시간은 시즌 누적으로 표시합니다.</p>
      </section>

      <div id="cases" className={styles.section}>
        <div className={styles.leagueFilters} role="group" aria-label="저가 영입 리그 필터">
          <button type="button" aria-pressed={league === 'all'} aria-controls="league-cases" onClick={() => setLeague('all')}>전체</button>
          {(Object.keys(leagues) as League[]).map((key) => (
            <button key={key} type="button" aria-pressed={league === key} aria-controls="league-cases" onClick={() => setLeague(key)}>{leagues[key]}</button>
          ))}
        </div>

        <div id="league-cases" aria-live="polite">
          <section aria-labelledby="cases-heading">
            <h2 id="cases-heading">이번 시즌 저가 영입</h2>
            <p className={styles.context}>2026/27 · 2026.12.01 기준</p>
            <BargainCards entries={currentEntries} onSelect={selectComparison} />
          </section>

          <section className={styles.section} aria-labelledby="historical-cases-heading">
            <h2 id="historical-cases-heading">역대 알짜 영입</h2>
            <BargainCards entries={pastEntries} onSelect={selectComparison} historical />
          </section>
        </div>
      </div>
    </main>
  )
}
