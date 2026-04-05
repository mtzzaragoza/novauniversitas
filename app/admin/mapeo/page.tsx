'use client'
import { useEffect, useState, useRef } from 'react'

type SinMatch = { nombre: string; tipo: 'TITULAR' | 'ASISTENTE'; archivos: string[] }
type Mapeo = { id: number; nombreWord: string; usuarioId: string }

export default function MapeoPage() {
  const [sinMatch, setSinMatch] = useState<SinMatch[]>([])
  const [mapeos, setMapeos] = useState<Mapeo[]>([])
  const [usuarios, setUsuarios] = useState<any[]>([])
  const [archivos, setArchivos] = useState<File[]>([])
  const [analizando, setAnalizando] = useState(false)
  const [asignaciones, setAsignaciones] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'TITULAR' | 'ASISTENTE'>('TODOS')
  const [msgOk, setMsgOk] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { cargarInicial() }, [])

  async function cargarInicial() {
    const [tits, asis, mps] = await Promise.all([
      fetch('/api/admin/usuarios?tipo=titular').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=asistente').then(r => r.json()),
      fetch('/api/admin/mapeo').then(r => r.json()),
    ])
    const todos = [
      ...(Array.isArray(tits) ? tits : []),
      ...(Array.isArray(asis) ? asis : []),
    ].sort((a, b) => a.nombre.localeCompare(b.nombre))
    setUsuarios(todos)
    setMapeos(Array.isArray(mps) ? mps : [])
  }

  async function analizar() {
  if (!archivos.length) return
  setAnalizando(true)
  setSinMatch([])
  const acumulados: SinMatch[] = []
  for (const archivo of archivos) {
    const form = new FormData()
    form.append('file', archivo)  // 'file' singular
    const res = await fetch('/api/admin/mapeo', { method: 'POST', body: form })
    if (res.ok) {
      const d = await res.json()
      for (const item of (d.sinMatch ?? [])) {
        const existe = acumulados.find(x => x.nombre === item.nombre)
        if (!existe) acumulados.push(item)
        else if (!existe.archivos.includes(archivo.name)) existe.archivos.push(archivo.name)
      }
    }
  }
  setSinMatch(acumulados)
  setAnalizando(false)
}

  async function guardarMapeo(nombreWord: string) {
    const usuarioId = asignaciones[nombreWord]
    if (!usuarioId) return
    setGuardando(nombreWord)
    await fetch('/api/admin/mapeo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombreWord, usuarioId }),
    })
    await cargarInicial()
    setSinMatch(prev => prev.filter(s => s.nombre !== nombreWord))
    setGuardando(null)
    setMsgOk(`✅ "${nombreWord}" mapeado correctamente`)
    setTimeout(() => setMsgOk(''), 3000)
  }

  async function guardarTodos() {
    const pendientes = Object.entries(asignaciones).filter(([_, v]) => v)
    if (!pendientes.length) return
    setGuardando('todos')
    for (const [nombreWord, usuarioId] of pendientes) {
      await fetch('/api/admin/mapeo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombreWord, usuarioId }),
      })
    }
    await cargarInicial()
    setSinMatch([])
    setAsignaciones({})
    setGuardando(null)
    setMsgOk(`✅ ${pendientes.length} mapeos guardados`)
    setTimeout(() => setMsgOk(''), 3000)
  }

  async function eliminarMapeo(id: number) {
    await fetch(`/api/admin/mapeo?id=${id}`, { method: 'DELETE' })
    await cargarInicial()
  }

  const filtrados = sinMatch.filter(s => {
    const matchBusq = !busqueda || s.nombre.toLowerCase().includes(busqueda.toLowerCase())
    const matchTipo = filtroTipo === 'TODOS' || s.tipo === filtroTipo
    return matchBusq && matchTipo
  })

  const asignados = Object.values(asignaciones).filter(Boolean).length
  const mapeoActivo = mapeos.find(m => m.nombreWord === busqueda)

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#1e3a5f]">Mapeo de Nombres</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            Asocia nombres del horario Word con usuarios registrados en el sistema
          </p>
        </div>
        {msgOk && <span className="text-green-600 text-sm font-semibold bg-green-50 border border-green-200 px-4 py-2 rounded-xl">{msgOk}</span>}
      </div>

      {/* Paso 1: Subir archivos */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-6">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 bg-[#1e3a5f] text-white rounded-full text-xs flex items-center justify-center font-bold">1</span>
            Analizar archivos de horario
          </h3>
          <p className="text-slate-400 text-xs mt-1">Sube los .docx y el sistema detectará qué nombres no tienen match en la BD</p>
        </div>
        <div className="px-6 py-4">
          <div className="flex gap-3 items-center flex-wrap">
            <input ref={inputRef} type="file" accept=".docx" multiple className="hidden"
              onChange={e => setArchivos(Array.from(e.target.files ?? []))} />
            <button onClick={() => inputRef.current?.click()}
              className="border border-slate-300 text-slate-600 px-4 py-2 rounded-xl text-sm hover:bg-slate-50 transition">
              📂 Seleccionar .docx
            </button>
            {archivos.length > 0 && (
              <span className="text-sm text-slate-500">{archivos.length} archivo(s): {archivos.map(f => f.name).join(', ')}</span>
            )}
            <button onClick={analizar} disabled={!archivos.length || analizando}
              className="bg-[#1e3a5f] text-white px-5 py-2 rounded-xl text-sm hover:bg-[#2d5a8e] disabled:opacity-60 transition">
              {analizando ? '⏳ Analizando...' : '🔍 Analizar archivos'}
            </button>
          </div>
        </div>
      </div>

      {/* Paso 2: Asignar nombres sin match */}
      {sinMatch.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 bg-amber-500 text-white rounded-full text-xs flex items-center justify-center font-bold">2</span>
              Nombres sin match ({sinMatch.length})
              {asignados > 0 && <span className="text-green-600 text-xs font-normal ml-2">({asignados} asignados)</span>}
            </h3>
            {asignados > 0 && (
              <button onClick={guardarTodos} disabled={guardando === 'todos'}
                className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-green-700 disabled:opacity-60 transition">
                {guardando === 'todos' ? 'Guardando...' : `💾 Guardar todos (${asignados})`}
              </button>
            )}
          </div>

          {/* Filtros */}
          <div className="px-6 py-3 border-b border-slate-100 flex gap-3 flex-wrap">
            <input type="text" placeholder="Buscar nombre..." value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] w-64" />
            {(['TODOS','TITULAR','ASISTENTE'] as const).map(t => (
              <button key={t} onClick={() => setFiltroTipo(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filtroTipo === t ? 'bg-[#1e3a5f] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {t === 'TODOS' ? `Todos (${sinMatch.length})` : `${t} (${sinMatch.filter(s => s.tipo === t).length})`}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {filtrados.map(s => {
              const yaMapeo = mapeos.find(m => m.nombreWord === s.nombre)
              const asignado = asignaciones[s.nombre]
              return (
                <div key={s.nombre} className={`px-6 py-4 flex items-center gap-4 ${asignado || yaMapeo ? 'bg-green-50' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.tipo === 'TITULAR' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                        {s.tipo}
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">{s.nombre}</span>
                      {(asignado || yaMapeo) && <span className="text-green-600 text-xs">✅</span>}
                    </div>
                    <div className="text-xs text-slate-400">
                      En: {s.archivos.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <select
                      value={asignaciones[s.nombre] ?? yaMapeo?.usuarioId ?? ''}
                      onChange={e => setAsignaciones(prev => ({ ...prev, [s.nombre]: e.target.value }))}
                      className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] w-64">
                      <option value="">— Selecciona usuario —</option>
                      {usuarios.map((u: any) => (
                        <option key={u.id} value={u.id}>{u.nombre}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => guardarMapeo(s.nombre)}
                      disabled={!asignaciones[s.nombre] || guardando === s.nombre}
                      className="bg-[#1e3a5f] text-white px-3 py-1.5 rounded-lg text-xs hover:bg-[#2d5a8e] disabled:opacity-40 transition whitespace-nowrap">
                      {guardando === s.nombre ? '...' : 'Guardar'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Paso 3: Mapeos guardados */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 bg-green-600 text-white rounded-full text-xs flex items-center justify-center font-bold">3</span>
            Mapeos guardados ({mapeos.length})
          </h3>
          <p className="text-slate-400 text-xs mt-1">Estos mapeos se aplican automáticamente al importar horarios</p>
        </div>
        {mapeos.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-400 text-sm">
            No hay mapeos guardados aún. Analiza los archivos para comenzar.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {mapeos.map(m => {
              const usuario = usuarios.find((u: any) => u.id === m.usuarioId)
              return (
                <div key={m.id} className="px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 text-sm font-mono bg-slate-50 px-2 py-1 rounded">{m.nombreWord}</span>
                    <span className="text-slate-400 text-xs">→</span>
                    <span className="text-slate-700 text-sm font-medium">{usuario?.nombre ?? 'Usuario no encontrado'}</span>
                    {usuario?.email && <span className="text-slate-400 text-xs">({usuario.email})</span>}
                  </div>
                  <button onClick={() => eliminarMapeo(m.id)}
                    className="text-red-400 hover:text-red-600 text-xs transition">Eliminar</button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Instrucciones */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
        <p className="font-semibold mb-1">💡 Flujo recomendado</p>
        <ol className="list-decimal list-inside space-y-1 text-xs text-blue-600">
          <li>Sube los archivos .docx y haz clic en "Analizar archivos"</li>
          <li>Para cada nombre sin match, selecciona el usuario correcto de la lista</li>
          <li>Haz clic en "Guardar todos" para guardar todos los mapeos de una vez</li>
          <li>Ve a "Cargar Horario", limpia el horario anterior y reimporta los .docx</li>
          <li>El sistema usará los mapeos guardados automáticamente</li>
        </ol>
      </div>
    </div>
  )
}
