import { writeFile } from 'node:fs/promises';

const owner = process.env.OWNER_ID ?? '';
const job = process.env.JOB_ID ?? '';
const rawUrl = process.env.TARGET_URL ?? '';
const outputPath = process.env.OUTPUT_PATH ?? '';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (!uuid.test(owner) || !uuid.test(job)) {
  throw new Error('Invalid browser job owner or job UUID');
}
const target = new URL(rawUrl);
if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
  throw new Error('Only public HTTP(S) URLs without embedded credentials are accepted');
}
if (/(?:^|[?&])(token|access_token|api[_-]?key|secret|password|session|signature|auth)=/i.test(target.search)) {
  throw new Error('Credential-like URL query parameters are blocked');
}
if (outputPath !== owner + '/browser/' + job + '.json') {
  throw new Error('Browser output path does not match the authenticated owner and job');
}
await writeFile('/tmp/browser-job.json', JSON.stringify({ url: target.href }));
