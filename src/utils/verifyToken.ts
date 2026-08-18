import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";

interface SupabaseJwtPayload {
  sub: string;
  email?: string;
}

const JWKS = createRemoteJWKSet(
  new URL(`${env.supabaseUrl}/auth/v1/.well-known/jwks.json`),
  { headers: { apikey: env.supabasePublishableKey } },
);

export interface VerifiedUser {
  id: string;
  email: string;
}

export async function verifyToken(token: string): Promise<VerifiedUser> {
  const { payload } = await jwtVerify<SupabaseJwtPayload>(token, JWKS);
  return { id: payload.sub, email: payload.email ?? "" };
}
