import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getSession, signToken, SessionUser } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.is_admin) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { username, display_name, currentPassword, newPassword, confirmPassword } = await request.json()

    // 1. Fetch current user data
    const { data: user, error: fetchError } = await supabaseAdmin
      .from('app_users')
      .select('*')
      .eq('id', session.id)
      .single()

    if (fetchError || !user) {
      return Response.json({ error: 'User not found' }, { status: 404 })
    }

    const updates: any = {}

    // 2. Handle Display Name Update
    if (display_name && display_name.trim() !== user.display_name) {
      updates.display_name = display_name.trim()
    }

    // 3. Handle Username Update
    if (username && username !== user.username) {
      // Check if new username is taken
      const { data: existingUser } = await supabaseAdmin
        .from('app_users')
        .select('id')
        .eq('username', username)
        .single()

      if (existingUser) {
        return Response.json({ error: 'Username already taken' }, { status: 400 })
      }
      updates.username = username
    }

    // 3. Handle Password Update
    if (newPassword || currentPassword) {
      if (!currentPassword) {
        return Response.json({ error: 'Current password is required to set a new one' }, { status: 400 })
      }
      if (newPassword !== confirmPassword) {
        return Response.json({ error: 'New passwords do not match' }, { status: 400 })
      }
      if (!newPassword) {
         return Response.json({ error: 'New password cannot be empty' }, { status: 400 })
      }

      // Verify current password
      const isMatch = await bcrypt.compare(currentPassword, user.password_hash)
      if (!isMatch) {
        return Response.json({ error: 'Incorrect current password' }, { status: 401 })
      }

      // Hash and set new password
      const salt = await bcrypt.genSalt(10)
      updates.password_hash = await bcrypt.hash(newPassword, salt)
    }

    if (Object.keys(updates).length === 0) {
      return Response.json({ error: 'No changes provided' }, { status: 400 })
    }

    // 4. Update the user in Supabase
    const { error: updateError } = await supabaseAdmin
      .from('app_users')
      .update(updates)
      .eq('id', session.id)

    if (updateError) {
      console.error('Update profile error:', updateError)
      return Response.json({ error: 'Failed to update profile' }, { status: 500 })
    }

    // 5. Update session cookie if username or display_name changed
    if (updates.username || updates.display_name) {
      const payload: SessionUser = {
        ...session,
        username: updates.username ?? session.username,
        display_name: updates.display_name ?? session.display_name,
      }
      const token = await signToken(payload)
      const cookieStore = await cookies()
      cookieStore.set('session', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60, // 7 days
      })
    }

    return Response.json({ success: true, message: 'Profile updated successfully' })
  } catch (err) {
    console.error('Update profile error:', err)
    return Response.json({ error: 'Server error' }, { status: 500 })
  }
}
