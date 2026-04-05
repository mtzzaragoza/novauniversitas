'use client'
import { useEffect, useState } from 'react'
import CrudTabla from '@/components/CrudTabla'

export default function JefaturasPage() {
  const [datos, setDatos] = useState<any[]>([])

  async function cargar() {
    const res = await fetch('/api/admin/usuarios?tipo=carrera')
    const d = await res.json()
    setDatos(Array.isArray(d) ? d : [])
  }

  useEffect(() => { cargar() }, [])

  async function onGuardar(data: any) {
    const res = await fetch('/api/admin/jefaturas', {
      method: data.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    await cargar()
  }

  async function onEliminar(id: number) {
    await fetch(`/api/admin/jefaturas?id=${id}`, { method: 'DELETE' })
    await cargar()
  }

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-2">Jefaturas de Carrera</h2>
      <p className="text-slate-500 text-sm mb-6">
        Las jefaturas reciben notificación completa (con justificación) cada vez que un docente de su carrera solicita permiso.
      </p>
      <CrudTabla
        titulo="Jefaturas" icono="🎓"
        datos={datos} entidad="carrera"
        onGuardar={onGuardar} onEliminar={onEliminar}
        columnas={[
          { key: 'nombre', label: 'Carrera' },
          { key: 'jefaturaNombre', label: 'Jefe(a) de Carrera' },
          { key: 'jefaturaCorreo', label: 'Correo' },
        ]}
        campos={[
          { key: 'nombre', label: 'Nombre de la carrera', required: true },
          { key: 'jefaturaNombre', label: 'Nombre del Jefe(a)', required: true },
          { key: 'jefaturaCorreo', label: 'Correo del Jefe(a)', type: 'email', required: true },
        ]}
      />
    </div>
  )
}
