'use client'
import { useEffect, useState } from 'react'
import CrudTabla from '@/components/CrudTabla'

export default function AsistentesPage() {
  const [datos, setDatos] = useState<any[]>([])
  const [carreras, setCarreras] = useState<any[]>([])
  const [campus, setCampus] = useState<any[]>([])

  async function cargar() {
    const [u, c, ca] = await Promise.all([
      fetch('/api/admin/usuarios?tipo=asistente').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=carrera').then(r => r.json()),
      fetch('/api/campus').then(r => r.json()),
    ])
    setDatos(Array.isArray(u) ? u : [])
    setCarreras(Array.isArray(c) ? c : [])
    setCampus(Array.isArray(ca) ? ca : [])
  }

  useEffect(() => { cargar() }, [])

  async function onGuardar(data: any) {
    const method = data.id ? 'PUT' : 'POST'
    const res = await fetch('/api/admin/usuarios', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, rol: 'ASISTENTE', campusId: Number(data.campusId), carreraId: Number(data.carreraId) }),
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    await cargar()
  }

  async function onEliminar(id: number) {
    await fetch(`/api/admin/usuarios?entidad=usuario&id=${id}`, { method: 'DELETE' })
    await cargar()
  }

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">Profesores Asistentes</h2>
      <CrudTabla
        titulo="Asistentes" icono="👩‍🏫"
        datos={datos} entidad="usuario"
        onGuardar={onGuardar} onEliminar={onEliminar}
        columnas={[
          { key: 'nombre', label: 'Nombre' },
          { key: 'email', label: 'Correo' },
          { key: 'campus', label: 'Campus', render: r => r.campus?.nombre ?? '—' },
          { key: 'carrera', label: 'Carrera', render: r => r.carrera?.nombre ?? '—' },
          { key: 'activo', label: 'Estado', render: r => r.activo ? '✅ Activo' : '❌ Inactivo' },
        ]}
        campos={[
          { key: 'nombre', label: 'Nombre completo', required: true },
          { key: 'email', label: 'Correo institucional', type: 'email', required: true },
          { key: 'campusId', label: 'Campus', type: 'select', required: true, options: campus.map((c: any) => ({ value: String(c.id), label: c.nombre })) },
          { key: 'carreraId', label: 'Carrera', type: 'select', options: carreras.map((c: any) => ({ value: String(c.id), label: c.nombre })) },
        ]}
      />
    </div>
  )
}
