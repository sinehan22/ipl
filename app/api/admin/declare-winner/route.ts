import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase'

// POST /api/admin/declare-winner
// Body: { match_no, winner }
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session?.is_admin) return Response.json({ error: 'Forbidden' }, { status: 403 })

  const { match_no, winner } = await request.json()
  if (!match_no || !winner) {
    return Response.json({ error: 'match_no and winner are required' }, { status: 400 })
  }

  // Validate winner is one of the teams
  const { data: match, error: matchErr } = await supabaseAdmin
    .from('ipl_schedule_2026')
    .select('home_team, away_team')
    .eq('match_no', match_no)
    .single()

  if (matchErr || !match) return Response.json({ error: 'Match not found' }, { status: 404 })
  if (winner !== match.home_team && winner !== match.away_team && winner !== 'Draw') {
    return Response.json({ error: 'Winner must be a team or Draw' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('ipl_schedule_2026')
    .update({ winner })
    .eq('match_no', match_no)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ success: true })
}
