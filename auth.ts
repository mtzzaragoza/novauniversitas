import NextAuth from 'next-auth'
import Nodemailer from 'next-auth/providers/nodemailer'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { PrismaClient } from '@prisma/client'
import nodemailer from 'nodemailer'

const prismaAuth = new PrismaClient()

// Adaptador personalizado que convierte IDs String → Int
const baseAdapter = PrismaAdapter(prismaAuth)
const adapter = {
  ...baseAdapter,
  getUser: (id: string) =>
    (prismaAuth.user as any).findUnique({ where: { id: Number(id) } }),
  getUserByEmail: (email: string) =>
    prismaAuth.user.findUnique({ where: { email } }),
  updateUser: ({ id, ...data }: any) =>
    (prismaAuth.user as any).update({ where: { id: Number(id) }, data }),
  deleteUser: (id: string) =>
    (prismaAuth.user as any).delete({ where: { id: Number(id) } }),
  linkAccount: (data: any) =>
    (prismaAuth.account as any).create({ data: { ...data, userId: Number(data.userId) } }),
  unlinkAccount: ({ providerAccountId, provider }: any) =>
    (prismaAuth.account as any).delete({ where: { provider_providerAccountId: { provider, providerAccountId } } }),
  getSessionAndUser: async (sessionToken: string) => {
    const userAndSession = await (prismaAuth.session as any).findUnique({
      where: { sessionToken },
      include: { user: true },
    })
    if (!userAndSession) return null
    const { user, ...session } = userAndSession
    return { user, session }
  },
  createSession: (data: any) =>
    (prismaAuth.session as any).create({ data: { ...data, userId: Number(data.userId) } }),
  updateSession: (data: any) =>
    (prismaAuth.session as any).update({ where: { sessionToken: data.sessionToken }, data }),
  deleteSession: (sessionToken: string) =>
    (prismaAuth.session as any).delete({ where: { sessionToken } }),
  createVerificationToken: (data: any) =>
    (prismaAuth.verificationToken as any).create({ data }),
  useVerificationToken: ({ identifier, token }: any) =>
    (prismaAuth.verificationToken as any).delete({ where: { identifier_token: { identifier, token } } }).catch(() => null),
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: adapter as any,
  providers: [
    Nodemailer({
      server: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      },
      from: process.env.EMAIL_FROM,
      sendVerificationRequest: async ({ identifier, url }) => {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: identifier,
          subject: '[NovaUniversitas] Tu enlace de acceso',
          html: `
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
              <div style="background:#1e3a5f;padding:24px;text-align:center;">
                <h1 style="color:white;margin:0;font-size:22px;">NovaUniversitas</h1>
                <p style="color:#94b8d8;margin:4px 0 0;font-size:13px;">Sistema de Gestión de Permisos Docentes</p>
              </div>
              <div style="padding:32px;background:#fff;">
                <p style="color:#475569;">Haz clic en el siguiente enlace para acceder al sistema:</p>
                <div style="text-align:center;margin:28px 0;">
                  <a href="${url}" style="background:#1e3a5f;color:white;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;display:inline-block;">
                    Iniciar Sesión →
                  </a>
                </div>
                <p style="color:#94a3b8;font-size:12px;text-align:center;">El enlace es válido por 24 horas.</p>
              </div>
            </div>
          `,
        })
      },
    }),
  ],
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    verifyRequest: '/login/verificar',
    error: '/login/error',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) {
        const dbUser = await prismaAuth.user.findUnique({
          where: { email: user.email },
          include: { campus: true, carrera: true },
        })
        if (dbUser) {
          token.id = String(dbUser.id)
          token.rol = dbUser.rol
          token.nombre = dbUser.nombre
          token.campus = dbUser.campus?.nombre ?? null
          token.activo = dbUser.activo
          token.carreraId = dbUser.carreraId
        }
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        ;(session.user as any).id = token.id
        ;(session.user as any).rol = token.rol
        ;(session.user as any).nombre = token.nombre
        ;(session.user as any).campus = token.campus
        ;(session.user as any).activo = token.activo
        ;(session.user as any).carreraId = token.carreraId
      }
      return session
    },
    async signIn({ user }) {
      if (!user?.email) return false
      return true
    },
  },
})
