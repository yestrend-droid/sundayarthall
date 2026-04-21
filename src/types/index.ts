export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: 'bidder' | 'artist' | 'admin'
  created_at: string
}

export interface Artwork {
  id: string
  title: string
  artist_id: string
  artist_name: string
  description: string | null
  image_url: string
  medium: string | null
  dimensions: string | null
  year: number | null
  starting_price: number
  created_at: string
}

export interface Auction {
  id: string
  artwork_id: string
  artwork?: Artwork
  status: 'upcoming' | 'active' | 'closed' | 'settled'
  start_time: string
  end_time: string
  current_price: number
  winner_id: string | null
  created_at: string
}

export interface Bid {
  id: string
  auction_id: string
  bidder_id: string
  bidder_name: string
  amount: number
  created_at: string
}

export interface Settlement {
  id: string
  auction_id: string
  artwork_title: string
  artist_name: string
  winner_name: string
  final_amount: number
  artist_share: number      // 75%
  platform_share: number    // 15%
  curator_share: number     // 10%
  payment_status: 'pending' | 'paid' | 'failed'
  toss_order_id: string | null
  created_at: string
  settled_at: string | null
}

export const REVENUE_SPLITS = {
  artist: 0.75,
  platform: 0.15,
  curator: 0.10,
} as const

export function calculateShares(amount: number) {
  return {
    artist: Math.floor(amount * REVENUE_SPLITS.artist),
    platform: Math.floor(amount * REVENUE_SPLITS.platform),
    curator: Math.floor(amount * REVENUE_SPLITS.curator),
  }
}

export function formatKRW(amount: number): string {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function getNextSundayMidnight(): Date {
  const now = new Date()
  const day = now.getDay()
  const daysUntilSunday = day === 0 ? 7 : 7 - day
  const nextSunday = new Date(now)
  nextSunday.setDate(now.getDate() + daysUntilSunday)
  nextSunday.setHours(23, 59, 59, 0)
  return nextSunday
}
