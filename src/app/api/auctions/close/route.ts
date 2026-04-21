import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Cron endpoint: called every minute (e.g. via Vercel Cron)
// Closes auctions that have passed their end_time
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: expiredAuctions, error } = await supabase
    .from('auctions')
    .select('id, winner_id')
    .eq('status', 'active')
    .lt('end_time', new Date().toISOString())

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!expiredAuctions || expiredAuctions.length === 0) {
    return NextResponse.json({ message: 'No auctions to close', count: 0 })
  }

  const ids = expiredAuctions.map(a => a.id)
  await supabase
    .from('auctions')
    .update({ status: 'closed' })
    .in('id', ids)

  return NextResponse.json({
    message: `Closed ${ids.length} auction(s)`,
    count: ids.length,
    ids,
  })
}
