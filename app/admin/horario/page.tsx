'use client'
import { useState, useRef } from 'react'

interface Resumen {
  sinTitular: number
  sinAsistente: number
  sinCarrera: number
  otros: number
  detalles: {
    sinTitular: string[]
    sinAsistente: string[]
    sinCarrera: string[]
    otros: string[]
  }
}

interface Resultado {
  archivo: string
  clasesCreadas: number
  usuariosCreados: number
  errores: string[]
  resumen?: Resumen
}

export default function HorarioPage() {
  const [archivos, setArchivos] = useState<File[]>([])
  const [procesando, setProcesando] = useState(false)
  const [resultados, setResultados] = useState<Resultado[]>([])
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function agregarArchivos(files: FileList | null) {
    if (!files) return
    const validos = Array.from(files).filter(f => f.name.endsWith('.docx') || f.name.endsWith('.xlsx'))
    setArchivos(prev => {
      const existentes = new Set(prev.map(f => f.name))
      return [...prev, ...validos.filter(f => !existentes.has(f.name))]
    })
  }

  function quitarArchivo(nombre: string) {
    setArchivos(prev => prev.filter(f => f.name !== nombre))
  }

  async function limpiarHorario() {
    if (!confirm('¿Eliminar TODAS las clases y asignaciones importadas? Esta acción no se puede deshacer.')) return
    const res = await fetch('/api/admin/horario', { method: 'DELETE' })
    if (res.ok) alert('Horario eliminado. Puedes importar de nuevo.')
  }

  async function procesarArchivos() {
    if (!archivos.length) return
    setProcesando(true)
    setResultados([])
    const nuevos: Resultado[] = []

    for (const archivo of archivos) {
      const form = new FormData()
      form.append('file', archivo)
      try {
        const res = await fetch('/api/admin/horario', { method: 'POST', body: form })
        const data = await res.json()
        nuevos.push({
          archivo: archivo.name,
          clasesCreadas: data.clasesCreadas ?? 0,
          usuariosCreados: data.usuariosCreados ?? 0,
          errores: data.errores ?? [],
          resumen: data.resumen,
        })
      } catch {
        nuevos.push({ archivo: archivo.name, clasesCreadas: 0, usuariosCreados: 0, errores: ['Error al procesar el archivo'] })
      }
    }

    setResultados(nuevos)
    setArchivos([])
    setProcesando(false)
  }

  const totalClases = resultados.reduce((s, r) => s + r.clasesCreadas, 0)
  const totalUsuarios = resultados.reduce((s, r) => s + r.usuariosCreados, 0)
  const totalErrores = resultados.reduce((s, r) => s + (r.resumen ? r.resumen.sinTitular + r.resumen.sinAsistente + r.resumen.sinCarrera + r.resumen.otros : r.errores.filter(e => !e.startsWith('✅')).length), 0)
  const todoOk = resultados.length > 0 && totalErrores === 0

  return (
    <div className="p-6 max-w-4xl">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-1">Cargar Horarios</h2>
      <p className="text-slate-500 text-sm mb-6">Sube la plantilla .xlsx o archivos .docx. El sistema importa clases y crea usuarios automáticamente.</p>

      {/* Dropzone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); agregarArchivos(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
          dragOver ? 'border-[#1e3a5f] bg-blue-50' : 'border-slate-300 hover:border-[#1e3a5f] hover:bg-slate-50'
        }`}
      >
        <div className="text-4xl mb-3">📂</div>
        <p className="font-semibold text-slate-700">Arrastra archivos .xlsx o .docx aquí</p>
        <p className="text-slate-400 text-sm mt-1">o haz clic para seleccionarlos</p>
        <input ref={inputRef} type="file" accept=".docx,.xlsx" multiple className="hidden"
          onChange={e => agregarArchivos(e.target.files)} />
      </div>

      <div className="mt-3 flex justify-end">
        <button onClick={limpiarHorario}
          className="text-red-500 hover:text-red-700 text-sm border border-red-200 px-4 py-1.5 rounded-lg hover:bg-red-50 transition">
          🗑️ Limpiar horario importado
        </button>
      </div>

      {/* Lista archivos */}
      {archivos.length > 0 && (
        <div className="mt-5 bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 text-sm">{archivos.length} archivo(s) seleccionado(s)</h3>
            <button onClick={procesarArchivos} disabled={procesando}
              className="bg-[#1e3a5f] text-white px-5 py-2 rounded-lg text-sm hover:bg-[#2d5a8e] disabled:opacity-60 transition">
              {procesando ? '⏳ Procesando...' : '🚀 Procesar e importar'}
            </button>
          </div>
          <ul className="divide-y divide-slate-100">
            {archivos.map(f => (
              <li key={f.name} className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{f.name.endsWith('.xlsx') ? '📊' : '📄'}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-800">{f.name}</p>
                      {f.name.endsWith('.xlsx') && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">EXCEL ✓</span>}
                      {f.name.endsWith('.docx') && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">WORD</span>}
                    </div>
                    <p className="text-xs text-slate-400">{(f.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button onClick={() => quitarArchivo(f.name)} className="text-slate-400 hover:text-red-500 text-xl transition">×</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Resultados */}
      {resultados.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="font-bold text-slate-800 text-lg">Resultados del procesamiento</h3>

          {/* Resumen global */}
          <div className={`rounded-2xl border p-5 ${todoOk ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
            <p className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Resumen general</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
                <p className="text-2xl font-bold text-[#1e3a5f]">{totalClases}</p>
                <p className="text-xs text-slate-500 mt-0.5">Clases importadas</p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
                <p className="text-2xl font-bold text-green-600">{totalUsuarios}</p>
                <p className="text-xs text-slate-500 mt-0.5">Usuarios creados</p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
                <p className="text-2xl font-bold text-slate-700">{resultados.length}</p>
                <p className="text-xs text-slate-500 mt-0.5">Archivo(s) procesado(s)</p>
              </div>
              <div className={`rounded-xl p-3 border text-center ${totalErrores > 0 ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
                <p className={`text-2xl font-bold ${totalErrores > 0 ? 'text-amber-600' : 'text-green-600'}`}>{totalErrores}</p>
                <p className="text-xs text-slate-500 mt-0.5">Advertencias</p>
              </div>
            </div>
          </div>

          {/* Detalle por archivo */}
          {resultados.map(r => {
            const tieneErrores = r.resumen
              ? (r.resumen.sinTitular + r.resumen.sinAsistente + r.resumen.sinCarrera + r.resumen.otros) > 0
              : r.errores.filter(e => !e.startsWith('✅')).length > 0

            return (
              <div key={r.archivo} className={`rounded-2xl border overflow-hidden ${tieneErrores ? 'border-amber-200' : 'border-green-200'}`}>
                {/* Header archivo */}
                <div className={`px-5 py-4 flex items-center gap-3 ${tieneErrores ? 'bg-amber-50' : 'bg-green-50'}`}>
                  <span className="text-2xl">{r.archivo.endsWith('.xlsx') ? '📊' : '📄'}</span>
                  <div className="flex-1">
                    <p className="font-bold text-slate-800 text-sm">{r.archivo}</p>
                    <div className="flex gap-4 mt-1">
                      <span className="text-xs text-slate-600">📚 <strong>{r.clasesCreadas}</strong> clases importadas</span>
                      {r.usuariosCreados > 0 && <span className="text-xs text-green-700">👤 <strong>{r.usuariosCreados}</strong> usuario(s) creados</span>}
                      {!tieneErrores && <span className="text-xs text-green-700 font-semibold">✅ Sin advertencias</span>}
                    </div>
                  </div>
                  <span className="text-2xl">{tieneErrores ? '⚠️' : '✅'}</span>
                </div>

                {/* Detalle de errores por categoría */}
                {tieneErrores && r.resumen && (
                  <div className="bg-white divide-y divide-slate-100">
                    {r.resumen.sinCarrera > 0 && (
                      <details className="px-5 py-3" open>
                        <summary className="cursor-pointer text-sm font-semibold text-red-700 flex items-center gap-2">
                          <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs">{r.resumen.sinCarrera}</span>
                          Carreras no encontradas
                        </summary>
                        <ul className="mt-2 space-y-1 pl-4">
                          {r.resumen.detalles.sinCarrera.map((e, i) => (
                            <li key={i} className="text-xs text-red-600 flex items-start gap-1">
                              <span className="mt-0.5">•</span>{e}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {r.resumen.sinTitular > 0 && (
                      <details className="px-5 py-3">
                        <summary className="cursor-pointer text-sm font-semibold text-amber-700 flex items-center gap-2">
                          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full text-xs">{r.resumen.sinTitular}</span>
                          Titulares no encontrados
                        </summary>
                        <ul className="mt-2 space-y-1 pl-4">
                          {r.resumen.detalles.sinTitular.map((e, i) => (
                            <li key={i} className="text-xs text-amber-700 flex items-start gap-1">
                              <span className="mt-0.5">•</span>{e}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {r.resumen.sinAsistente > 0 && (
                      <details className="px-5 py-3">
                        <summary className="cursor-pointer text-sm font-semibold text-orange-700 flex items-center gap-2">
                          <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-xs">{r.resumen.sinAsistente}</span>
                          Asistentes no encontrados
                        </summary>
                        <ul className="mt-2 space-y-1 pl-4">
                          {r.resumen.detalles.sinAsistente.map((e, i) => (
                            <li key={i} className="text-xs text-orange-700 flex items-start gap-1">
                              <span className="mt-0.5">•</span>{e}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {r.resumen.otros > 0 && (
                      <details className="px-5 py-3">
                        <summary className="cursor-pointer text-sm font-semibold text-slate-600 flex items-center gap-2">
                          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-xs">{r.resumen.otros}</span>
                          Otros errores
                        </summary>
                        <ul className="mt-2 space-y-1 pl-4">
                          {r.resumen.detalles.otros.map((e, i) => (
                            <li key={i} className="text-xs text-slate-600 flex items-start gap-1">
                              <span className="mt-0.5">•</span>{e}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                )}

                {/* Sin resumen estructurado (docx) */}
                {tieneErrores && !r.resumen && (
                  <div className="bg-white px-5 py-3">
                    <ul className="space-y-1">
                      {r.errores.filter(e => !e.startsWith('✅')).map((e, i) => (
                        <li key={i} className="text-xs text-amber-700 flex items-start gap-1">
                          <span className="mt-0.5">•</span>{e}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}

          {/* Instrucciones si hay errores */}
          {totalErrores > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
              <p className="font-semibold mb-1">💡 ¿Cómo resolver las advertencias?</p>
              <ul className="text-xs text-blue-600 space-y-1 list-disc list-inside">
                <li><strong>Carrera no encontrada:</strong> Verifica que el nombre en la plantilla coincida exactamente con el registrado en la BD</li>
                <li><strong>Titular no encontrado:</strong> Agrega el correo del titular en la plantilla o dalo de alta en <strong>👥 Usuarios</strong></li>
                <li><strong>Asistente no encontrado:</strong> Agrega el nombre del asistente en la columna NOMBRE correspondiente de la plantilla v4</li>
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export const dynamic = 'force-dynamic'
