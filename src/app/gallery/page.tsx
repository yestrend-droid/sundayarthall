export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import ArtworkCard, { ArtworkCardSkeleton } from '@/components/ArtworkCard'
import type { Auction, Artwork } from '@/types'
import { Suspense } from 'react'

async function GalleryGrid({ status }: { status: string }) {
  const supabase = await createClient()
  let query = supabase
    .from('auctions')
    .select('*, artwork:artworks(*)')
    .order('created_at', { ascending: false })

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  const { data: auctions, error } = await query

  if (error) {
    return (
      <div className="text-center py-16 text-red-500">
        데이터를 불러오는 중 오류가 발생했습니다.
      </div>
    )
  }

  if (!auctions || auctions.length === 0) {
    return (
      <div className="text-center py-24 text-[#9A9A9A]">
        <div className="text-5xl mb-4">◇</div>
        <p className="text-lg font-medium">해당 조건의 경매가 없습니다.</p>
        <p className="text-sm mt-2">다른 필터를 선택해 보세요.</p>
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

const FILTERS = [
  { value: 'all', label: '전체' },
  { value: 'active', label: '진행 중' },
  { value: 'upcoming', label: '예정' },
  { value: 'closed', label: '종료' },
]

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const params = await searchParams
  const status = params.status || 'active'

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-10">
        <h1 className="section-title">갤러리</h1>
        <div className="gold-bar" />
        <p className="text-[#6B6B6B] mt-2">
          매주 일요일 자정 마감되는 미술 경매에 참여하세요.
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {FILTERS.map(filter => (
          <a
            key={filter.value}
            href={`/gallery?status=${filter.value}`}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-colors border ${
              status === filter.value
                ? 'bg-[#C9A84C] text-white border-[#C9A84C]'
                : 'border-[#E5E0D8] text-[#6B6B6B] hover:border-[#C9A84C] hover:text-[#C9A84C] bg-white'
            }`}
          >
            {filter.label}
          </a>
        ))}
      </div>

      {/* Grid */}
      <Suspense fallback={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <ArtworkCardSkeleton key={i} />)}
        </div>
      }>
        <GalleryGrid status={status} />
      </Suspense>
    </div>
  )
}
