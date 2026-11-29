import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.env.PORT || 4173);
const url = `http://127.0.0.1:${port}`;

// Start the local static server
const server = spawn(process.execPath, [path.join(process.cwd(), 'tests', 'serve.mjs')], {
  stdio: 'inherit',
  env: { ...process.env, PORT: String(port) },
});

const browserCandidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

const browserExe = browserCandidates.find((p) => fs.existsSync(p));

setTimeout(() => {
  if (browserExe) {
    const app = spawn(browserExe, [`--app=${url}`, '--window-size=940,760'], {
      detached: true,
      stdio: 'ignore',
    });
    app.unref();
    console.log(`Launched desktop window at ${url}`);
  } else {
    console.log(`Open ${url} in your browser.`);
  }
}, 400);

process.on('SIGINT', () => {
  server.kill();
  process.exit(0);
});
