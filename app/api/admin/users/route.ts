import { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase'
import bcrypt from 'bcryptjs'

function generatePassword(length = 10): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += chars[Math.floor(Math.random() * chars.length)]
  }
  return password
}

// GET /api/admin/users
export async function GET() {
  const session = await getSession()
  if (!session?.is_admin) return Response.json({ error: 'Forbidden' }, { status: 403 })

  const { data, error } = await supabaseAdmin
    .from('app_users')
    .select('id, username, display_name, is_active, is_admin, created_at')
    .order('created_at', { ascending: false })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ users: data })
}

// POST /api/admin/users  → create user
// Body: { username, display_name, password? }  — if no password, auto-generate
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session?.is_admin) return Response.json({ error: 'Forbidden' }, { status: 403 })

  const { username, display_name, password: bodyPassword } = await request.json()
  if (!username || !display_name) {
    return Response.json({ error: 'username and display_name are required' }, { status: 400 })
  }

  const plainPassword = bodyPassword?.trim() || generatePassword()
  const password_hash = await bcrypt.hash(plainPassword, 10)

  const { data, error } = await supabaseAdmin
    .from('app_users')
    .insert({ username, display_name, password_hash, is_admin: false, is_active: true })
    .select('id, username, display_name, is_admin, created_at')
    .single()

  if (error) {
    if (error.code === '23505') {
      return Response.json({ error: 'Username already exists' }, { status: 409 })
    }
    return Response.json({ error: error.message }, { status: 500 })
  }

  // Return plain password once so admin can share it
  return Response.json({ user: data, plain_password: plainPassword }, { status: 201 })
}
