export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatKRW } from '@/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?redirect=/dashboard')

  const [{ data: profile }, { data: myBids }, { data: wonAuctions }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('bids')
      .select('*, auction:auctions(*, artwork:artworks(title, artist_name, image_url))')
      .eq('bidder_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('auctions')
      .select('*, artwork:artworks(title, artist_name, image_url), settlement:settlements(*)')
      .eq('winner_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  const totalBidAmount = myBids?.reduce((sum, b) => sum + b.amount, 0) ?? 0

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="mb-8">
        <h1 className="section-title">마이페이지</h1>
        <div className="gold-bar" />
      </div>

      {/* Profile card */}
      <div className="card p-6 mb-8 flex items-center gap-6">
        <div className="w-16 h-16 rounded-full bg-[#C9A84C] flex items-center justify-center text-white text-2xl font-bold">
          {(profile?.full_name || user.email || 'U').charAt(0)}
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1E]">
            {profile?.full_name || '이름 없음'}
          </h2>
          <p className="text-[#9A9A9A] text-sm">{user.email}</p>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${
            profile?.role === 'admin'
              ? 'bg-purple-100 text-purple-700'
              : profile?.role === 'artist'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-[#FFF9EC] text-[#C9A84C]'
          }`}>
            {profile?.role === 'admin' ? '관리자' : profile?.role === 'artist' ? '작가' : '입찰자'}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: '총 입찰 횟수', value: `${myBids?.length ?? 0}회` },
          { label: '총 입찰 금액', value: formatKRW(totalBidAmount) },
          { label: '낙찰 작품', value: `${wonAuctions?.length ?? 0}점` },
        ].map(stat => (
          <div key={stat.label} className="card p-5 text-center">
            <p className="text-2xl font-bold text-[#C9A84C]">{stat.value}</p>
            <p className="text-sm text-[#9A9A9A] mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Won auctions */}
        <div>
          <h3 className="font-bold text-[#1C1C1E] text-lg mb-4">낙찰 작품</h3>
          {!wonAuctions || wonAuctions.length === 0 ? (
            <div className="card p-8 text-center text-[#9A9A9A]">
              <p>아직 낙찰된 작품이 없습니다.</p>
              <Link href="/gallery" className="mt-3 inline-block text-[#C9A84C] text-sm hover:underline">
                갤러리 보기 →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {wonAuctions.map((auction: {
                id: string
                current_price: number
                status: string
                artwork: { title: string; artist_name: string }
                settlement: { payment_status: string } | null
              }) => (
                <div key={auction.id} className="card p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#1C1C1E] text-sm">{auction.artwork.title}</p>
                    <p className="text-xs text-[#9A9A9A]">{auction.artwork.artist_name}</p>
                    <p className="text-[#C9A84C] font-bold text-sm mt-1">
                      {formatKRW(auction.current_price)}
                    </p>
                  </div>
                  <div className="text-right">
                    {auction.settlement?.payment_status === 'paid' ? (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">결제 완료</span>
                    ) : auction.status === 'closed' ? (
                      <Link
                        href={`/payment?auctionId=${auction.id}`}
                        className="btn-primary text-xs py-2 px-4"
                      >
                        결제하기
                      </Link>
                    ) : (
                      <span className="text-xs text-[#9A9A9A]">진행 중</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent bids */}
        <div>
          <h3 className="font-bold text-[#1C1C1E] text-lg mb-4">최근 입찰 내역</h3>
          {!myBids || myBids.length === 0 ? (
            <div className="card p-8 text-center text-[#9A9A9A]">
              <p>입찰 내역이 없습니다.</p>
            </div>
          ) : (
            <div className="card divide-y divide-[#E5E0D8]">
              {myBids.map((bid: {
                id: string
                amount: number
                created_at: string
                auction: {
                  id: string
                  artwork: { title: string; artist_name: string }
                }
              }) => (
                <div key={bid.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <Link
                      href={`/auction/${bid.auction.id}`}
                      className="text-sm font-medium text-[#1C1C1E] hover:text-[#C9A84C] transition-colors"
                    >
                      {bid.auction.artwork.title}
                    </Link>
                    <p className="text-xs text-[#9A9A9A]">
                      {new Date(bid.created_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                  <p className="font-bold text-sm text-[#1C1C1E]">{formatKRW(bid.amount)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
