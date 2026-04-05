import { redirect } from 'next/navigation'
import { auth } from '@/auth'

export default async function Home() {
  const session = await auth()
  if (!session) redirect('/login')
  const rol = (session.user as any)?.rol
  if (rol === 'ADMIN') redirect('/admin')
  redirect('/solicitud')
}
