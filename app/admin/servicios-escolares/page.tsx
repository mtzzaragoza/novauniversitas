'use client'
import { useEffect, useState } from 'react'
import CrudTabla from '@/components/CrudTabla'

export default function ServiciosEscolaresPage() {
  const [datos, setDatos] = useState<any[]>([])
  const [campus, setCampus] = useState<any[]>([])

  async function cargar() {
    const [se, ca] = await Promise.all([
      fetch('/api/admin/usuarios?tipo=se').then(r => r.json()),
      fetch('/api/campus').then(r => r.json()),
    ])
    setDatos(Array.isArray(se) ? se : [])
    setCampus(Array.isArray(ca) ? ca : [])
  }

  useEffect(() => { cargar() }, [])

  async function onGuardar(data: any) {
    const method = data.id ? 'PUT' : 'POST'
    const res = await fetch('/api/admin/usuarios', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, campusId: Number(data.campusId) }),
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    await cargar()
  }

  async function onEliminar(id: number) {
    await fetch(`/api/admin/usuarios?entidad=se&id=${id}`, { method: 'DELETE' })
    await cargar()
  }

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">Servicios Escolares</h2>
      <CrudTabla
        titulo="Servicios Escolares" icono="🏫"
        datos={datos} entidad="se"
        onGuardar={onGuardar} onEliminar={onEliminar}
        columnas={[
          { key: 'nombre', label: 'Nombre' },
          { key: 'correo', label: 'Correo' },
          { key: 'campus', label: 'Campus', render: r => r.campus?.nombre ?? '—' },
          { key: 'activo', label: 'Estado', render: r => r.activo ? '✅ Activo' : '❌ Inactivo' },
        ]}
        campos={[
          { key: 'nombre', label: 'Nombre', required: true },
          { key: 'correo', label: 'Correo', type: 'email', required: true },
          { key: 'campusId', label: 'Campus', type: 'select', required: true, options: campus.map((c: any) => ({ value: String(c.id), label: c.nombre })) },
        ]}
      />
    </div>
  )
}
