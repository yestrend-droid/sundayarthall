import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const { paymentKey, orderId, amount, auctionId } = await request.json()

    if (!paymentKey || !orderId || !amount || !auctionId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Confirm payment with Toss Payments API
    const secretKey = process.env.TOSS_SECRET_KEY!
    const credentials = Buffer.from(`${secretKey}:`).toString('base64')

    const tossRes = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ paymentKey, orderId, amount }),
    })

    if (!tossRes.ok) {
      const err = await tossRes.json()
      return NextResponse.json(
        { error: err.message || '결제 확인 실패' },
        { status: tossRes.status }
      )
    }

    const paymentData = await tossRes.json()

    // Update settlement in Supabase
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    await supabase
      .from('settlements')
      .update({
        payment_status: 'paid',
        toss_payment_key: paymentKey,
        settled_at: new Date().toISOString(),
      })
      .eq('toss_order_id', orderId)

    await supabase
      .from('auctions')
      .update({ status: 'settled' })
      .eq('id', auctionId)

    return NextResponse.json({ success: true, payment: paymentData })
  } catch (e) {
    console.error('Payment confirm error:', e)
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 })
  }
}
