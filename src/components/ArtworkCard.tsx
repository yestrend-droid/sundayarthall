import Link from 'next/link'
import Image from 'next/image'
import { formatKRW } from '@/types'
import { CountdownBadge } from './CountdownTimer'
import type { Auction, Artwork } from '@/types'

interface ArtworkCardProps {
  auction: Auction & { artwork: Artwork }
}

export default function ArtworkCard({ auction }: ArtworkCardProps) {
  const { artwork } = auction
  const isActive = auction.status === 'active'
  const isClosed = auction.status === 'closed' || auction.status === 'settled'

  return (
    <Link href={`/auction/${auction.id}`} className="group block">
      <div className="card transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden bg-[#F0EDE8]">
          <Image
            src={artwork.image_url}
            alt={artwork.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          {/* Status badge */}
          <div className="absolute top-3 left-3">
            {isActive && <CountdownBadge endTime={auction.end_time} />}
            {isClosed && (
              <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-[#1C1C1E]/80 text-white">
                경매 종료
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-5">
          <p className="text-xs text-[#C9A84C] font-medium tracking-wider uppercase mb-1">
            {artwork.artist_name}
          </p>
          <h3 className="font-bold text-[#1C1C1E] text-base mb-1 line-clamp-1 group-hover:text-[#C9A84C] transition-colors">
            {artwork.title}
          </h3>
          {(artwork.medium || artwork.year) && (
            <p className="text-xs text-[#9A9A9A] mb-3">
              {[artwork.medium, artwork.year].filter(Boolean).join(', ')}
            </p>
          )}

          <div className="flex items-end justify-between pt-3 border-t border-[#E5E0D8]">
            <div>
              <p className="text-xs text-[#9A9A9A] mb-0.5">
                {isActive ? '현재 입찰가' : '시작가'}
              </p>
              <p className="text-lg font-bold text-[#1C1C1E]">
                {formatKRW(auction.current_price)}
              </p>
            </div>
            <span className="text-xs text-[#C9A84C] font-medium group-hover:underline">
              {isActive ? '입찰하기 →' : '상세보기 →'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export function ArtworkCardSkeleton() {
  return (
    <div className="card animate-pulse">
      <div className="aspect-[4/3] bg-[#E5E0D8]" />
      <div className="p-5 space-y-3">
        <div className="h-3 bg-[#E5E0D8] rounded w-1/3" />
        <div className="h-4 bg-[#E5E0D8] rounded w-3/4" />
        <div className="h-3 bg-[#E5E0D8] rounded w-1/2" />
        <div className="pt-3 border-t border-[#E5E0D8] flex justify-between">
          <div className="h-6 bg-[#E5E0D8] rounded w-1/3" />
          <div className="h-4 bg-[#E5E0D8] rounded w-1/4" />
        </div>
      </div>
    </div>
  )
}
