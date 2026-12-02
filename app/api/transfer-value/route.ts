import { after } from 'next/server'
import { getLiveTransfer } from './providers'
import { findNexonPortrait } from './nexon-portrait'
import { generatePortrait, portraitReady } from './portraits'
import type { LiveTransfer } from '../../transfer-value/live-transfer'

export const maxDuration = 300

type Transfer = Omit<LiveTransfer, 'portrait'>
const globalState = globalThis as typeof globalThis & {
  transferValueFeed?: { transfer: Transfer | null; nextScan: number; refreshing: boolean }
}
const state = globalState.transferValueFeed ??= { transfer: null, nextScan: 0, refreshing: false }
const headers = { 'Cache-Control': 'no-store' }

export async function GET() {
  const configured = Boolean(process.env.API_FOOTBALL_KEY?.trim() && process.env.FOOTBALL_DATA_KEY?.trim())
  if (!configured) return Response.json({ transfer: null, refreshing: false }, { headers })

  if (!state.refreshing && Date.now() >= state.nextScan) {
    state.refreshing = true
    after(async () => {
      try {
        const transfer = await getLiveTransfer()
        state.transfer = transfer ? { ...transfer, nexonPortrait: await findNexonPortrait(transfer) } : null
        state.nextScan = Date.now() + 12 * 60 * 60 * 1000
      } catch {
        state.nextScan = Date.now() + 15 * 60 * 1000
        console.warn('Could not update the API-Football transfer feed')
      } finally {
        state.refreshing = false
      }
    })
  }

  const transfer = state.transfer
  if (!transfer) return Response.json({ transfer: null, refreshing: state.refreshing }, { headers })
  if (transfer.nexonPortrait) {
    return Response.json({ transfer: { ...transfer, portrait: 'ready' }, refreshing: state.refreshing }, { headers })
  }
  const ready = await portraitReady(transfer.id)
  const enabled = transfer.nexonPortrait === null && Boolean(process.env.GEMINI_API_KEY?.trim())
  const portrait: LiveTransfer['portrait'] = ready ? 'ready' : enabled ? 'pending' : 'unavailable'
  if (portrait === 'pending') after(() => generatePortrait(transfer).catch(() => {
    console.warn('Transfer portrait generation failed for transfer', transfer.id)
  }))
  return Response.json({ transfer: { ...transfer, portrait }, refreshing: state.refreshing }, { headers })
}
