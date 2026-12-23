// Extends app.json. Libraries and the Android template add permissions the shipped app never uses,
// so preview and production builds drop them. Without INTERNET, Android itself keeps ByteUR offline.
// Development builds keep them: loading code from the computer needs INTERNET, and the developer
// menu needs SYSTEM_ALERT_WINDOW.
const UNUSED_IN_RELEASE = [
  'android.permission.INTERNET',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

module.exports = ({ config }) => {
  const release = ['preview', 'production'].includes(process.env.EAS_BUILD_PROFILE);
  if (!release) return config;
  return { ...config, android: { ...config.android, blockedPermissions: UNUSED_IN_RELEASE } };
};
