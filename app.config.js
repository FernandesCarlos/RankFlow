const { expo } = require("./app.json");

module.exports = ({ config }) => ({
  ...expo,
  ...config,
  android: {
    ...expo.android,
    ...config.android,
    // EAS file environment variable supplies the git-ignored Firebase config.
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ||
      expo.android.googleServicesFile ||
      "./google-services.json",
  },
  ios: {
    ...expo.ios,
    ...config.ios,
    // Set GOOGLE_SERVICES_PLIST as a file variable before building for iOS.
    googleServicesFile:
      process.env.GOOGLE_SERVICES_PLIST ||
      expo.ios.googleServicesFile ||
      "./GoogleService-Info.plist",
  },
});
