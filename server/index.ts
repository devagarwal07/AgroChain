import express, { type Request, Response, NextFunction } from "express";
import { config } from 'dotenv';
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { setupClerk } from './clerk';
import { installClerkRoleSync } from './clerk-role-mapper';
import { clerkMiddleware } from '@clerk/express';

// Load environment variables first
config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
// Attach Clerk middleware early (harmless if secret key absent)
try {
  if (process.env.CLERK_SECRET_KEY && process.env.VITE_CLERK_PUBLISHABLE_KEY) {
    app.use(clerkMiddleware({
      secretKey: process.env.CLERK_SECRET_KEY,
      publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY
    }));
    installClerkRoleSync(app);
  }
} catch (e) {
  console.warn('Unable to initialize Clerk middleware:', e);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);
  // Initialize Clerk (non-blocking). Ensure env keys present if using Clerk server features.
  try {
    if (process.env.CLERK_SECRET_KEY && process.env.VITE_CLERK_PUBLISHABLE_KEY) {
      setupClerk(app);
      log('Clerk server integration enabled');
    } else {
      log('Clerk server integration skipped (CLERK_SECRET_KEY or VITE_CLERK_PUBLISHABLE_KEY missing)');
    }
  } catch (e) {
    console.warn('Clerk setup error (continuing without Clerk):', e);
  }

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
  // Removed rethrow to avoid crashing dev server after error response
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    if (process.env.SEPARATE_VITE === 'true') {
      log('SEPARATE_VITE=true -> skipping embedded Vite (expect Vite to run on its own port)');
    } else {
      await setupVite(app, server);
    }
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const desiredPort = parseInt(process.env.API_PORT || process.env.PORT || '5000', 10);
  const net = await import('net');
  const tester = net.createServer()
    .once('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        log(`Port ${desiredPort} already in use. Please free it or set PORT env.`);
        process.exit(1);
      } else {
        console.error('Port probe error:', err);
        process.exit(1);
      }
    })
    .once('listening', () => {
      tester.close(() => {
        server.listen({ port: desiredPort, host: '0.0.0.0' }, () => {
          log(`serving on port ${desiredPort}`);
        });
      });
    })
    .listen(desiredPort, '0.0.0.0');
})();
