export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ArtworkCard, { ArtworkCardSkeleton } from '@/components/ArtworkCard'
import type { Auction, Artwork } from '@/types'
import { Suspense } from 'react'

async function FeaturedAuctions() {
  const supabase = await createClient()
  const { data: auctions } = await supabase
    .from('auctions')
    .select('*, artwork:artworks(*)')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(6)

  if (!auctions || auctions.length === 0) {
    return (
      <div className="text-center py-16 text-[#9A9A9A]">
        <p className="text-lg">현재 진행 중인 경매가 없습니다.</p>
        <p className="text-sm mt-2">매주 일요일 새로운 작품이 등록됩니다.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {auctions.map((auction) => (
        <ArtworkCard
          key={auction.id}
          auction={auction as Auction & { artwork: Artwork }}
        />
      ))}
    </div>
  )
}

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative bg-[#1C1C1E] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, #C9A84C 0%, transparent 50%), radial-gradient(circle at 80% 20%, #C9A84C 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-6 py-28 md:py-40">
          <div className="max-w-2xl">
            <p className="text-[#C9A84C] text-sm font-semibold tracking-widest uppercase mb-4">
              Sunday Art Hall
            </p>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              매주 일요일 자정,<br />
              <span className="text-[#C9A84C]">새로운 작품</span>과의 만남
            </h1>
            <p className="text-[#9A9A9A] text-lg mb-10 leading-relaxed">
              엄선된 현대 미술 작품을 온라인으로 경매에 참여하세요.
              <br />작가에게 직접 돌아가는 <strong className="text-white">75%</strong> 수익 구조.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/gallery" className="btn-primary text-base px-8 py-4">
                경매 참여하기
              </Link>
              <Link href="/auth/register" className="btn-outline text-base px-8 py-4 border-white/30 text-white hover:bg-white hover:text-[#1C1C1E]">
                회원가입
              </Link>
            </div>
          </div>
        </div>

        {/* Decorative */}
        <div className="absolute right-0 top-0 h-full w-1/3 hidden lg:block opacity-10">
          <div className="h-full border-l border-[#C9A84C]/40 ml-12" />
          <div className="absolute top-1/4 -left-4 w-8 h-8 border-2 border-[#C9A84C] rotate-45" />
          <div className="absolute bottom-1/3 -left-2 w-4 h-4 bg-[#C9A84C]" />
        </div>
      </section>

      {/* Stats bar */}
      <section className="bg-white border-b border-[#E5E0D8]">
        <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-3 divide-x divide-[#E5E0D8]">
          {[
            { label: '작가 수익', value: '75%' },
            { label: '경매 마감', value: '매주 일요일' },
            { label: '결제', value: 'Toss Payments' },
          ].map(item => (
            <div key={item.label} className="text-center px-4">
              <p className="text-xl md:text-2xl font-bold text-[#C9A84C]">{item.value}</p>
              <p className="text-xs md:text-sm text-[#9A9A9A] mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Active Auctions */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="section-title">진행 중인 경매</h2>
            <div className="gold-bar" />
          </div>
          <Link href="/gallery" className="text-sm text-[#C9A84C] hover:underline font-medium">
            전체보기 →
          </Link>
        </div>
        <Suspense fallback={
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <ArtworkCardSkeleton key={i} />)}
          </div>
        }>
          <FeaturedAuctions />
        </Suspense>
      </section>

      {/* How it works */}
      <section className="bg-white border-y border-[#E5E0D8] py-16">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="section-title text-center mb-2">이용 방법</h2>
          <div className="gold-bar mx-auto" />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '01', title: '회원가입', desc: '이메일로 간편하게 가입하세요.' },
              { step: '02', title: '작품 탐색', desc: '갤러리에서 마음에 드는 작품을 찾으세요.' },
              { step: '03', title: '입찰 참여', desc: '원하는 가격으로 입찰하세요. 실시간 업데이트.' },
              { step: '04', title: '낙찰 & 결제', desc: '일요일 자정 마감 후 Toss Payments로 결제.' },
            ].map(item => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full border-2 border-[#C9A84C] flex items-center justify-center mx-auto mb-4">
                  <span className="text-[#C9A84C] font-bold text-sm">{item.step}</span>
                </div>
                <h3 className="font-bold text-[#1C1C1E] mb-2">{item.title}</h3>
                <p className="text-sm text-[#9A9A9A] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Revenue split */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="section-title mb-2">투명한 수익 분배</h2>
            <div className="gold-bar" />
            <p className="text-[#6B6B6B] mt-4 leading-relaxed">
              선데이아트홀은 작가 중심의 플랫폼입니다.
              낙찰 금액의 75%가 작가에게 직접 정산됩니다.
              모든 정산 내역은 투명하게 공개됩니다.
            </p>
            <Link href="/settlement" className="mt-6 inline-block btn-outline">
              정산 현황 보기
            </Link>
          </div>
          <div className="space-y-4">
            {[
              { label: '작가', pct: 75, color: 'bg-[#C9A84C]' },
              { label: '플랫폼 운영', pct: 15, color: 'bg-[#1C1C1E]' },
              { label: '큐레이터', pct: 10, color: 'bg-[#E8D5A3]' },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-[#1C1C1E]">{item.label}</span>
                  <span className="font-bold text-[#1C1C1E]">{item.pct}%</span>
                </div>
                <div className="h-3 bg-[#F0EDE8] rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color} rounded-full transition-all duration-700`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
