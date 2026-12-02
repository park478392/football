import 'server-only'
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { LiveTransfer } from '../../transfer-value/live-transfer'

const directory = process.env.TRANSFER_PORTRAIT_CACHE_DIR || join(process.cwd(), '.next', 'cache', 'transfer-portraits')
const maxBytes = 8 * 1024 * 1024
const imagePath = (id: string) => join(directory, `jersey-v1-${id}.image`)
const lockPath = (id: string) => join(directory, `jersey-v1-${id}.lock`)

export function imageType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg'
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return null
}

export async function readPortrait(id: string) {
  const bytes = await readFile(imagePath(id)).catch(() => null)
  return bytes && imageType(bytes) ? bytes : null
}

export async function portraitReady(id: string) {
  return (await stat(imagePath(id)).catch(() => null))?.isFile() ?? false
}

export async function generatePortrait(transfer: Pick<LiveTransfer, 'id' | 'photo' | 'date'> & { from: Pick<LiveTransfer['from'], 'name'> }) {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key || await portraitReady(transfer.id)) return
  await mkdir(directory, { recursive: true })
  const lock = lockPath(transfer.id)
  const existing = await stat(lock).catch(() => null)
  // Keep failures on cooldown so consecutive refreshes cannot rack up image requests.
  if (existing && Date.now() - existing.mtimeMs < 15 * 60 * 1000) return
  if (existing) await rm(lock, { force: true })
  const handle = await open(lock, 'wx').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'EEXIST') return null
    throw error
  })
  if (!handle) return
  await handle.close()
  if (await portraitReady(transfer.id)) {
    await rm(lock, { force: true })
    return
  }

  let source: Buffer
  if (/^\/players\/[\w-]+\.(?:png|webp|jpg)$/.test(transfer.photo)) {
    source = await readFile(join(process.cwd(), 'public', transfer.photo.slice(1)))
  } else {
    const original = await fetch(transfer.photo, { redirect: 'error', signal: AbortSignal.timeout(8000) })
    if (!original.ok || Number(original.headers.get('content-length')) > maxBytes) throw new Error('Invalid source portrait')
    source = Buffer.from(await original.arrayBuffer())
  }
  const mimeType = imageType(source)
  if (source.length > maxBytes || !mimeType) throw new Error('Invalid source portrait bytes')

  const model = process.env.GEMINI_TRANSFER_IMAGE_MODEL?.trim() || 'gemini-2.5-flash-image'
  if (!/^[a-z0-9.-]+$/.test(model)) throw new Error('Invalid Gemini model')
  const result = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(75_000),
    body: JSON.stringify({
      contents: [{ parts: [
        { inlineData: { mimeType, data: source.toString('base64') } },
        { text: `Edit only the football shirt in this existing portrait. Replace it with a visual reconstruction of the home jersey worn by ${transfer.from.name} immediately before ${transfer.date}. Keep the same player's face, hair, body, pose, framing, lighting, proportions and background. Do not add any other person, text overlays, borders, or graphics. Return one edited image.` },
      ] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
  })
  if (!result.ok) throw new Error('Gemini returned HTTP ' + result.status)
  const data = await result.json() as { candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string } }> } }> }
  const encoded = data.candidates?.flatMap((candidate) => candidate.content?.parts ?? []).find((part) => part.inlineData?.data)?.inlineData?.data
  if (!encoded || encoded.length > Math.ceil(maxBytes / 3) * 4) throw new Error('Missing or oversized edited image')
  const bytes = Buffer.from(encoded, 'base64')
  if (!imageType(bytes)) throw new Error('Invalid edited image')
  const temp = join(directory, randomUUID() + '.tmp')
  try {
    await writeFile(temp, bytes)
    await rename(temp, imagePath(transfer.id))
    await rm(lock, { force: true })
  } finally {
    await rm(temp, { force: true })
  }
}
