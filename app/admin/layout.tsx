'use client'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const navItems = [
  { href: '/admin', label: 'Inicio', icon: '🏠', exact: true },
  { href: '/admin/solicitudes', label: 'Solicitudes', icon: '📋' },
  { href: '/admin/usuarios', label: 'Usuarios', icon: '👥' },
  { href: '/admin/jefaturas', label: 'Jefaturas', icon: '🎓' },
  { href: '/admin/servicios-escolares', label: 'Servicios Escolares', icon: '🏫' },
  { href: '/admin/receptores', label: 'Vice Rect. / RH', icon: '📬' },
  { href: '/admin/mapeo', label: 'Mapeo de Nombres', icon: '🔗' },
  { href: '/admin/horario', label: 'Cargar Horario', icon: '📅' },
  { href: '/admin/horario/vista', label: 'Ver / Editar Horario', icon: '🗓️' },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const router = useRouter()

  if (status === 'loading') return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="text-[#1e3a5f] animate-pulse font-semibold">Cargando...</div>
    </div>
  )

  if (!session) { router.push('/login'); return null }
  const user = session.user as any
  if (user?.rol !== 'ADMIN') { router.push('/solicitud'); return null }

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Sidebar */}
      <aside className="w-60 bg-[#1e3a5f] min-h-screen flex flex-col">
        <div className="px-6 py-6 border-b border-white/10">
          <h1 className="text-white font-bold text-lg">NovaUniversitas</h1>
          <p className="text-blue-300 text-xs mt-0.5">Panel Administrativo</p>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1">
          {navItems.map(item => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href) && item.href !== '/admin'
            const isHome = item.exact && pathname === '/admin'
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  active || isHome
                    ? 'bg-white/20 text-white font-semibold'
                    : 'text-blue-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        <div className="px-4 py-4 border-t border-white/10">
          <p className="text-blue-300 text-xs truncate mb-2">{user?.nombre || user?.email}</p>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-blue-300 hover:text-white text-xs transition"
          >
            Cerrar sesión →
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
