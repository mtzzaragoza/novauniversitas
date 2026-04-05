import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['mammoth', '@prisma/client', 'nodemailer', 'bcryptjs'],
}

export default nextConfig
