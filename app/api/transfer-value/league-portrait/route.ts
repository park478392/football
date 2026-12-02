import { createHash } from 'node:crypto'
import { leagueRecords, type LeagueRecord } from '../../../transfer-value/league-records'
import { findNexonPortrait } from '../nexon-portrait'
import { generatePortrait, portraitReady } from '../portraits'

export const maxDuration = 120

const records = new Map(Object.values(leagueRecords).flat()
  .filter((entry) => entry.portraitLookup)
  .map((entry) => [entry.id, entry]))
type ArchivePhotos = { previous: LeagueRecord['previousPhoto']; destination: string | null }
const requests = new Map<string, { expires: number; result: Promise<ArchivePhotos> }>()

async function loadPreviousPhoto(entry: LeagueRecord) {
  if (!entry.portraitLookup || entry.previousPhoto) return entry.previousPhoto
  const transfer = { name: entry.name, date: entry.date, from: { name: entry.portraitLookup.fromName }, nexonId: entry.portraitLookup.nexonId }
  const source = await findNexonPortrait(transfer)
  if (source) return { url: source, generated: false }
  if (entry.fallbackPreviousPhoto) return undefined

  const id = createHash('sha256').update(`league-record:${entry.id}:${entry.date}`).digest('hex').slice(0, 24)
  await generatePortrait({ ...transfer, id, photo: entry.photo }).catch(() => {
    console.warn('Could not generate league transfer portrait for', entry.id)
  })
  if (await portraitReady(id)) return { url: '/api/transfer-value/portrait?id=' + id, generated: true }
}

async function loadArchivePhotos(entry: LeagueRecord): Promise<ArchivePhotos> {
  const year = Number(entry.date.slice(0, 4))
  const [previous, destination] = await Promise.all([
    loadPreviousPhoto(entry),
    entry.profilePhoto && entry.portraitLookup ? findNexonPortrait({
      name: entry.name,
      date: `${year + 2}-12-31`,
      earliestYear: year,
      from: { name: entry.portraitLookup.toName },
      nexonId: entry.portraitLookup.nexonId,
    }) : null,
  ])
  return { previous, destination }
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  const entry = records.get(id)
  if (!entry) return Response.json({ previous: null, destination: null }, { status: 404 })

  let cached = requests.get(id)
  if (!cached || cached.expires <= Date.now()) {
    cached = { expires: Date.now() + 15 * 60 * 1000, result: loadArchivePhotos(entry) }
    requests.set(id, cached)
  }
  return Response.json(await cached.result)
}
