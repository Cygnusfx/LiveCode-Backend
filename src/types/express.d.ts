export interface AuthenticatedUser {
  id: string; // Supabase auth UID — matches User.id in Prisma
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
