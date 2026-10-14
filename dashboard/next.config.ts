import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  /* الـSDK بيشغّل ملف تنفيذي جنبه — مايتحزّمش */
  serverExternalPackages: ['@anthropic-ai/claude-agent-sdk'],
}

export default nextConfig
