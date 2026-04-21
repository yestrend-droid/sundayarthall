export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatKRW, calculateShares } from '@/types'
import type { Auction, Artwork } from '@/types'

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    paymentKey?: string
    orderId?: string
    amount?: string
    auctionId?: string
  }>
}) {
  const params = await searchParams
  const { paymentKey, orderId, amount, auctionId } = params

  if (!paymentKey || !orderId || !amount || !auctionId) {
    redirect('/dashboard')
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Verify payment with Toss API
  const amountNum = parseInt(amount, 10)
  let verified = false
  let paymentData: Record<string, unknown> | null = null

  try {
    const secretKey = process.env.TOSS_SECRET_KEY!
    const credentials = Buffer.from(`${secretKey}:`).toString('base64')

    const res = await fetch(
      `https://api.tosspayments.com/v1/payments/confirm`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentKey, orderId, amount: amountNum }),
      }
    )

    if (res.ok) {
      paymentData = await res.json()
      verified = true
    }
  } catch {
    // Payment verification failed
  }

  // Fetch auction info
  const { data: auction } = await supabase
    .from('auctions')
    .select('*, artwork:artworks(*)')
    .eq('id', auctionId)
    .single()

  if (!auction) redirect('/dashboard')

  if (verified) {
    const artwork = auction.artwork as Artwork
    const shares = calculateShares(amountNum)

    // Create or update settlement
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    const { data: artistProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', artwork.artist_id)
      .single()

    await supabase.from('settlements').upsert({
      auction_id: auctionId,
      artwork_title: artwork.title,
      artist_name: artwork.artist_name,
      artist_id: artwork.artist_id,
      winner_id: user.id,
      winner_name: profile?.full_name || user.email || '구매자',
      final_amount: amountNum,
      artist_share: shares.artist,
      platform_share: shares.platform,
      curator_share: shares.curator,
      payment_status: 'paid',
      toss_order_id: orderId,
      toss_payment_key: paymentKey,
      settled_at: new Date().toISOString(),
    }, { onConflict: 'auction_id' })

    await supabase
      .from('auctions')
      .update({ status: 'settled' })
      .eq('id', auctionId)

    const typedAuction = auction as Auction & { artwork: Artwork }
    const winnershares = calculateShares(typedAuction.current_price)

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-[#1C1C1E] mb-2">결제 완료!</h1>
          <p className="text-[#6B6B6B] mb-8">
            <strong className="text-[#1C1C1E]">{artwork.title}</strong>의 낙찰 결제가 완료되었습니다.
          </p>

          <div className="card p-6 text-left mb-6">
            <h2 className="font-bold text-[#1C1C1E] mb-4">수익 분배 완료</h2>
            <div className="space-y-3 text-sm">
              {[
                { label: `작가 (${artwork.artist_name})`, pct: '75%', amount: winnershares.artist, color: 'bg-[#C9A84C]' },
                { label: '플랫폼 운영', pct: '15%', amount: winnershares.platform, color: 'bg-[#1C1C1E]' },
                { label: '큐레이터', pct: '10%', amount: winnershares.curator, color: 'bg-[#E8D5A3]' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-[#6B6B6B]">{item.label} ({item.pct})</span>
                  </div>
                  <span className="font-semibold">{formatKRW(item.amount)}</span>
                </div>
              ))}
            </div>
            <div className="h-2 rounded-full overflow-hidden flex mt-4">
              <div className="bg-[#C9A84C]" style={{ width: '75%' }} />
              <div className="bg-[#1C1C1E]" style={{ width: '15%' }} />
              <div className="bg-[#E8D5A3]" style={{ width: '10%' }} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Link href="/settlement" className="btn-primary">
              정산 내역 확인
            </Link>
            <Link href="/gallery" className="btn-outline">
              갤러리로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="text-5xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold text-[#1C1C1E] mb-2">결제 확인 실패</h1>
        <p className="text-[#6B6B6B] mb-6">
          결제는 완료되었으나 서버 확인 중 오류가 발생했습니다.
          <br />고객센터로 문의해주세요.
        </p>
        <Link href="/dashboard" className="btn-primary">
          마이페이지로 이동
        </Link>
      </div>
    </div>
  )
}
