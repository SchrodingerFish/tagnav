import { cpSync, readFileSync } from 'node:fs';

// Match the Docker runtime layout. API rewrites are fixed at build time.
const routes = JSON.parse(readFileSync('.next/routes-manifest.json', 'utf8'));
const destination = process.env.BACKEND_URL + '/api/:path*';
if (!JSON.stringify(routes.rewrites).includes(destination)) {
  throw new Error('Build with BACKEND_URL=http://127.0.0.1:18088 before running the browser tests.');
}
cpSync('.next/static', '.next/standalone/.next/static', { recursive: true });
cpSync('public', '.next/standalone/public', { recursive: true });
await import('../.next/standalone/server.js');
