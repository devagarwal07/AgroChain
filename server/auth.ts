// Legacy passport auth removed after Clerk migration
import { Express } from "express";
import { storage } from './storage';
import session from "express-session";
import { randomBytes } from "crypto";

// Express User augmentation no longer needed (Clerk attaches auth separately)

// Extend session data interface for CSRF token
declare module 'express-session' {
  interface SessionData {
    csrfToken: string;
  }
}

// Password hashing & comparison removed (Clerk manages credentials)

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "your-secret-key-here",
    resave: false,
    saveUninitialized: false,
  // in Clerk-only mode, session store only used for CSRF token; default MemoryStore
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax', // Better CSRF protection
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  // Passport removed; session kept only for CSRF token continuity with existing frontend

  // Simple CSRF protection middleware
  const csrfProtection = (req: any, res: any, next: any) => {
    if (req.method === 'GET') return next();
    
    const token = req.headers['x-csrf-token'] || req.body._csrf;
    const sessionToken = req.session.csrfToken;
    
    if (!token || !sessionToken || token !== sessionToken) {
      return res.status(403).json({ message: "Invalid CSRF token" });
    }
    next();
  };

  // Export CSRF protection for use in other routes
  app.locals.csrfProtection = csrfProtection;

  app.get("/api/csrf-token", (req, res) => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = randomBytes(32).toString('hex');
    }
    res.json({ csrfToken: req.session.csrfToken });
  });

  // Legacy register/login/logout endpoints removed (Clerk provides hosted components).
  // Provide a minimal user info endpoint backed by Clerk (populated earlier by role sync).
  app.get('/api/user', async (req: any, res) => {
    // Support both deprecated property req.auth and new function form req.auth()
    let authData: any;
    try {
      authData = typeof req.auth === 'function' ? req.auth() : req.auth;
    } catch {
      authData = undefined;
    }

    if (authData?.userId) {
      // Ensure internal user mapping exists
      let user = await storage.getUserByUsername(authData.userId);
      if (!user) {
        user = await storage.createUser({
          username: authData.userId,
          password: 'clerk-managed',
          role: 'farmer',
          email: null as any,
          farmName: null as any,
          location: null as any,
        } as any);
      }
      // Attach for downstream
      req.user = user;
      return res.json({ user });
    }

    const user = req.user;
    if (!user) return res.status(200).json({ user: null });
    res.json({ user });
  });
}
