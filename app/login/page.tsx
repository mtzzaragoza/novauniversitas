'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'

export default function LoginPage() {
  const [correo, setCorreo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setCargando(true)
    setError('')
    const res = await signIn('nodemailer', { email: correo, redirect: false, callbackUrl: '/' })
    setCargando(false)
    if (res?.error) {
      setError('Correo no registrado en el sistema. Contacta al administrador.')
    } else {
      setEnviado(true)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8e] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-[#1e3a5f] px-8 py-10 text-center">
          <h1 className="text-3xl font-bold text-white tracking-wide">NovaUniversitas</h1>
          <p className="text-blue-200 mt-2 text-sm">Sistema de Gestión de Permisos Docentes</p>
        </div>

        {/* Body */}
        <div className="px-8 py-10">
          {enviado ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-[#1e3a5f] mb-2">¡Revisa tu correo!</h2>
              <p className="text-slate-500 text-sm leading-relaxed">
                Enviamos un enlace de acceso a<br />
                <strong className="text-[#1e3a5f]">{correo}</strong><br />
                Haz clic en el enlace para ingresar al sistema.
              </p>
              <p className="text-slate-400 text-xs mt-4">El enlace es válido por 24 horas.</p>
              <button
                onClick={() => { setEnviado(false); setCorreo('') }}
                className="mt-6 text-sm text-[#2d5a8e] hover:underline"
              >
                Usar otro correo
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold text-[#1e3a5f] mb-1">Iniciar sesión</h2>
              <p className="text-slate-400 text-sm mb-6">
                Ingresa tu correo institucional y recibirás un enlace de acceso.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Correo institucional
                  </label>
                  <input
                    type="email"
                    value={correo}
                    onChange={e => setCorreo(e.target.value)}
                    placeholder="nombre@novauniversitas.edu.mx"
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent transition"
                  />
                </div>
                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-600 text-sm">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={cargando || !correo}
                  className="w-full bg-[#1e3a5f] hover:bg-[#2d5a8e] text-white font-semibold py-3 rounded-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {cargando ? 'Enviando enlace...' : 'Enviar enlace de acceso →'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
