export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatKRW, calculateShares } from '@/types'
import type { Settlement } from '@/types'

function RevenueDonut({ artistPct = 75, platformPct = 15, curatorPct = 10 }) {
  const size = 160
  const r = 60
  const cx = size / 2
  const cy = size / 2
  const circ = 2 * Math.PI * r

  const segments = [
    { pct: artistPct, color: '#C9A84C', label: '작가' },
    { pct: platformPct, color: '#1C1C1E', label: '플랫폼' },
    { pct: curatorPct, color: '#E8D5A3', label: '큐레이터' },
  ]

  let offset = 0
  const arcs = segments.map(seg => {
    const dash = (seg.pct / 100) * circ
    const gap = circ - dash
    const rotate = (offset / 100) * 360 - 90
    offset += seg.pct
    return { ...seg, dash, gap, rotate }
  })

  return (
    <div className="flex items-center gap-8">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {arcs.map(arc => (
          <circle
            key={arc.label}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={arc.color}
            strokeWidth="24"
            strokeDasharray={`${arc.dash} ${arc.gap}`}
            strokeDashoffset={0}
            transform={`rotate(${arc.rotate} ${cx} ${cy})`}
          />
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" className="text-xs fill-[#9A9A9A]" fontSize="10">
          수익 배분
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" className="fill-[#1C1C1E] font-bold" fontSize="13" fontWeight="bold">
          75 / 15 / 10
        </text>
      </svg>
      <div className="space-y-3">
        {arcs.map(arc => (
          <div key={arc.label} className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: arc.color }} />
            <span className="text-sm text-[#6B6B6B]">{arc.label}</span>
            <span className="font-bold text-[#1C1C1E] ml-auto">{arc.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function SettlementRow({ s }: { s: Settlement }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: '정산 대기', className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
    paid: { label: '정산 완료', className: 'bg-green-50 text-green-700 border-green-200' },
    failed: { label: '정산 실패', className: 'bg-red-50 text-red-700 border-red-200' },
  }
  const st = statusConfig[s.payment_status]

  return (
    <div className="card p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-bold text-[#1C1C1E] text-base">{s.artwork_title}</p>
          <p className="text-sm text-[#9A9A9A]">작가: {s.artist_name} · 낙찰자: {s.winner_name}</p>
        </div>
        <span className={`shrink-0 text-xs px-2.5 py-1 rounded border font-medium ${st.className}`}>
          {st.label}
        </span>
      </div>

      {/* Amount breakdown */}
      <div className="bg-[#FAF7F2] rounded-sm p-4">
        <div className="flex justify-between items-center mb-3 pb-3 border-b border-[#E5E0D8]">
          <span className="text-sm text-[#6B6B6B]">낙찰 금액</span>
          <span className="font-bold text-[#1C1C1E] text-lg">{formatKRW(s.final_amount)}</span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#C9A84C]" />
              <span className="text-[#6B6B6B]">작가 (75%)</span>
            </div>
            <span className="font-semibold text-[#1C1C1E]">{formatKRW(s.artist_share)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#1C1C1E]" />
              <span className="text-[#6B6B6B]">플랫폼 (15%)</span>
            </div>
            <span className="font-semibold text-[#1C1C1E]">{formatKRW(s.platform_share)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#E8D5A3] border border-[#C9A84C]" />
              <span className="text-[#6B6B6B]">큐레이터 (10%)</span>
            </div>
            <span className="font-semibold text-[#1C1C1E]">{formatKRW(s.curator_share)}</span>
          </div>
        </div>
      </div>

      {/* Bar visualization */}
      <div className="h-2 rounded-full overflow-hidden flex">
        <div className="bg-[#C9A84C]" style={{ width: '75%' }} />
        <div className="bg-[#1C1C1E]" style={{ width: '15%' }} />
        <div className="bg-[#E8D5A3]" style={{ width: '10%' }} />
      </div>

      {s.settled_at && (
        <p className="text-xs text-[#9A9A9A]">
          정산일: {new Date(s.settled_at).toLocaleDateString('ko-KR', {
            year: 'numeric', month: 'long', day: 'numeric'
          })}
        </p>
      )}
    </div>
  )
}

export default async function SettlementPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?redirect=/settlement')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin'

  const { data: settlements } = await supabase
    .from('settlements')
    .select('*')
    .order('created_at', { ascending: false })

  const typedSettlements = (settlements || []) as Settlement[]

  const totalPaid = typedSettlements
    .filter(s => s.payment_status === 'paid')
    .reduce((sum, s) => sum + s.final_amount, 0)

  const totalArtistPaid = typedSettlements
    .filter(s => s.payment_status === 'paid')
    .reduce((sum, s) => sum + s.artist_share, 0)

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-10">
        <h1 className="section-title">정산 현황</h1>
        <div className="gold-bar" />
        <p className="text-[#6B6B6B] mt-2">
          낙찰 금액은 75/15/10 구조로 작가, 플랫폼, 큐레이터에게 분배됩니다.
        </p>
      </div>

      {/* Revenue structure explainer */}
      <div className="card p-8 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="font-bold text-[#1C1C1E] text-xl mb-2">수익 분배 구조</h2>
            <p className="text-[#6B6B6B] text-sm leading-relaxed mb-4">
              선데이아트홀은 작가 중심의 투명한 수익 배분을 지향합니다.
              낙찰 금액의 <strong className="text-[#C9A84C]">75%</strong>는 작가에게,
              <strong className="text-[#1C1C1E]"> 15%</strong>는 플랫폼 운영에,
              <strong className="text-[#9A9A9A]"> 10%</strong>는 작품 큐레이터에게 지급됩니다.
            </p>
            <div className="text-sm text-[#9A9A9A] space-y-1">
              <p>• 정산은 Toss Payments 결제 완료 후 영업일 기준 3~5일</p>
              <p>• 작가 정산은 등록된 계좌로 자동 이체</p>
              <p>• 모든 정산 내역은 실시간으로 확인 가능</p>
            </div>
          </div>
          <RevenueDonut />
        </div>
      </div>

      {/* Summary stats (admin only) */}
      {isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: '총 정산 완료액', value: formatKRW(totalPaid) },
            { label: '작가 지급 총액', value: formatKRW(totalArtistPaid) },
            { label: '정산 건수', value: `${typedSettlements.length}건` },
          ].map(stat => (
            <div key={stat.label} className="card p-5 text-center">
              <p className="text-2xl font-bold text-[#C9A84C]">{stat.value}</p>
              <p className="text-sm text-[#9A9A9A] mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Settlement list */}
      <h2 className="font-bold text-[#1C1C1E] text-lg mb-4">
        {isAdmin ? '전체 정산 내역' : '내 정산 내역'}
      </h2>

      {typedSettlements.length === 0 ? (
        <div className="card p-16 text-center text-[#9A9A9A]">
          <div className="text-4xl mb-4">◇</div>
          <p className="font-medium">정산 내역이 없습니다.</p>
          <p className="text-sm mt-2">경매가 종료되고 결제가 완료되면 정산 내역이 표시됩니다.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {typedSettlements.map(settlement => (
            <SettlementRow key={settlement.id} s={settlement} />
          ))}
        </div>
      )}

      {/* Example calculator */}
      <div className="mt-12 card p-6 bg-[#FFF9EC] border-[#E8D5A3]">
        <h3 className="font-bold text-[#1C1C1E] mb-4">정산 금액 계산기 예시</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[300000, 1500000].map(amount => {
            const shares = calculateShares(amount)
            return (
              <div key={amount} className="bg-white rounded-sm p-4 border border-[#E8D5A3]">
                <p className="text-sm text-[#9A9A9A] mb-1">낙찰가</p>
                <p className="text-xl font-bold text-[#1C1C1E] mb-3">{formatKRW(amount)}</p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#C9A84C] font-medium">작가 (75%)</span>
                    <span className="font-semibold">{formatKRW(shares.artist)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">플랫폼 (15%)</span>
                    <span className="font-semibold">{formatKRW(shares.platform)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6B6B]">큐레이터 (10%)</span>
                    <span className="font-semibold">{formatKRW(shares.curator)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
