import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      username: string;
      role: string;
      email?: string | null;
      farmName?: string | null;
      location?: string | null;
      createdAt?: Date;
    };
    auth?: {
      userId?: string;
      sessionId?: string;
      getToken?: () => Promise<string | null>;
    };
  }
}
