import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { signToken } from '@/lib/auth'
import bcrypt from 'bcryptjs'

// Admin credentials (hardcoded as per requirement)
const ADMIN_EMAIL = 'admin@iplt20.com'
const ADMIN_PASSWORD = '#AdminIPLT20'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return Response.json({ error: 'Username and password are required' }, { status: 400 })
    }

    // Check admin
    if (username === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const token = await signToken({
        id: 'admin',
        username: ADMIN_EMAIL,
        display_name: 'Admin',
        is_admin: true,
      })
      const response = Response.json({ success: true, is_admin: true })
      const headers = new Headers(response.headers)
      headers.set(
        'Set-Cookie',
        `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`
      )
      return new Response(response.body, { status: 200, headers })
    }

    // Check app users
    const { data: user, error } = await supabaseAdmin
      .from('app_users')
      .select('*')
      .eq('username', username)
      .eq('is_active', true)
      .single()

    if (error || !user) {
      return Response.json({ error: 'Invalid username or password' }, { status: 401 })
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash)
    if (!passwordMatch) {
      return Response.json({ error: 'Invalid username or password' }, { status: 401 })
    }

    const token = await signToken({
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      is_admin: user.is_admin || false,
    })

    const response = Response.json({ success: true, is_admin: user.is_admin || false })
    const headers = new Headers(response.headers)
    headers.set(
      'Set-Cookie',
      `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`
    )
    return new Response(response.body, { status: 200, headers })
  } catch (err) {
    console.error('Login error:', err)
    return Response.json({ error: 'Server error' }, { status: 500 })
  }
}
