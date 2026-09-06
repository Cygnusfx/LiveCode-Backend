import 'dotenv/config';

function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  wsPort: Number(process.env.WS_PORT ?? 1234),
  clientOrigin: required("CLIENT_ORIGIN"),
  supabaseUrl: required("SUPABASE_URL"),
  supabasePublishableKey: required("SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecretKey: required("SUPABASE_SECRET_KEY"),
  databaseUrl: required("DATABASE_URL"),
  directUrl: required("DIRECT_URL"),
  isDev: process.env.isDevelopment === "true",
};
