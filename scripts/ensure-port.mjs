#!/usr/bin/env node
import net from 'net';
import fs from 'fs';
import path from 'path';

const start = parseInt(process.env.API_PORT_BASE || '3001', 10);
const maxAttempts = 20;

function findPort(p, attempt = 0) {
  if (attempt > maxAttempts) {
    console.error('Unable to find free port');
    process.exit(1);
  }
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => {
      server.close(() => resolve(findPort(p + 1, attempt + 1)));
    });
    server.once('listening', () => {
      server.close(() => resolve(p));
    });
    server.listen(p, '0.0.0.0');
  });
}

const portFile = path.resolve(process.cwd(), '.api-port');

const run = async () => {
  const port = await findPort(start);
  fs.writeFileSync(portFile, String(port));
  // Output export lines for shell eval usage
  process.stdout.write(String(port));
};

run();
