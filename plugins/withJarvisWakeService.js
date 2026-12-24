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
    manifest.queries = manifest.queries || [];
    const hasLauncherQuery = manifest.queries.some(query =>
      query.intent?.some(intent =>
        intent.action?.some(action => action.$?.['android:name'] === 'android.intent.action.MAIN') &&
        intent.category?.some(category => category.$?.['android:name'] === 'android.intent.category.LAUNCHER')
      )
    );
    if (!hasLauncherQuery) {
      manifest.queries.push({ intent: [{
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }]
      }] });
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
    app.service = app.service || [];
    if (!app.service.some(item => item.$?.['android:name'] === '.CompanyAccessibilityService')) {
      app.service.push({
        $: {
          'android:name': '.CompanyAccessibilityService',
          'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
          'android:exported': 'true'
        },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } }] }],
        'meta-data': [{ $: { 'android:name': 'android.accessibilityservice', 'android:resource': '@xml/company_accessibility_service_config' } }]
      });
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
    for (const name of ['JarvisWakeModule.java', 'JarvisWakePackage.java', 'JarvisWakeService.java', 'JarvisWakeStopReceiver.java', 'CompanyAccessibilityService.java']) {
      const from = path.join(source, name);
      if (!fs.existsSync(from)) throw new Error('Missing native Android source: ' + from);
      fs.copyFileSync(from, path.join(target, name));
    }
    const resRoot = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
    const xmlDir = path.join(resRoot, 'xml');
    const valuesDir = path.join(resRoot, 'values');
    fs.mkdirSync(xmlDir, { recursive: true });
    fs.mkdirSync(valuesDir, { recursive: true });
    fs.copyFileSync(path.join(source, 'company_accessibility_service_config.xml'), path.join(xmlDir, 'company_accessibility_service_config.xml'));
    fs.copyFileSync(path.join(source, 'company_accessibility_strings.xml'), path.join(valuesDir, 'company_accessibility_strings.xml'));
    return mod;
  }]);
  return config;
};
