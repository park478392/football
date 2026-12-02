import 'server-only'
import type { LiveTransfer } from '../../transfer-value/live-transfer'

const metadata = 'https://open.api.nexon.com/static/fconline/meta'
const actions = 'https://fco.dn.nexoncdn.co.kr/live/externalAssets/common/playersAction'
// These renders show plain shirts without identifying club marks.
const unbrandedActions = new Set([260230658, 810247635])
const normalize = (name: string) => name.normalize('NFKD').replace(/\p{M}/gu, '').normalize('NFC').toLowerCase().replace(/[^a-z0-9가-힣]/g, '')
const catalogAliases: Record<string, string[]> = {
  enzofernandez: ['엔소 페르난데스'],
  alexanderisak: ['알렉산데르 이사크'],
  moisescaicedo: ['모이세스 카이세도', 'M. 카이세도'],
  jackgrealish: ['잭 그릴리시'],
  dominicsolanke: ['도미닉 솔란케'],
  declanrice: ['데클런 라이스'],
  colepalmer: ['콜 파머'],
  jamesmaddison: ['제임스 매디슨'],
}

async function identify(parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>) {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) return null
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite'
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }),
  })
  if (!response.ok) return null
  const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }
  const answer = data.candidates?.[0]?.content?.parts?.find((part) => part.text)?.text
  return answer ? JSON.parse(answer) as unknown : null
}

export async function findNexonPortrait(transfer: Pick<LiveTransfer, 'name' | 'date'> & { from: Pick<LiveTransfer['from'], 'name'>; nexonId?: number; earliestYear?: number }): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY?.trim()) return null
  const transferYear = Number(transfer.date.slice(0, 4))
  if (transferYear < 2019) return null
  try {
    const [classResponse, cardResponse, aliases] = await Promise.all([
      fetch(`${metadata}/class.json`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) }),
      // The complete SPID catalog exceeds Next.js's fetch cache size limit.
      fetch(`${metadata}/spid.json`, { cache: 'no-store', signal: AbortSignal.timeout(10000) }),
      transfer.nexonId ? null : identify([{ text: `Return a JSON array of up to six likely Korean EA SPORTS FC Online displayed names for the footballer ${JSON.stringify(transfer.name)}, formerly of ${JSON.stringify(transfer.from.name)}. Include full-name and initial-plus-surname spellings. Return an empty array if unknown.` }]).catch(() => null),
    ])
    if (!classResponse.ok || !cardResponse.ok) return null
    const classes = await classResponse.json() as Array<{ class: number; className: string }>
    const cards = await cardResponse.json() as Array<{ id: number; name: string }>
    const ucl = new Map(classes.flatMap(({ class: id, className }) => {
      const year = className.match(/^(\d{2})\s+UCL\b/i)
      return year ? [[id, 2000 + Number(year[1])] as const] : []
    }))
    const names = new Set([transfer.name, ...(catalogAliases[normalize(transfer.name)] ?? []), ...(Array.isArray(aliases) ? aliases.filter((alias): alias is string => typeof alias === 'string' && /\s/.test(alias.trim())).slice(0, 6) : [])].map(normalize))
    const candidates = cards
      .flatMap(({ id, name }) => {
        if (unbrandedActions.has(id)) return []
        const year = ucl.get(Math.floor(id / 1_000_000))
        const matches = transfer.nexonId ? id % 1_000_000 === transfer.nexonId : names.has(normalize(name))
        return year && year >= (transfer.earliestYear ?? 2019) && year <= transferYear && matches ? [{ id, year }] : []
      })
      .sort((a, b) => b.year - a.year)
      .slice(0, 6)

    const checked = await Promise.all(candidates.map(async ({ id }) => {
      const url = `${actions}/p${id}.png`
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/png')) return null
        const bytes = Buffer.from(await response.arrayBuffer())
        if (!bytes.length || bytes.length > 512_000) return null
        const answer = await identify([
          { inlineData: { mimeType: 'image/png', data: bytes.toString('base64') } },
          { text: `Inspect the visible shirt in this EA SPORTS FC Online action shot. Return {"matches":true} only if identifiable shirt details such as crest or sponsor clearly identify ${JSON.stringify(transfer.from.name)}. The expected player is ${JSON.stringify(transfer.name)}. Reject a different club, a national team, ambiguous colors alone, or a generic headshot. When uncertain return {"matches":false}.` },
        ])
        return answer && typeof answer === 'object' && 'matches' in answer && answer.matches === true ? url : null
      } catch {
        return null
      }
    }))
    return checked.find((url) => url !== null) ?? null
  } catch {
    return null
  }
}
