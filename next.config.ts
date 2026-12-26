import type { NextConfig } from 'next'

const config: NextConfig = {
  devIndicators: false,
  images: { qualities: [75, 95] },
  outputFileTracingExcludes: { '/*': ['./design/**/*'] },
}
export default config
