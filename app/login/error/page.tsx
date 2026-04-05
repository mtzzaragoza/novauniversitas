'use client'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'

const mensajes: Record<string, string> = {
  default: 'Ocurrió un error al iniciar sesión.',
  inactivo: 'Tu cuenta está inactiva. Contacta al administrador.',
  Verification: 'El enlace de verificación es inválido o ha expirado. Solicita uno nuevo.',
  AccessDenied: 'Tu correo no está registrado en el sistema. Contacta al administrador.',
}

function ErrorContent() {
  const params = useSearchParams()
  const error = params.get('error') ?? 'default'
  const mensaje = mensajes[error] ?? mensajes.default

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8e] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md px-8 py-10 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Error de acceso</h2>
        <p className="text-slate-500 text-sm mb-6 leading-relaxed">{mensaje}</p>
        <Link
          href="/login"
          className="inline-block bg-[#1e3a5f] text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#2d5a8e] transition"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}

export default function ErrorPage() {
  return (
    <Suspense>
      <ErrorContent />
    </Suspense>
  )
}
