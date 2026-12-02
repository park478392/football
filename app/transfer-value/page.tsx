import type { Metadata } from 'next'
import SiteHeader from '../SiteHeader'
import TransferComparison from './TransferComparison'

export const metadata: Metadata = {
  other: { google: 'notranslate' },
  title: '이적료 너머 | Football Data',
  description: '비슷한 이적료로 팀을 옮긴 선수들의 첫 프리미어리그 시즌을 비교합니다.',
}

export default function TransferValuePage() {
  return (
    <div className="site">
      <SiteHeader active="/transfer-value" />
      <TransferComparison />
    </div>
  )
}