'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatKRW } from '@/types'
import type { Bid, Auction } from '@/types'
import type { User } from '@supabase/supabase-js'
import CountdownTimer from './CountdownTimer'

interface BidSectionProps {
  auctionId: string
  initialAuction: Auction
  initialBids: Bid[]
  user: User | null
  userFullName: string | null
}

const QUICK_BID_INCREMENTS = [10000, 50000, 100000, 500000]

export default function BidSection({
  auctionId,
  initialAuction,
  initialBids,
  user,
  userFullName,
}: BidSectionProps) {
  const [auction, setAuction] = useState<Auction>(initialAuction)
  const [bids, setBids] = useState<Bid[]>(initialBids)
  const [bidAmount, setBidAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const supabase = createClient()

  const minBid = auction.current_price + 1000
  const isActive = auction.status === 'active' && new Date(auction.end_time) > new Date()

  useEffect(() => {
    // Subscribe to realtime bids
    const bidChannel = supabase
      .channel(`auction-bids-${auctionId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'bids',
        filter: `auction_id=eq.${auctionId}`,
      }, (payload) => {
        const newBid = payload.new as Bid
        setBids(prev => [newBid, ...prev])
      })
      .subscribe()

    // Subscribe to realtime auction updates
    const auctionChannel = supabase
      .channel(`auction-updates-${auctionId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'auctions',
        filter: `id=eq.${auctionId}`,
      }, (payload) => {
        setAuction(prev => ({ ...prev, ...payload.new }))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(bidChannel)
      supabase.removeChannel(auctionChannel)
    }
  }, [auctionId])

  const placeBid = useCallback(async (amount: number) => {
    if (!user) {
      setError('입찰하려면 로그인이 필요합니다.')
      return
    }
    if (amount <= auction.current_price) {
      setError(`현재 입찰가(${formatKRW(auction.current_price)})보다 높아야 합니다.`)
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const { data, error: rpcError } = await supabase.rpc('place_bid', {
        p_auction_id: auctionId,
        p_bidder_id: user.id,
        p_bidder_name: userFullName || user.email || '익명',
        p_amount: amount,
      })

      if (rpcError) throw new Error(rpcError.message)

      setSuccess(`${formatKRW(amount)}으로 입찰되었습니다!`)
      setBidAmount('')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '입찰에 실패했습니다.'
      setError(msg.includes('higher than current price')
        ? `현재 최고 입찰가보다 높아야 합니다.`
        : msg.includes('not active')
          ? '경매가 활성 상태가 아닙니다.'
          : '입찰에 실패했습니다. 다시 시도해주세요.'
      )
    } finally {
      setLoading(false)
    }
  }, [user, auction.current_price, auctionId, userFullName])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseInt(bidAmount.replace(/,/g, ''), 10)
    if (isNaN(amount)) {
      setError('올바른 금액을 입력해주세요.')
      return
    }
    placeBid(amount)
  }

  const handleQuickBid = (increment: number) => {
    placeBid(auction.current_price + increment)
  }

  const formatInput = (value: string) => {
    const num = value.replace(/[^0-9]/g, '')
    return num ? parseInt(num, 10).toLocaleString('ko-KR') : ''
  }

  return (
    <div className="space-y-6">
      {/* Current Price */}
      <div className="bg-[#1C1C1E] text-white rounded-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[#9A9A9A] text-sm">
            {isActive ? '현재 최고 입찰가' : auction.status === 'upcoming' ? '시작가' : '최종 낙찰가'}
          </p>
          {isActive && <CountdownTimer endTime={auction.end_time} />}
        </div>
        <p className="text-3xl font-bold text-[#C9A84C]">
          {formatKRW(auction.current_price)}
        </p>
        {bids.length > 0 && (
          <p className="text-[#9A9A9A] text-sm mt-2">
            총 {bids.length}건의 입찰
          </p>
        )}
        {!isActive && auction.status === 'closed' && auction.winner_id && (
          <p className="text-[#C9A84C] text-sm mt-2 font-medium">
            낙찰 완료
          </p>
        )}
      </div>

      {/* Bid Form */}
      {isActive && (
        <div className="card p-6 space-y-4">
          <h3 className="font-bold text-[#1C1C1E]">입찰하기</h3>

          {/* Quick bid buttons */}
          <div>
            <p className="field-label">빠른 입찰 (현재가 +)</p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_BID_INCREMENTS.map(inc => (
                <button
                  key={inc}
                  onClick={() => handleQuickBid(inc)}
                  disabled={loading || !user}
                  className="py-2 px-3 text-sm border border-[#E5E0D8] rounded-sm hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  +{formatKRW(inc)}
                </button>
              ))}
            </div>
          </div>

          {/* Custom amount */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="field-label">직접 입력</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9A9A9A] text-sm">₩</span>
                <input
                  type="text"
                  value={bidAmount}
                  onChange={e => setBidAmount(formatInput(e.target.value))}
                  placeholder={`최소 ${formatKRW(minBid)}`}
                  className="input-field pl-8"
                  disabled={loading || !user}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !user || !bidAmount}
              className="btn-primary w-full text-base"
            >
              {loading ? '처리 중...' : '입찰하기'}
            </button>
          </form>

          {!user && (
            <p className="text-center text-sm text-[#9A9A9A]">
              입찰하려면{' '}
              <a href="/auth/login" className="text-[#C9A84C] hover:underline font-medium">
                로그인
              </a>
              이 필요합니다.
            </p>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-sm p-3 text-sm text-red-600">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-sm p-3 text-sm text-green-600">
              {success}
            </div>
          )}
        </div>
      )}

      {/* Bid History */}
      <div className="card">
        <div className="p-4 border-b border-[#E5E0D8]">
          <h3 className="font-bold text-[#1C1C1E]">입찰 내역</h3>
        </div>
        {bids.length === 0 ? (
          <div className="p-8 text-center text-[#9A9A9A] text-sm">
            아직 입찰이 없습니다. 첫 번째 입찰자가 되세요!
          </div>
        ) : (
          <div className="divide-y divide-[#E5E0D8] max-h-80 overflow-y-auto">
            {bids.map((bid, i) => (
              <div key={bid.id} className={`flex items-center justify-between px-4 py-3 ${i === 0 ? 'bg-[#FFF9EC]' : ''}`}>
                <div className="flex items-center gap-3">
                  {i === 0 && (
                    <span className="text-[#C9A84C] text-xs font-bold">최고</span>
                  )}
                  <div className="w-7 h-7 rounded-full bg-[#E5E0D8] flex items-center justify-center text-xs font-bold text-[#6B6B6B]">
                    {bid.bidder_name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1C1C1E]">{bid.bidder_name}</p>
                    <p className="text-xs text-[#9A9A9A]">
                      {new Date(bid.created_at).toLocaleString('ko-KR', {
                        month: 'short', day: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
                <p className={`font-bold text-sm ${i === 0 ? 'text-[#C9A84C]' : 'text-[#1C1C1E]'}`}>
                  {formatKRW(bid.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
