const { withAndroidManifest, withDangerousMod, withMainApplication } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withJarvisWakeService(config) {
  config = withAndroidManifest(config, mod => {
    const manifest = mod.modResults.manifest;
    const permissions = [
      'android.permission.RECORD_AUDIO',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_MICROPHONE',
      'android.permission.POST_NOTIFICATIONS'
    ];
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    for (const permission of permissions) {
      if (!manifest['uses-permission'].some(item => item.$?.['android:name'] === permission)) {
        manifest['uses-permission'].push({ $: { 'android:name': permission } });
      }
    }
    const app = manifest.application?.[0];
    if (!app) throw new Error('Android application manifest entry missing');
    app.service = app.service || [];
    if (!app.service.some(item => item.$?.['android:name'] === '.JarvisWakeService')) {
      app.service.push({ $: {
        'android:name': '.JarvisWakeService',
        'android:enabled': 'true',
        'android:exported': 'false',
        'android:foregroundServiceType': 'microphone'
      }});
    }
    app.receiver = app.receiver || [];
    if (!app.receiver.some(item => item.$?.['android:name'] === '.JarvisWakeStopReceiver')) {
      app.receiver.push({ $: {
        'android:name': '.JarvisWakeStopReceiver',
        'android:enabled': 'true',
        'android:exported': 'false'
      }});
    }
    return mod;
  });

  config = withMainApplication(config, mod => {
    const marker = 'PackageList(this).packages.apply {';
    if (!mod.modResults.contents.includes('JarvisWakePackage()')) {
      if (!mod.modResults.contents.includes(marker)) throw new Error('Could not find Expo MainApplication package registration block');
      mod.modResults.contents = mod.modResults.contents.replace(marker, marker + '\n          add(com.nexenislive.aicompanyultimate.JarvisWakePackage())');
    }
    return mod;
  });

  config = withDangerousMod(config, ['android', async mod => {
    const source = path.join(mod.modRequest.projectRoot, 'native', 'android');
    const target = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', 'com', 'nexenislive', 'aicompanyultimate');
    fs.mkdirSync(target, { recursive: true });
    for (const name of ['JarvisWakeModule.java', 'JarvisWakePackage.java', 'JarvisWakeService.java', 'JarvisWakeStopReceiver.java']) {
      const from = path.join(source, name);
      if (!fs.existsSync(from)) throw new Error('Missing native wake-word source: ' + from);
      fs.copyFileSync(from, path.join(target, name));
    }
    return mod;
  }]);
  return config;
};
