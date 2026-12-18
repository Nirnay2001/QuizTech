import net from 'node:net';
import { spawn } from 'node:child_process';

const host = '127.0.0.1';

function canBind(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', error => {
      if (error.code === 'EADDRINUSE' || error.code === 'EACCES') resolve(false);
      else reject(error);
    });
    server.listen(port, host, () => server.close(() => resolve(true)));
  });
}

async function findPort(start) {
  for (let port = start; port < start + 100; port += 1) {
    if (await canBind(port)) return port;
  }
  throw new Error(`No free port found between ${start} and ${start + 99}.`);
}

async function request(url) {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(2500) });
  } catch {
    return null;
  }
}

async function findRunningApi() {
  for (let port = 5000; port < 5100; port += 1) {
    if (await canBind(port)) continue;
    const response = await request(`http://${host}:${port}/api/health`);
    if (!response?.ok) continue;
    try {
      const health = await response.json();
      if (health.service === 'QuizTech API') return port;
    } catch {}
  }
  return null;
}

async function findRunningWeb() {
  for (let port = 5173; port < 5273; port += 1) {
    if (await canBind(port)) continue;
    const response = await request(`http://${host}:${port}/`);
    if (!response?.ok) continue;
    const html = await response.text();
    if (html.includes('/src/main.jsx') && html.includes('id="root"')) return port;
  }
  return null;
}

const [existingApiPort, existingWebPort] = await Promise.all([findRunningApi(), findRunningWeb()]);
if (existingApiPort && existingWebPort) {
  const proxyResponse = await request(`http://${host}:${existingWebPort}/api/health`);
  if (proxyResponse?.ok) {
    try {
      const health = await proxyResponse.json();
      if (health.service === 'QuizTech API') {
        console.log('QuizTech dev services are already running. Reusing them.');
        console.log(`API: http://${host}:${existingApiPort}`);
        console.log(`Web: http://${host}:${existingWebPort}`);
        process.exit(0);
      }
    } catch {
      // Start a fresh paired frontend and backend if the running proxy is stale.
    }
  }
}

const apiPort = await findPort(5000);
const webPort = await findPort(5173);
const env = {
  ...process.env,
  API_PORT: String(apiPort),
  VITE_PORT: String(webPort),
  WEB_ORIGIN: `http://${host}:${webPort}`,
};

console.log(`API: http://${host}:${apiPort}`);
console.log(`Web: http://${host}:${webPort}`);

const api = spawn(process.execPath, ['server/index.js'], { env, stdio: 'inherit' });
const web = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', host, '--port', String(webPort), '--strictPort'], { env, stdio: 'inherit' });
const children = [api, web];
let stopping = false;

function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
  process.exitCode = exitCode;
}

for (const child of children) {
  child.once('error', error => {
    console.error('Could not start a development service:', error.message);
    stopAll(1);
  });
  child.once('exit', (code, signal) => {
    if (!stopping) {
      console.error(`A development service exited (${signal || (code ?? 'unknown')}). Stopping the other service.`);
      stopAll(code || 1);
    }
  });
}

process.once('SIGINT', () => stopAll(0));
process.once('SIGTERM', () => stopAll(0));
