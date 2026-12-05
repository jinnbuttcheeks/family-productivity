// Signs release builds with Huddle's own key when the HUDDLE_KEYSTORE_* environment
// variables are set (the release workflow sets them from GitHub Actions secrets).
// Without them, release builds fall back to the debug key so local test builds still work;
// the release workflow refuses to publish a debug-signed APK.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// huddle-release-signing';

const RELEASE_CONFIG = `
        release { ${MARK}
            def huddleKeystore = System.getenv('HUDDLE_KEYSTORE_FILE')
            if (huddleKeystore) {
                storeFile file(huddleKeystore)
                storePassword System.getenv('HUDDLE_KEYSTORE_PASSWORD')
                keyAlias System.getenv('HUDDLE_KEY_ALIAS')
                keyPassword System.getenv('HUDDLE_KEY_PASSWORD')
            }
        }`;

function addSigning(gradle) {
  if (gradle.includes(MARK)) return gradle;
  const withConfig = gradle.replace(/signingConfigs\s*\{/, (m) => m + RELEASE_CONFIG);
  const releaseType = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (withConfig === gradle || !releaseType.test(withConfig)) {
    throw new Error('with-release-signing: android/app/build.gradle layout changed; update the plugin');
  }
  return withConfig.replace(
    releaseType,
    "$1signingConfig System.getenv('HUDDLE_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug"
  );
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') throw new Error('with-release-signing: expected a Groovy build.gradle');
    cfg.modResults.contents = addSigning(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.addSigning = addSigning;
