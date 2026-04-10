import { getSession } from '@/lib/auth'
import { NextRequest } from 'next/server'

export async function GET(_request: NextRequest) {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json({
    id: session.id,
    username: session.username,
    display_name: session.display_name,
    is_admin: session.is_admin,
  })
}
