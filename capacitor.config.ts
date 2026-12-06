import type { CapacitorConfig } from '@capacitor/cli'

// Android app: the same web app, built with `npm run build:android` (relay points at the live site).
const config: CapacitorConfig = {
  appId: 'live.tzero.contrarycards',
  appName: 'Contrary Cards',
  webDir: 'dist-android',
  android: { backgroundColor: '#140f24' },
  // Native HTTP for fetch: online play calls https://ai-ice.netlify.app/api/relay without needing CORS.
  plugins: { CapacitorHttp: { enabled: true } },
}

export default config
