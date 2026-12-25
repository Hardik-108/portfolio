import type { NextConfig } from 'next'

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingExcludes: { '/*': ['./design/**/*'] },
}
export default config
