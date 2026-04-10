import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase'

// GET /api/poll?match_no=X  → returns all votes for a match
export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const matchNo = request.nextUrl.searchParams.get('match_no')
  if (!matchNo) return Response.json({ error: 'match_no required' }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('polls')
    .select('*, app_users(display_name, username)')
    .eq('match_no', matchNo)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ votes: data })
}

// POST /api/poll  → cast a vote
// Body: { match_no, voted_team }
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.is_admin) return Response.json({ error: 'Admins cannot vote' }, { status: 403 })

  const { match_no, voted_team } = await request.json()
  if (!match_no || !voted_team) {
    return Response.json({ error: 'match_no and voted_team are required' }, { status: 400 })
  }

  // ─── Server-side time validation ──────────────────────────────────────────
  const { data: match, error: matchErr } = await supabaseAdmin
    .from('ipl_schedule_2026')
    .select('match_date, start_time, home_team, away_team')
    .eq('match_no', match_no)
    .single()

  if (matchErr || !match) {
    return Response.json({ error: 'Match not found' }, { status: 404 })
  }

  // Combine date + time → UTC moment
  const matchDateTime = new Date(`${match.match_date}T${match.start_time}+05:30`) // IST
  const now = new Date()

  // Poll must be: same day as match AND before start_time
  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const matchDateIST = match.match_date // Already YYYY-MM-DD from DB

  if (matchDateIST !== todayIST) {
    return Response.json({ error: 'Polling is only allowed on match day' }, { status: 403 })
  }

  if (now >= matchDateTime) {
    return Response.json({ error: 'Poll is closed — match has already started' }, { status: 403 })
  }

  // Validate team name
  if (voted_team !== match.home_team && voted_team !== match.away_team) {
    return Response.json({ error: 'Invalid selection' }, { status: 400 })
  }

  // Upsert vote (one per user per match)
  const { error: voteErr } = await supabaseAdmin
    .from('polls')
    .upsert(
      {
        match_no,
        user_id: session.id,
        voted_team,
        voted_at: new Date().toISOString(),
      },
      { onConflict: 'match_no,user_id' }
    )

  if (voteErr) return Response.json({ error: voteErr.message }, { status: 500 })
  return Response.json({ success: true })
}
