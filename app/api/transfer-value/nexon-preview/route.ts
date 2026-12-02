import { createHash } from 'node:crypto'
import { transferPreviewFallbacks } from '../../../transfer-value/live-transfer'
import { findNexonPortrait } from '../nexon-portrait'
import { generatePortrait, portraitReady } from '../portraits'

export const maxDuration = 120

const transfers = {
  rice: { name: 'Declan Rice', date: '2023-07-15', from: { name: 'West Ham United' }, photo: '/players/8215-current.webp' },
  palmer: { name: 'Cole Palmer', date: '2023-09-01', from: { name: 'Manchester City' }, photo: '/players/144892.png' },
  maddison: { name: 'James Maddison', date: '2023-06-28', from: { name: 'Leicester City' }, photo: '/players/3992-current.webp' },
}
type Preview = { portrait: string; original: boolean } | null
const previews = new Map<string, { expires: number; result: Promise<Preview> }>()

async function loadPreview(id: keyof typeof transfers): Promise<Preview> {
  const transfer = transfers[id]
  const original = await findNexonPortrait(transfer)
  if (original) return { portrait: original, original: true }
  const fallback = transferPreviewFallbacks[id]
  if (fallback) return fallback

  const cacheId = createHash('sha256').update(`preview:${id}:${transfer.date}`).digest('hex').slice(0, 24)
  await generatePortrait({ ...transfer, id: cacheId }).catch(() => {
    console.warn('Transfer preview generation failed for', id)
  })
  return await portraitReady(cacheId) ? { portrait: '/api/transfer-value/portrait?id=' + cacheId, original: false } : null
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id || !Object.hasOwn(transfers, id)) return Response.json({ portrait: null }, { status: 404 })

  let preview = previews.get(id)
  if (!preview || preview.expires <= Date.now()) {
    preview = {
      expires: Date.now() + 15 * 60 * 1000,
      result: loadPreview(id as keyof typeof transfers),
    }
    previews.set(id, preview)
  }
  return Response.json(await preview.result ?? { portrait: null })
}
