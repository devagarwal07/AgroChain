import { requireAuth } from '@clerk/express';
import type { Express } from 'express';

export function setupClerk(app: Express) {
  // Basic health check route to confirm Clerk loaded (non-auth)
  app.get('/api/auth/health', (_req, res) => {
    res.json({ clerk: true, mode: process.env.NODE_ENV });
  });
}

// Helper wrappers re-export for routes usage without deep imports
export const requireClerkAuth = requireAuth;
// withAuth wrapper not used (not exported in current SDK)
