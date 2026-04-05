'use client'
import { useEffect, useState } from 'react'
import CrudTabla from '@/components/CrudTabla'

export default function ReceptoresPage() {
  const [datos, setDatos] = useState<any[]>([])

  async function cargar() {
    const res = await fetch('/api/admin/usuarios?tipo=receptor')
    const d = await res.json()
    setDatos(Array.isArray(d) ? d : [])
  }

  useEffect(() => { cargar() }, [])

  async function onGuardar(data: any) {
    const method = data.id ? 'PUT' : 'POST'
    const res = await fetch('/api/admin/usuarios', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
    await cargar()
  }

  async function onEliminar(id: number) {
    await fetch(`/api/admin/usuarios?entidad=receptor&id=${id}`, { method: 'DELETE' })
    await cargar()
  }

  const tipoLabel: Record<string, string> = {
    VICE_RECTOR: 'Vice Rectoría',
    RECURSOS_HUMANOS: 'Recursos Humanos',
    JEFATURA: 'Jefatura',
  }

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-2">Vice Rectoría y Recursos Humanos</h2>
      <p className="text-slate-500 text-sm mb-6">Estos correos reciben la notificación completa con justificación en cada solicitud.</p>
      <CrudTabla
        titulo="Receptores fijos" icono="📬"
        datos={datos} entidad="receptor"
        onGuardar={onGuardar} onEliminar={onEliminar}
        columnas={[
          { key: 'nombre', label: 'Nombre' },
          { key: 'correo', label: 'Correo' },
          { key: 'tipo', label: 'Tipo', render: r => tipoLabel[r.tipo] ?? r.tipo },
          { key: 'activo', label: 'Estado', render: r => r.activo ? '✅ Activo' : '❌ Inactivo' },
        ]}
        campos={[
          { key: 'nombre', label: 'Nombre', required: true },
          { key: 'correo', label: 'Correo', type: 'email', required: true },
          { key: 'tipo', label: 'Tipo', type: 'select', required: true, options: [
            { value: 'VICE_RECTOR', label: 'Vice Rectoría' },
            { value: 'RECURSOS_HUMANOS', label: 'Recursos Humanos' },
            { value: 'JEFATURA', label: 'Jefatura' },
          ]},
        ]}
      />
    </div>
  )
}
