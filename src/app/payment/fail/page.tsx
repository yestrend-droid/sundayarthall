import Link from 'next/link'

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; message?: string; auctionId?: string }>
}) {
  const { code, message, auctionId } = await searchParams

  const errorMessages: Record<string, string> = {
    USER_CANCEL: '결제를 취소하셨습니다.',
    INVALID_CARD_NUMBER: '카드 번호가 올바르지 않습니다.',
    INSUFFICIENT_BALANCE: '잔액이 부족합니다.',
    CARD_PROCESSING_ERROR: '카드 처리 중 오류가 발생했습니다.',
  }

  const displayMessage = (code && errorMessages[code]) || message || '결제에 실패했습니다.'

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="text-5xl mb-4">❌</div>
        <h1 className="text-2xl font-bold text-[#1C1C1E] mb-2">결제 실패</h1>
        <p className="text-[#6B6B6B] mb-2">{displayMessage}</p>
        {code && (
          <p className="text-xs text-[#9A9A9A] mb-8">오류 코드: {code}</p>
        )}

        <div className="flex flex-col gap-3 max-w-xs mx-auto">
          {auctionId && (
            <Link
              href={`/payment?auctionId=${auctionId}`}
              className="btn-primary"
            >
              다시 시도하기
            </Link>
          )}
          <Link href="/dashboard" className="btn-outline">
            마이페이지로 이동
          </Link>
          <Link href="/gallery" className="btn-ghost text-center">
            갤러리로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  )
}
