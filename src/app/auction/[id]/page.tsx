export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import BidSection from '@/components/BidSection'
import { formatKRW } from '@/types'
import type { Auction, Artwork, Bid } from '@/types'

export default async function AuctionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: auction }, { data: { user } }] = await Promise.all([
    supabase
      .from('auctions')
      .select('*, artwork:artworks(*)')
      .eq('id', id)
      .single(),
    supabase.auth.getUser(),
  ])

  if (!auction) notFound()

  const { data: bids } = await supabase
    .from('bids')
    .select('*')
    .eq('auction_id', id)
    .order('created_at', { ascending: false })
    .limit(50)

  let userFullName: string | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()
    userFullName = profile?.full_name ?? null
  }

  const artwork = auction.artwork as Artwork
  const typedAuction = auction as Auction & { artwork: Artwork }
  const typedBids = (bids || []) as Bid[]

  const statusLabel: Record<string, string> = {
    active: '경매 진행 중',
    upcoming: '경매 예정',
    closed: '경매 종료',
    settled: '정산 완료',
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-[#9A9A9A] mb-8">
        <Link href="/" className="hover:text-[#C9A84C]">홈</Link>
        <span>/</span>
        <Link href="/gallery" className="hover:text-[#C9A84C]">갤러리</Link>
        <span>/</span>
        <span className="text-[#1C1C1E]">{artwork.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Left: Artwork */}
        <div>
          <div className="relative aspect-[4/3] bg-[#F0EDE8] rounded-sm overflow-hidden mb-4">
            <Image
              src={artwork.image_url}
              alt={artwork.title}
              fill
              className="object-contain"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <div className="absolute top-4 left-4">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                auction.status === 'active'
                  ? 'bg-[#C9A84C] text-white'
                  : auction.status === 'upcoming'
                    ? 'bg-blue-500 text-white'
                    : 'bg-[#1C1C1E] text-white'
              }`}>
                {auction.status === 'active' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                )}
                {statusLabel[auction.status]}
              </span>
            </div>
          </div>

          {/* Artwork details */}
          <div className="card p-6 space-y-4">
            <div>
              <p className="text-xs text-[#C9A84C] font-semibold tracking-wider uppercase mb-1">
                {artwork.artist_name}
              </p>
              <h1 className="text-2xl font-bold text-[#1C1C1E]">{artwork.title}</h1>
            </div>

            {(artwork.medium || artwork.year || artwork.dimensions) && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                {artwork.year && (
                  <div>
                    <p className="text-[#9A9A9A]">제작 연도</p>
                    <p className="font-medium text-[#1C1C1E]">{artwork.year}년</p>
                  </div>
                )}
                {artwork.medium && (
                  <div>
                    <p className="text-[#9A9A9A]">재료</p>
                    <p className="font-medium text-[#1C1C1E]">{artwork.medium}</p>
                  </div>
                )}
                {artwork.dimensions && (
                  <div>
                    <p className="text-[#9A9A9A]">크기</p>
                    <p className="font-medium text-[#1C1C1E]">{artwork.dimensions}</p>
                  </div>
                )}
                <div>
                  <p className="text-[#9A9A9A]">시작가</p>
                  <p className="font-medium text-[#1C1C1E]">{formatKRW(artwork.starting_price)}</p>
                </div>
              </div>
            )}

            {artwork.description && (
              <div className="pt-4 border-t border-[#E5E0D8]">
                <p className="text-sm text-[#6B6B6B] leading-relaxed whitespace-pre-line">
                  {artwork.description}
                </p>
              </div>
            )}

            {/* Revenue breakdown */}
            <div className="pt-4 border-t border-[#E5E0D8]">
              <p className="text-xs font-semibold text-[#9A9A9A] uppercase tracking-wider mb-3">
                낙찰 시 수익 분배 (기준: 현재 입찰가)
              </p>
              <div className="space-y-2">
                {[
                  { label: '작가', pct: 75, amount: Math.floor(auction.current_price * 0.75) },
                  { label: '플랫폼', pct: 15, amount: Math.floor(auction.current_price * 0.15) },
                  { label: '큐레이터', pct: 10, amount: Math.floor(auction.current_price * 0.10) },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        item.label === '작가' ? 'bg-[#C9A84C]' :
                        item.label === '플랫폼' ? 'bg-[#1C1C1E]' : 'bg-[#E8D5A3]'
                      }`} />
                      <span className="text-[#6B6B6B]">{item.label} ({item.pct}%)</span>
                    </div>
                    <span className="font-semibold text-[#1C1C1E]">{formatKRW(item.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Bidding */}
        <div>
          <BidSection
            auctionId={id}
            initialAuction={typedAuction}
            initialBids={typedBids}
            user={user}
            userFullName={userFullName}
          />

          {/* Auction info */}
          <div className="mt-6 card p-4 text-sm text-[#6B6B6B] space-y-2">
            <div className="flex justify-between">
              <span>경매 시작</span>
              <span className="font-medium text-[#1C1C1E]">
                {new Date(auction.start_time).toLocaleDateString('ko-KR', {
                  year: 'numeric', month: 'long', day: 'numeric'
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span>경매 마감</span>
              <span className="font-medium text-[#1C1C1E]">
                {new Date(auction.end_time).toLocaleDateString('ko-KR', {
                  year: 'numeric', month: 'long', day: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span>결제 수단</span>
              <span className="font-medium text-[#1C1C1E]">Toss Payments</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
