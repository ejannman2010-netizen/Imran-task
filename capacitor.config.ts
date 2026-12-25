const config = {
  appId: 'com.imrantaskai.app',
  appName: 'IMRAN TASK AI',
  webDir: 'dist',
  // Fail web app dibundel terus ke dalam APK (elak black screen / infinite loading jika pelayan jauh offline).
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#06060b',
    webContentsDebuggingEnabled: false,
  },
};

export default config;
