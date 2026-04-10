export async function POST() {
  const headers = new Headers()
  headers.set('Set-Cookie', `session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`)
  return new Response(JSON.stringify({ success: true }), { status: 200, headers })
}
