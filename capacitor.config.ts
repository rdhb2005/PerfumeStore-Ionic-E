import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.perfumestore.app',
  appName: 'PerfumeStore',
  webDir: 'www',

  plugins: {
    CapacitorHttp: {
      enabled: true
    }
  }
};

export default config;