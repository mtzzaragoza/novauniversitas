import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed...')

  const sj = await prisma.campus.upsert({ where: { nombre: 'San Jacinto' }, update: {}, create: { nombre: 'San Jacinto' } })
  const jx = await prisma.campus.upsert({ where: { nombre: 'Juxtlahuaca' }, update: {}, create: { nombre: 'Juxtlahuaca' } })
  const np = await prisma.campus.upsert({ where: { nombre: 'Nopala' }, update: {}, create: { nombre: 'Nopala' } })
  console.log('✅ Campus creados')

  const cIDS  = await prisma.carrera.upsert({ where: { nombre: 'Ingeniería en Desarrollo de Software' }, update: {}, create: { nombre: 'Ingeniería en Desarrollo de Software', jefaturaCorreo: 'jefatura.info@novauniversitas.edu.mx', jefaturaNombre: 'M.T.C.A. Rosa María Gutiérrez Apolonio' } })
  const cISA  = await prisma.carrera.upsert({ where: { nombre: 'Ingeniería en Sistemas Agroalimentarios' }, update: {}, create: { nombre: 'Ingeniería en Sistemas Agroalimentarios', jefaturaCorreo: 'jefatura.agro@novauniversitas.edu.mx', jefaturaNombre: 'M.C. Saúl Sánchez Mendoza' } })
  const cLEDM = await prisma.carrera.upsert({ where: { nombre: 'Licenciatura en Emprendimiento y Desarrollo de MIPyMES' }, update: {}, create: { nombre: 'Licenciatura en Emprendimiento y Desarrollo de MIPyMES', jefaturaCorreo: 'jefatura.admon@novauniversitas.edu.mx', jefaturaNombre: 'M.E.A. Elizabeth Ojeda Velasco' } })
  const cLA   = await prisma.carrera.upsert({ where: { nombre: 'Licenciatura en Agronomía' }, update: {}, create: { nombre: 'Licenciatura en Agronomía', jefaturaCorreo: 'jefatura.agro@novauniversitas.edu.mx', jefaturaNombre: 'M.C. Saúl Sánchez Mendoza' } })
  const cLI   = await prisma.carrera.upsert({ where: { nombre: 'Licenciatura en Informática' }, update: {}, create: { nombre: 'Licenciatura en Informática', jefaturaCorreo: 'jefatura.info@novauniversitas.edu.mx', jefaturaNombre: 'M.T.C.A. Rosa María Gutiérrez Apolonio' } })
  console.log('✅ Carreras creadas')

  const titulares = [
    { nombre: 'M.T.C.A. Rosa María Gutiérrez Apolonio',    email: 'rosa@novauniversitas.edu.mx',      carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'Dr. Alberto de Jesús Díaz Ortiz',           email: 'ajesus@novauniversitas.edu.mx',    carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.T.C.A. Omar Martínez Osorio',             email: 'omar.mtz@novauniversitas.edu.mx',  carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.E.C. Josué Neftalí García Matías',        email: 'jgarcia@novauniversitas.edu.mx',   carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.A.E. Nalleli Romano Cuatepotzo',          email: 'nalleli.c@novauniversitas.edu.mx', carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.T.E.S.O.L. Erick A. Maldonado Ramírez',  email: 'erick@novauniversitas.edu.mx',     carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.T.C.A. Neira Sánchez Rojas',             email: 'neira@novauniversitas.edu.mx',     carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'M.D. Juan Manuel Martínez Zaragoza',        email: 'jmartinez@novauniversitas.edu.mx', carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'Dr. Miguel Antonio Morales Ramos',          email: 'miguel@novauniversitas.edu.mx',    carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'Dra. Ivonne Lilian Martínez Cortés',        email: 'ivonnem@novauniversitas.edu.mx',   carreraId: cIDS.id,  campusId: sj.id },
    { nombre: 'D.C.H. María del Consuelo Acuayte Valdés',  email: 'acuayte@novauniversitas.edu.mx',   carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'Dra. Guillermina García Figueroa',          email: 'figueroa@novauniversitas.edu.mx',  carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'Dra. Cecilia Osorio Ramírez',               email: 'c.osorio@novauniversitas.edu.mx',  carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'Dra. Florinda García Pérez',                email: 'florgp@novauniversitas.edu.mx',    carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'M.C. Saúl Sánchez Mendoza',                 email: 'saulsm@novauniversitas.edu.mx',    carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'M.C. Omar Córdova Campos',                  email: 'omarcc@novauniversitas.edu.mx',    carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'M.C. Elizabeth Cruz Sosa',                  email: 'elicruz@novauniversitas.edu.mx',   carreraId: cISA.id,  campusId: sj.id },
    { nombre: 'M.E.A. Elizabeth Ojeda Velasco',            email: 'eojeda@novauniversitas.edu.mx',    carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'D.C.S. Ramón Fernández Mejía',              email: 'ramon@novauniversitas.edu.mx',     carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'M.C. María Soledad Luna Martínez',          email: 'msoledad@novauniversitas.edu.mx',  carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'Dr. Luis Mendoza Ramírez',                  email: 'lmendoza@novauniversitas.edu.mx',  carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'Dr. Marco Antonio Espinosa Trujillo',       email: 'espinosa@novauniversitas.edu.mx',  carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'Dra. Leydi Hernández Espinoza',             email: 'leydi@novauniversitas.edu.mx',     carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'M.A. Eddi Jacobo Santos Martínez',          email: 'jsantos@novauniversitas.edu.mx',   carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'Mtra. Diana Guadalupe Zenteno de la Riva',  email: 'diana@novauniversitas.edu.mx',     carreraId: cLEDM.id, campusId: sj.id },
    { nombre: 'M.E.S. Itzel Arellanes',                   email: 'eitzel@novauniversitas.edu.mx',    carreraId: cLEDM.id, campusId: sj.id },
  ]
  for (const t of titulares) {
    await prisma.user.upsert({
      where: { email: t.email }, update: {},
      create: { name: t.nombre, nombre: t.nombre, email: t.email, rol: 'TITULAR' as any, campusId: t.campusId, carreraId: t.carreraId }
    })
  }
  console.log('✅ Titulares creados')

  await prisma.user.upsert({
    where: { email: 'admin@novauniversitas.edu.mx' }, update: {},
    create: { name: 'Administrador', nombre: 'Administrador', email: 'admin@novauniversitas.edu.mx', rol: 'ADMIN' as any, campusId: sj.id }
  })
  console.log('✅ Admin creado')

  const asistentes = [
    { nombre: 'L.I. Martha Isabel Sánchez Mendoza',         email: 'martha@novauniversitas.edu.mx',          campusId: sj.id, carreraId: cIDS.id  },
    { nombre: 'L.I. Erik Vásquez Velasco',                  email: 'evasquez@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cIDS.id  },
    { nombre: 'L.M.A. Liliana J. Manzano Sumano',           email: 'liliana@novauniversitas.edu.mx',         campusId: sj.id, carreraId: cIDS.id  },
    { nombre: 'L.I. Santiago Gilberto Cortés Cortés',       email: 'santiago@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cIDS.id  },
    { nombre: 'L.I. Adrian Antonio Sarmiento Porras',       email: 'adrian@novauniversitas.edu.mx',          campusId: sj.id, carreraId: cIDS.id  },
    { nombre: 'I.F. Miguel Crisanto Martínez',              email: 'crisanto@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cISA.id  },
    { nombre: 'Ing. Vicente Antonio Martínez',              email: 'vicentea@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cISA.id  },
    { nombre: 'I.F. Luz Divina Amador Amador',              email: 'luzdivina@novauniversitas.edu.mx',       campusId: sj.id, carreraId: cISA.id  },
    { nombre: 'M.F.P. Virginia Olivera Aguilar',            email: 'vicky@novauniversitas.edu.mx',           campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'M.M.T. Violeta Monserrat Silva Barranco',    email: 'vsilva@novauniversitas.edu.mx',          campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'L.A. Edgar Eduardo Barrita Rios',            email: 'ebarrita@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'L.A. Teresa Griselda Liustre Díaz',          email: 'teresa@novauniversitas.edu.mx',          campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'L.C.P. Mayra Luis López',                    email: 'may@novauniversitas.edu.mx',             campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'I.D. Ana Karen Ramírez Terán',               email: 'anakaren@novauniversitas.edu.mx',        campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'L.A. Miriam de los Ángeles Mendoza López',   email: 'miriam@novauniversitas.edu.mx',          campusId: sj.id, carreraId: cLEDM.id },
    { nombre: 'L.M.A. Citlalliy Herrera Vásquez',           email: 'citlalliy@novauniversitas.edu.mx',       campusId: jx.id, carreraId: cIDS.id  },
    { nombre: 'I.T.I.C. Feliciano Lorenzo Cruz',            email: 'feliciano@novauniversitas.edu.mx',       campusId: jx.id, carreraId: cIDS.id  },
    { nombre: 'L.A. Brenda Esther Luis Anciola',            email: 'brenda@novauniversitas.edu.mx',          campusId: jx.id, carreraId: cLEDM.id },
    { nombre: 'L.A. María Guadalupe Vásquez López',         email: 'guadalupe@novauniversitas.edu.mx',       campusId: jx.id, carreraId: cLEDM.id },
    { nombre: 'I.C. Patricia Aparicio Aparicio',            email: 'patricia@novauniversitas.edu.mx',        campusId: jx.id, carreraId: cISA.id  },
    { nombre: 'L.B. Walter Alexander Bermúdez Pascasio',    email: 'walter@novauniversitas.edu.mx',          campusId: jx.id, carreraId: cISA.id  },
    { nombre: 'I.A. Claudio Mendoza Mendoza',               email: 'claudio@novauniversitas.edu.mx',         campusId: jx.id, carreraId: cISA.id  },
    { nombre: 'I.A. Marcelo Pauceno Rivera',                email: 'marcelo@novauniversitas.edu.mx',         campusId: jx.id, carreraId: cISA.id  },
    { nombre: 'L.I. Daniel Guzmán Robles',                  email: 'd.guzman@novauniversitas.edu.mx',        campusId: np.id, carreraId: cIDS.id  },
    { nombre: 'I.A. Gabriel Bautista Aparicio',             email: 'gabriel.bautista@novauniversitas.edu.mx',campusId: np.id, carreraId: cISA.id  },
    { nombre: 'L.I. Víctor M. López Amador',                email: 'victor@novauniversitas.edu.mx',          campusId: np.id, carreraId: cIDS.id  },
    { nombre: 'L.A. Emilio J. García Santiago',             email: 'jesuse@novauniversitas.edu.mx',          campusId: np.id, carreraId: cLEDM.id },
    { nombre: 'I.A. Rosalba Santiago García',               email: 'rosalba@novauniversitas.edu.mx',         campusId: np.id, carreraId: cISA.id  },
    { nombre: 'L.A. Florida Anahí Vásquez Arango',          email: 'florida@novauniversitas.edu.mx',         campusId: jx.id, carreraId: cLEDM.id },
  ]
  for (const a of asistentes) {
    await prisma.user.upsert({
      where: { email: a.email }, update: {},
      create: { name: a.nombre, nombre: a.nombre, email: a.email, rol: 'ASISTENTE' as any, campusId: a.campusId, carreraId: a.carreraId }
    })
  }
  console.log('✅ Asistentes creados')

  await prisma.serviciosEscolares.deleteMany()
  await prisma.serviciosEscolares.createMany({ data: [
    { nombre: 'L.I. Arlette del Carmen Pérez',       correo: 'escolares@novauniversitas.edu.mx',    campusId: sj.id },
    { nombre: 'L.A. Edith Concepción Ramírez López', correo: 'escolares.jx@novauniversitas.edu.mx', campusId: jx.id },
    { nombre: 'Servicios Escolares Nopala',          correo: 'escolares.np@novauniversitas.edu.mx', campusId: np.id },
  ]})
  console.log('✅ Servicios Escolares creados')

  await prisma.receptorFijo.deleteMany()
  await prisma.receptorFijo.createMany({ data: [
    { nombre: 'M.D. Juan Manuel Martínez Zaragoza', correo: 'vice_acad@novauniversitas.edu.mx',    tipo: 'VICE_RECTOR' as any },
    { nombre: 'L.C.E. Elizabeth Franco C.',         correo: 'rhum@novauniversitas.edu.mx',         tipo: 'RECURSOS_HUMANOS' as any },
    { nombre: 'L.C.E. Elizabeth Franco C.',         correo: 'permisosrhum@novauniversitas.edu.mx', tipo: 'RECURSOS_HUMANOS' as any },
  ]})
  console.log('✅ Receptores fijos creados')

  console.log('\n🎉 Seed completado exitosamente')
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
