export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { notFound } from 'next/navigation'
import PaymentButton from '@/components/PaymentButton'
import { formatKRW, calculateShares } from '@/types'
import type { Auction, Artwork } from '@/types'

export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ auctionId?: string }>
}) {
  const { auctionId } = await searchParams
  if (!auctionId) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect(`/auth/login?redirect=/payment?auctionId=${auctionId}`)

  const [{ data: auction }, { data: profile }] = await Promise.all([
    supabase
      .from('auctions')
      .select('*, artwork:artworks(*)')
      .eq('id', auctionId)
      .single(),
    supabase.from('profiles').select('full_name').eq('id', user.id).single(),
  ])

  if (!auction || auction.winner_id !== user.id) notFound()
  if (auction.status !== 'closed') {
    redirect(`/auction/${auctionId}`)
  }

  const { data: existingSettlement } = await supabase
    .from('settlements')
    .select('payment_status')
    .eq('auction_id', auctionId)
    .single()

  if (existingSettlement?.payment_status === 'paid') {
    redirect('/dashboard')
  }

  const artwork = auction.artwork as Artwork
  const typedAuction = auction as Auction & { artwork: Artwork }
  const shares = calculateShares(typedAuction.current_price)

  const orderId = `SAH-${auctionId.slice(0, 8)}-${Date.now()}`
  const customerName = profile?.full_name || user.email || '구매자'

  return (
    <div className="max-w-lg mx-auto px-6 py-12">
      <div className="mb-8">
        <h1 className="section-title">결제</h1>
        <div className="gold-bar" />
        <p className="text-[#9A9A9A] text-sm mt-2">낙찰 작품 결제를 진행합니다.</p>
      </div>

      {/* Order summary */}
      <div className="card p-6 mb-6 space-y-4">
        <h2 className="font-bold text-[#1C1C1E]">주문 요약</h2>
        <div className="flex items-center gap-4 pb-4 border-b border-[#E5E0D8]">
          <div className="w-16 h-16 bg-[#F0EDE8] rounded-sm flex items-center justify-center text-2xl">
            🖼
          </div>
          <div>
            <p className="font-semibold text-[#1C1C1E]">{artwork.title}</p>
            <p className="text-sm text-[#9A9A9A]">{artwork.artist_name}</p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[#6B6B6B]">낙찰가</span>
            <span className="font-bold text-[#1C1C1E] text-base">
              {formatKRW(typedAuction.current_price)}
            </span>
          </div>
        </div>

        {/* Revenue distribution preview */}
        <div className="bg-[#FAF7F2] rounded-sm p-4 mt-2">
          <p className="text-xs font-semibold text-[#9A9A9A] uppercase tracking-wide mb-3">
            결제 후 수익 분배
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#C9A84C]" />
                <span className="text-[#6B6B6B]">작가 (75%)</span>
              </div>
              <span className="font-semibold">{formatKRW(shares.artist)}</span>
            </div>
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#1C1C1E]" />
                <span className="text-[#6B6B6B]">플랫폼 (15%)</span>
              </div>
              <span className="font-semibold">{formatKRW(shares.platform)}</span>
            </div>
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#E8D5A3] border border-[#C9A84C]" />
                <span className="text-[#6B6B6B]">큐레이터 (10%)</span>
              </div>
              <span className="font-semibold">{formatKRW(shares.curator)}</span>
            </div>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden flex mt-3">
            <div className="bg-[#C9A84C]" style={{ width: '75%' }} />
            <div className="bg-[#1C1C1E]" style={{ width: '15%' }} />
            <div className="bg-[#E8D5A3]" style={{ width: '10%' }} />
          </div>
        </div>

        <div className="border-t border-[#E5E0D8] pt-4 flex justify-between font-bold">
          <span className="text-[#1C1C1E]">결제 금액</span>
          <span className="text-[#C9A84C] text-xl">{formatKRW(typedAuction.current_price)}</span>
        </div>
      </div>

      {/* Toss Payments button */}
      <PaymentButton
        amount={typedAuction.current_price}
        orderId={orderId}
        orderName={`선데이아트홀 - ${artwork.title}`}
        customerName={customerName}
        customerEmail={user.email || ''}
        auctionId={auctionId}
      />

      <p className="mt-4 text-xs text-center text-[#9A9A9A]">
        Toss Payments로 안전하게 결제됩니다. 카드, 계좌이체, 가상계좌 지원.
      </p>
    </div>
  )
}
