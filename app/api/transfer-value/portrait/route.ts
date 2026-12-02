import { imageType, portraitReady, readPortrait } from '../portraits'

function transferId(request: Request) {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  return /^[a-f0-9]{24}$/.test(id) ? id : null
}

const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })

export async function HEAD(request: Request) {
  const id = transferId(request)
  return id && await portraitReady(id) ? new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } }) : missing()
}

export async function GET(request: Request) {
  const id = transferId(request)
  const bytes = id ? await readPortrait(id) : null
  const type = bytes && imageType(bytes)
  if (!bytes || !type) return missing()
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  })
}