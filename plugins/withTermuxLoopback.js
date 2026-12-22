const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withTermuxLoopbackCleartext(config) {
  config = withAndroidManifest(config, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (!app) throw new Error('Android application manifest entry missing');
    app.$ = app.$ || {};
    app.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    app.$['android:usesCleartextTraffic'] = 'false';
    return mod;
  });
  config = withDangerousMod(config, ['android', async (mod) => {
    const xmlDir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
    fs.mkdirSync(xmlDir, { recursive: true });
    fs.writeFileSync(path.join(xmlDir, 'network_security_config.xml'),
      '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<network-security-config>\n' +
      '  <base-config cleartextTrafficPermitted="false" />\n' +
      '  <domain-config cleartextTrafficPermitted="true">\n' +
      '    <domain includeSubdomains="false">127.0.0.1</domain>\n' +
      '  </domain-config>\n' +
      '</network-security-config>\n');
    return mod;
  }]);
  return config;
};
