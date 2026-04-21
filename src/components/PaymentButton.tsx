'use client'

import { useState } from 'react'
import { formatKRW } from '@/types'

interface PaymentButtonProps {
  amount: number
  orderId: string
  orderName: string
  customerName: string
  customerEmail: string
  auctionId: string
}

declare global {
  interface Window {
    TossPayments: (clientKey: string) => {
      requestPayment: (method: string, options: Record<string, unknown>) => Promise<void>
    }
  }
}

export default function PaymentButton({
  amount,
  orderId,
  orderName,
  customerName,
  customerEmail,
  auctionId,
}: PaymentButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePayment = async () => {
    setLoading(true)
    setError(null)

    try {
      // Dynamically load Toss Payments SDK
      if (!window.TossPayments) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script')
          script.src = 'https://js.tosspayments.com/v1/payment'
          script.onload = () => resolve()
          script.onerror = () => reject(new Error('Toss Payments SDK 로드 실패'))
          document.head.appendChild(script)
        })
      }

      const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY!
      const tossPayments = window.TossPayments(clientKey)

      const successUrl = `${window.location.origin}/payment/success?auctionId=${auctionId}`
      const failUrl = `${window.location.origin}/payment/fail?auctionId=${auctionId}`

      await tossPayments.requestPayment('카드', {
        amount,
        orderId,
        orderName,
        customerName,
        customerEmail,
        successUrl,
        failUrl,
      })
    } catch (e: unknown) {
      const err = e as { code?: string; message?: string }
      if (err?.code === 'USER_CANCEL') {
        setError('결제가 취소되었습니다.')
      } else {
        setError(err?.message || '결제 중 오류가 발생했습니다. 다시 시도해주세요.')
      }
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <button
        onClick={handlePayment}
        disabled={loading}
        className="btn-primary w-full text-base py-4 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            결제 진행 중...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            {formatKRW(amount)} 결제하기
          </>
        )}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-sm p-3 text-sm text-red-600 text-center">
          {error}
        </div>
      )}
    </div>
  )
}
