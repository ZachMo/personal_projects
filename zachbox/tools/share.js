// Host Zachbox Games for friends anywhere, from this computer.
//
//   npm run share
//
// Opens a free Cloudflare quick tunnel (no account needed), then starts the
// server with that public address, so join links and QR codes work on any
// phone. Needs cloudflared: `brew install cloudflared`.
//
// Keep this window open and the computer awake while you play. The address
// changes every time you run it.
const path = require('path');
const { spawn, execSync } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;

try { execSync('command -v cloudflared', { stdio: 'ignore' }); } catch {
  console.log('\n  cloudflared is not installed. Run: brew install cloudflared\n');
  process.exit(1);
}

const kids = [];
const stop = () => { for (const k of kids) k.kill(); process.exit(); };
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, stop);

const tunnel = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
kids.push(tunnel);
tunnel.on('exit', (c) => { console.log(`\n  The tunnel stopped (${c}).`); stop(); });

let started = false;
const watch = (d) => {
  const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
  if (!m || started) return;
  started = true;
  const url = m[0];
  // macOS: keep the computer awake while the server runs.
  const server = spawn(process.platform === 'darwin' ? 'caffeinate' : 'node',
    process.platform === 'darwin' ? ['-i', 'node', path.join(__dirname, '..', 'server', 'index.js')] : [path.join(__dirname, '..', 'server', 'index.js')],
    { stdio: 'inherit', env: { ...process.env, PORT: String(PORT), PUBLIC_URL: url } });
  kids.push(server);
  server.on('exit', (c) => { console.log(`\n  The server stopped (${c}). Is port ${PORT} in use?`); stop(); });
  console.log(`
  Zachbox Games is live at:

      ${url}

  1. Open that address on the computer you share on the call, and pick a game.
  2. Friends scan the QR code or go to ${url.replace('https://', '')}/join on their phones.

  Keep this window open. Press Ctrl+C to stop.
`);
};
tunnel.stdout.on('data', watch);
tunnel.stderr.on('data', watch);
console.log('\n  Opening a tunnel…');
