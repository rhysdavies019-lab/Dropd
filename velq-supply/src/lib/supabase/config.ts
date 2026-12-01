export const supabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Local-only sign-in without Supabase. Never active in a production build. */
export const devAuthEnabled = () => process.env.NODE_ENV !== "production" && process.env.DEV_AUTH === "1";
