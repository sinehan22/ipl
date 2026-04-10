import { getSession } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase'

// GET /api/admin/stats  → per-user poll stats (correct predictions)
export async function GET() {
  const session = await getSession()
  if (!session?.is_admin) return Response.json({ error: 'Forbidden' }, { status: 403 })

  // Fetch all users
  const { data: users, error: usersErr } = await supabaseAdmin
    .from('app_users')
    .select('id, display_name, username')
    .eq('is_active', true)
    .order('display_name')

  if (usersErr) return Response.json({ error: usersErr.message }, { status: 500 })

  // Fetch all polls joined with match winners
  const { data: polls, error: pollsErr } = await supabaseAdmin
    .from('polls')
    .select('user_id, voted_team, match_no, ipl_schedule_2026(winner)')

  if (pollsErr) return Response.json({ error: pollsErr.message }, { status: 500 })

  // Count total completed matches (with declared winner)
  const { count: totalDeclared } = await supabaseAdmin
    .from('ipl_schedule_2026')
    .select('match_no', { count: 'exact', head: true })
    .not('winner', 'is', null)

  // Build stats per user
  const statsMap: Record<string, { total: number; correct: number; polled: number }> = {}
  for (const user of users ?? []) {
    statsMap[user.id] = { total: totalDeclared ?? 0, correct: 0, polled: 0 }
  }

  for (const poll of polls ?? []) {
    // ipl_schedule_2026 is an array in Supabase JS joined queries
    const matchData = Array.isArray(poll.ipl_schedule_2026) 
      ? poll.ipl_schedule_2026[0] 
      : (poll.ipl_schedule_2026 as unknown as { winner: string | null })
      
    const winner = matchData?.winner ?? null
    if (!statsMap[poll.user_id]) continue
    statsMap[poll.user_id].polled++
    if (winner && poll.voted_team === winner) {
      statsMap[poll.user_id].correct++
    }
  }

  const stats = (users ?? []).map(u => ({
    ...u,
    correct: statsMap[u.id]?.correct ?? 0,
    polled: statsMap[u.id]?.polled ?? 0,
    total_declared: statsMap[u.id]?.total ?? 0,
  }))

  return Response.json({ stats, total_declared: totalDeclared ?? 0 })
}
