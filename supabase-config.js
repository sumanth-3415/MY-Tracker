// Replace the placeholder values below with your Supabase Project URL and anon key.
// Find them in Supabase Dashboard -> Project Settings -> API.
export const supabaseConfig = {
  url: "https://gmmfejgbohuyhmhwutts.supabase.co",
  anonKey: "sb_publishable_DZdqLkBiumPwMM-QreATVg_8IbAi2Py",
};

export function isSupabaseConfigured() {
  return Boolean(
    supabaseConfig.url &&
      !supabaseConfig.url.startsWith("YOUR_") &&
      supabaseConfig.anonKey &&
      !supabaseConfig.anonKey.startsWith("YOUR_"),
  );
}
