import type { Express, Request, Response, NextFunction } from 'express';
import { clerkClient } from '@clerk/express';
import { storage } from './storage';

/**
 * Middleware: When a Clerk-authenticated request arrives, ensure internal user exists
 * and sync its role from Clerk publicMetadata.role (fallback 'farmer').
 */
export async function clerkRoleSync(req: Request, _res: Response, next: NextFunction) {
  try {
  const auth = (req as any).auth; // clerk middleware attaches auth
    if (!auth?.userId) return next();

    const userId = auth.userId as string;
    let internal = await storage.getUserByUsername(userId);

    // Fetch Clerk user to read metadata
  const clerkUser = await clerkClient.users.getUser(userId);
  const publicRole = (clerkUser.publicMetadata as any)?.role;
  const privateRole = (clerkUser.privateMetadata as any)?.role;
  const role = (publicRole || privateRole || 'farmer') as string;

    if (!internal) {
      // Use a user-friendly display name instead of Clerk user ID
      const displayName = clerkUser.firstName && clerkUser.lastName 
        ? `${clerkUser.firstName} ${clerkUser.lastName}`
        : clerkUser.firstName || clerkUser.lastName || 
          clerkUser.emailAddresses?.[0]?.emailAddress?.split('@')[0] || 
          `User ${userId.slice(-8)}`;
      
      internal = await storage.createUser({
        username: displayName,
        password: 'clerk-managed',
        role: role || 'farmer',
        email: clerkUser.emailAddresses?.[0]?.emailAddress || null,
        farmName: null,
        location: null,
      });
    } else if (internal.role !== role && role) {
      await storage.updateUserRole(internal.id, role);
    }

    // Attach for downstream logic
    ;(req as any).user = await storage.getUserByUsername(userId);
  } catch (e) {
    console.warn('clerkRoleSync error', e);
  }
  next();
}

export function installClerkRoleSync(app: Express) {
  app.use(clerkRoleSync);
}
