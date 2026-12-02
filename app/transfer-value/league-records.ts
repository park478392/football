import type { LiveSeasonStats, LiveTransfer } from './live-transfer'
import { reconstructedDestinationPhoto, reconstructedPreviousPhoto, restoredActionPhoto } from './portrait-enhancements'

export const leagues = {
  PL: '프리미어리그',
  PD: '라리가',
  SA: '세리에 A',
  FL1: '리그앙',
  BL1: '분데스리가',
} as const

export type League = keyof typeof leagues
export type LeagueRecord = LiveTransfer & {
  previousPhoto?: { url: string; generated: boolean; enhanced?: boolean }
  fallbackPreviousPhoto?: string
  displayPhoto?: string
  photoEnhanced?: boolean
  generatedPhoto?: boolean
  profilePhoto?: boolean
  portraitLookup?: { nexonId: number; fromName: string; toName: string }
  source: string
  reported?: boolean
}

const club = (name: string, id: number) => ({ name, crest: `https://crests.football-data.org/${id}.png` })
const atletico = club('아틀레티코 마드리드', 78)
const barcelona = club('바르셀로나', 81)
const juventus = club('유벤투스', 109)
const paris = club('파리 생제르맹', 524)
const bayern = club('바이에른 뮌헨', 5)
const real = club('레알 마드리드', 86)
const dortmund = club('도르트문트', 4)
const liverpool = club('리버풀', 64)
const spurs = club('토트넘', 73)
const monaco = club('AS 모나코', 548)
const napoli = club('나폴리', 113)
const inter = club('인테르', 108)
const united = club('맨체스터 유나이티드', 66)
const city = club('맨체스터 시티', 65)
const benfica = club('벤피카', 1903)
const action = (id: number) => `https://fco.dn.nexoncdn.co.kr/live/externalAssets/common/playersAction/p${id}.png`
const generated = (file: string) => `/players/transfer-records/${file}.png`

function stats(season: string, league: string, apps: number, goals: number, minutes: number | null = null, assists: number | null = null): LiveSeasonStats {
  return { season, league, apps, goals, minutes, assists, penalties: null }
}

function record(entry: Omit<LeagueRecord, 'currency' | 'portrait'>): LeagueRecord {
  return { ...entry, currency: 'EUR', portrait: 'unavailable' }
}

const feeSources = {
  PD: 'https://www.transfermarkt.co.uk/cristiano-ronaldo-neymar-amp-co-the-top-100-most-expensive-laliga-signings-in-history/view/news/481847',
  SA: 'https://www.footballtransfers.com/us/transfer-news/it-serie-a/2026/10/the-10-most-expensive-serie-a-transfers-of-all-time',
  FL1: 'https://www.footballtransfers.com/en/transfer-news/fr-ligue-1/2024/09/ligue-1-most-expensive-transfers-all-time-record-signing',
  BL1: 'https://www.transfermarkt.com/bayern-munich/transferrekorde/verein/27',
} as const

function additionalRecord(
  league: Exclude<League, 'PL'>,
  entry: Pick<LeagueRecord, 'id' | 'name' | 'season' | 'date' | 'from' | 'to' | 'portraitLookup'> & {
    millions: number
    photo?: string
    previousAction?: number
    destinationAction?: number
    firstSeason?: [apps: number, goals: number]
    source?: string
  },
): LeagueRecord {
  const { millions, firstSeason, source, photo, previousAction, destinationAction, ...transfer } = entry
  const restoredDestination = destinationAction ? restoredActionPhoto(destinationAction) : undefined
  const reconstructedDestination = destinationAction ? undefined : reconstructedDestinationPhoto(transfer.id)
  const restoredPrevious = previousAction ? restoredActionPhoto(previousAction) : undefined
  return record({
    ...transfer,
    amount: Math.round(millions * 1_000_000),
    photo: destinationAction ? action(destinationAction) : photo ?? `https://fco.dn.nexoncdn.co.kr/live/externalAssets/common/players/p${entry.portraitLookup?.nexonId}.png`,
    displayPhoto: restoredDestination ?? reconstructedDestination,
    photoEnhanced: Boolean(restoredDestination),
    generatedPhoto: Boolean(reconstructedDestination),
    profilePhoto: !destinationAction,
    previousPhoto: previousAction ? { url: restoredPrevious ?? action(previousAction), generated: false, enhanced: Boolean(restoredPrevious) } : undefined,
    fallbackPreviousPhoto: previousAction ? undefined : reconstructedPreviousPhoto(transfer.id),
    before: null,
    after: firstSeason ? stats(entry.season, leagues[league], ...firstSeason) : null,
    source: source ?? feeSources[league],
    reported: true,
  })
}

export const leagueRecords: Record<Exclude<League, 'PL'>, LeagueRecord[]> = {
  PD: [
    additionalRecord('PD', { id: 'dembele-dortmund', name: '우스만 뎀벨레', season: '2017/18', date: '2017-08-25', millions: 105,
      from: dortmund, to: barcelona, destinationAction: 221231443, firstSeason: [17, 3], portraitLookup: { nexonId: 231443, fromName: 'Borussia Dortmund', toName: 'FC Barcelona' },
      source: 'https://www.fcbarcelona.com/en/news/748188/ousmane-dembl-fc-barcelonas-new-signing' }),
    additionalRecord('PD', { id: 'coutinho-liverpool', name: '필리피 쿠티뉴', season: '2017/18', date: '2018-01-06', millions: 135,
      from: liverpool, to: barcelona, firstSeason: [18, 8], portraitLookup: { nexonId: 189242, fromName: 'Liverpool', toName: 'FC Barcelona' } }),
    additionalRecord('PD', { id: 'bellingham-dortmund', name: '주드 벨링엄', season: '2023/24', date: '2023-06-14', millions: 103,
      from: dortmund, to: real, photo: '/players/125010.png', destinationAction: 810252371, previousAction: 280252371, firstSeason: [28, 19], portraitLookup: { nexonId: 252371, fromName: 'Borussia Dortmund', toName: 'Real Madrid' } }),
    additionalRecord('PD', { id: 'hazard-chelsea', name: '에덴 아자르', season: '2019/20', date: '2019-06-07', millions: 115,
      from: club('첼시', 61), to: real, destinationAction: 221183277, firstSeason: [16, 1], portraitLookup: { nexonId: 183277, fromName: 'Chelsea', toName: 'Real Madrid' } }),
    additionalRecord('PD', { id: 'bale-tottenham', name: '가레스 베일', season: '2013/14', date: '2013-09-01', millions: 101,
      from: spurs, to: real, destinationAction: 221173731, firstSeason: [27, 15], portraitLookup: { nexonId: 173731, fromName: 'Tottenham Hotspur', toName: 'Real Madrid' } }),
    additionalRecord('PD', { id: 'ronaldo-united', name: '크리스티아누 호날두', season: '2009/10', date: '2009-06-26', millions: 94,
      from: united, to: real, firstSeason: [29, 26], portraitLookup: { nexonId: 20801, fromName: 'Manchester United', toName: 'Real Madrid' } }),
    additionalRecord('PD', { id: 'tchouameni-monaco', name: '오렐리앵 추아메니', season: '2022/23', date: '2022-06-11', millions: 80,
      from: monaco, to: real, destinationAction: 280241637, firstSeason: [33, 0], portraitLookup: { nexonId: 241637, fromName: 'AS Monaco', toName: 'Real Madrid' } }),
    record({
      id: 'felix-benfica', name: '주앙 펠릭스', season: '2019/20', date: '2019-07-03', amount: 126_000_000,
      from: club('벤피카', 1903), to: atletico, photo: generated('felix-atletico-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('felix-benfica'), generated: true },
      before: stats('2018/19', '프리메이라리가', 26, 15),
      after: stats('2019/20', leagues.PD, 27, 6, 1754, 1),
      source: 'https://www.slbenfica.pt/en-us/agora/noticias/2019/07/03/futebol-benfica-comunicado-cmvm-joao-felix-atletico-de-madrid',
    }),
    record({
      id: 'griezmann-atletico', name: '앙투안 그리즈만', season: '2019/20', date: '2019-07-12', amount: 120_000_000,
      from: atletico, to: barcelona, photo: generated('griezmann-barcelona-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('griezmann-atletico'), generated: true },
      before: stats('2018/19', leagues.PD, 37, 15),
      after: stats('2019/20', leagues.PD, 35, 9, null, 4),
      source: 'https://www.fcbarcelona.com/en/news/1277948/barca-sign-griezmann',
    }),
  ],
  SA: [
    additionalRecord('SA', { id: 'de-ligt-ajax', name: '마테이스 더리흐트', season: '2019/20', date: '2019-07-18', millions: 85.5,
      from: club('아약스', 678), to: juventus, photo: '/players/7549-current.webp', firstSeason: [29, 4], portraitLookup: { nexonId: 235243, fromName: 'Ajax', toName: 'Juventus' } }),
    additionalRecord('SA', { id: 'vlahovic-fiorentina', name: '두샨 블라호비치', season: '2021/22', date: '2022-01-28', millions: 85.4,
      from: club('피오렌티나', 99), to: juventus, firstSeason: [15, 7], portraitLookup: { nexonId: 246430, fromName: 'Fiorentina', toName: 'Juventus' } }),
    additionalRecord('SA', { id: 'arthur-barcelona', name: '아르투르 멜루', season: '2020/21', date: '2020-06-29', millions: 80.6,
      from: barcelona, to: juventus, previousAction: 221230658, firstSeason: [22, 1], portraitLookup: { nexonId: 230658, fromName: 'FC Barcelona', toName: 'Juventus' } }),
    additionalRecord('SA', { id: 'osimhen-lille', name: '빅터 오시멘', season: '2020/21', date: '2020-07-31', millions: 78.9,
      from: club('릴', 521), to: napoli, firstSeason: [24, 10], portraitLookup: { nexonId: 232293, fromName: 'Lille OSC', toName: 'Napoli' } }),
    additionalRecord('SA', { id: 'lukaku-united', name: '로멜루 루카쿠', season: '2019/20', date: '2019-08-08', millions: 74,
      from: united, to: inter, firstSeason: [36, 23], portraitLookup: { nexonId: 192505, fromName: 'Manchester United', toName: 'Inter Milan' } }),
    additionalRecord('SA', { id: 'koopmeiners-atalanta', name: '테운 코프메이너르스', season: '2024/25', date: '2024-08-28', millions: 58.4,
      from: club('아탈란타', 102), to: juventus, photo: '/players/7693.webp', portraitLookup: { nexonId: 247246, fromName: 'Atalanta', toName: 'Juventus' } }),
    additionalRecord('SA', { id: 'buffon-parma', name: '잔루이지 부폰', season: '2001/02', date: '2001-07-03', millions: 52.88,
      from: club('파르마', 112), to: juventus, firstSeason: [34, 0], portraitLookup: { nexonId: 1179, fromName: 'Parma', toName: 'Juventus' },
      source: 'https://www.transfermarkt.com/gianluigi-buffon/transfers/spieler/5023/transfer_id/8312' }),
    record({
      id: 'ronaldo-real', name: '크리스티아누 호날두', season: '2018/19', date: '2018-07-10', amount: 100_000_000,
      from: club('레알 마드리드', 86), to: juventus, photo: generated('ronaldo-juventus'), generatedPhoto: true,
      previousPhoto: { url: generated('ronaldo-real'), generated: true },
      before: stats('2017/18', leagues.PD, 27, 26),
      after: stats('2018/19', leagues.SA, 31, 21, 2688, 8),
      source: 'https://www.juventus.com/it/news/articoli/welcometoju-cristiano',
    }),
    record({
      id: 'higuain-napoli', name: '곤살로 이과인', season: '2016/17', date: '2016-07-26', amount: 90_000_000,
      from: club('나폴리', 113), to: juventus, photo: generated('higuain-juventus'), generatedPhoto: true,
      previousPhoto: { url: generated('higuain-napoli'), generated: true },
      before: stats('2015/16', leagues.SA, 35, 36),
      after: stats('2016/17', leagues.SA, 38, 24, 2968, 1),
      source: 'https://www.juventus.com/en/news/articles/higuain-joins-juventus',
    }),
  ],
  FL1: [
    additionalRecord('FL1', { id: 'kolo-muani-frankfurt', name: '랑달 콜로 무아니', season: '2023/24', date: '2023-09-01', millions: 95,
      from: club('아인트라흐트 프랑크푸르트', 19), to: paris, previousAction: 280237679, destinationAction: 810237679, firstSeason: [26, 6], portraitLookup: { nexonId: 237679, fromName: 'Eintracht Frankfurt', toName: 'Paris Saint-Germain' } }),
    additionalRecord('FL1', { id: 'kvaratskhelia-napoli', name: '흐비차 크바라츠헬리아', season: '2024/25', date: '2025-01-17', millions: 70,
      from: napoli, to: paris, destinationAction: 834247635, firstSeason: [14, 4], portraitLookup: { nexonId: 247635, fromName: 'Napoli', toName: 'Paris Saint-Germain' } }),
    additionalRecord('FL1', { id: 'hakimi-inter', name: '아슈라프 하키미', season: '2021/22', date: '2021-07-06', millions: 68,
      from: inter, to: paris, destinationAction: 260235212, firstSeason: [32, 4], portraitLookup: { nexonId: 235212, fromName: 'Inter Milan', toName: 'Paris Saint-Germain' } }),
    additionalRecord('FL1', { id: 'ramos-benfica', name: '곤살루 하무스', season: '2023/24', date: '2023-08-07', millions: 65,
      from: benfica, to: paris, previousAction: 280256903, destinationAction: 810256903, firstSeason: [29, 11], portraitLookup: { nexonId: 256903, fromName: 'Benfica', toName: 'Paris Saint-Germain' } }),
    additionalRecord('FL1', { id: 'cavani-napoli', name: '에딘손 카바니', season: '2013/14', date: '2013-07-16', millions: 64.5,
      from: napoli, to: paris, destinationAction: 221179813, firstSeason: [30, 16], portraitLookup: { nexonId: 179813, fromName: 'Napoli', toName: 'Paris Saint-Germain' }, source: 'https://www.transfermarkt.fr/ligue-1/transferrekorde/wettbewerb/FR1' }),
    additionalRecord('FL1', { id: 'di-maria-united', name: '앙헬 디 마리아', season: '2015/16', date: '2015-08-06', millions: 63,
      from: united, to: paris, destinationAction: 221183898, firstSeason: [29, 10], portraitLookup: { nexonId: 183898, fromName: 'Manchester United', toName: 'Paris Saint-Germain' } }),
    additionalRecord('FL1', { id: 'ugarte-sporting', name: '마누엘 우가르테', season: '2023/24', date: '2023-07-07', millions: 60,
      from: club('스포르팅 CP', 498), to: paris, previousAction: 260253306, destinationAction: 810253306, firstSeason: [25, 0], portraitLookup: { nexonId: 253306, fromName: 'Sporting CP', toName: 'Paris Saint-Germain' }, source: 'https://www.transfermarkt.fr/ligue-1/transferrekorde/wettbewerb/FR1' }),
    record({
      id: 'neymar-barcelona', name: '네이마르', season: '2017/18', date: '2017-08-03', amount: 222_000_000,
      from: barcelona, to: paris, photo: generated('neymar-psg-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('neymar-barcelona'), generated: true },
      before: stats('2016/17', leagues.PD, 30, 13),
      after: stats('2017/18', leagues.FL1, 20, 19, 1796, 13),
      source: 'https://www.fcbarcelona.com/en/football/first-team/news/748497/fc-barcelona-communique-on-neymar-jr',
    }),
    record({
      id: 'mbappe-monaco', name: '킬리안 음바페', season: '2017/18', date: '2017-08-31', amount: 180_000_000,
      from: club('AS 모나코', 548), to: paris, photo: generated('mbappe-psg-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('mbappe-monaco'), generated: true },
      before: stats('2016/17', leagues.FL1, 29, 15),
      after: stats('2017/18', leagues.FL1, 27, 13, 2094, 8),
      source: 'https://media.psg.fr/image/upload/v1771575276/De%CC%81cision_CPH_16_de%CC%81cembre_2025_jolc91.pdf#page=7',
    }),
  ],
  BL1: [
    additionalRecord('BL1', { id: 'diaz-liverpool', name: '루이스 디아스', season: '2025/26', date: '2025-07-30', millions: 70,
      from: liverpool, to: bayern, previousAction: 834241084, destinationAction: 856241084, portraitLookup: { nexonId: 241084, fromName: 'Liverpool', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'de-ligt-juventus', name: '마테이스 더리흐트', season: '2022/23', date: '2022-07-19', millions: 67,
      from: juventus, to: bayern, destinationAction: 280235243, firstSeason: [31, 3], portraitLookup: { nexonId: 235243, fromName: 'Juventus', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'olise-palace', name: '마이클 올리세', season: '2024/25', date: '2024-07-07', millions: 53,
      from: club('크리스털 팰리스', 354), to: bayern, destinationAction: 834247827, firstSeason: [34, 12], portraitLookup: { nexonId: 247827, fromName: 'Crystal Palace', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'palhinha-fulham', name: '주앙 팔리냐', season: '2024/25', date: '2024-07-11', millions: 51,
      from: club('풀럼', 63), to: bayern, destinationAction: 834229391, firstSeason: [17, 0], portraitLookup: { nexonId: 229391, fromName: 'Fulham', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'kim-napoli', name: '김민재', season: '2023/24', date: '2023-07-18', millions: 50,
      from: napoli, to: bayern, destinationAction: 810237086, firstSeason: [25, 1], portraitLookup: { nexonId: 237086, fromName: 'Napoli', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'sane-city', name: '르로이 자네', season: '2020/21', date: '2020-07-03', millions: 49,
      from: city, to: bayern, destinationAction: 242222492, firstSeason: [32, 6], portraitLookup: { nexonId: 222492, fromName: 'Manchester City', toName: 'Bayern Munich' } }),
    additionalRecord('BL1', { id: 'upamecano-leipzig', name: '다요 우파메카노', season: '2021/22', date: '2021-07-01', millions: 42.5,
      from: club('RB 라이프치히', 721), to: bayern, previousAction: 221229558, destinationAction: 260229558, firstSeason: [28, 1], portraitLookup: { nexonId: 229558, fromName: 'RB Leipzig', toName: 'Bayern Munich' } }),
    record({
      id: 'kane-tottenham', name: '해리 케인', season: '2023/24', date: '2023-08-12', amount: 100_000_000, reported: true,
      from: club('토트넘', 73), to: bayern, photo: generated('kane-bayern-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('kane-tottenham-hd'), generated: false, enhanced: true },
      before: stats('2022/23', leagues.PL, 38, 30),
      after: stats('2023/24', leagues.BL1, 32, 36, 2839, 8),
      source: 'https://as.com/futbol/internacional/existe-una-clausula-de-recompra-para-kane-n/',
    }),
    record({
      id: 'hernandez-atletico', name: '뤼카 에르난데스', season: '2019/20', date: '2019-07-01', amount: 80_000_000,
      from: atletico, to: bayern, photo: generated('hernandez-bayern-hd'), photoEnhanced: true,
      previousPhoto: { url: generated('hernandez-atletico'), generated: true },
      before: stats('2018/19', leagues.PD, 14, 1),
      after: stats('2019/20', leagues.BL1, 19, 0, 921, 1),
      source: 'https://inside.fifa.com/en/news/world-cup-winner-lucas-hernandez-completes-bayern-switch',
    }),
  ],
}
