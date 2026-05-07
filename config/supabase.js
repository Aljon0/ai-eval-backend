import { createClient } from "@supabase/supabase-js";
import config from "./env.js";

// ----------------------------------------
// Supabase Client
// Initialized once and reused across all
// database operations in the backend.
// ----------------------------------------
const supabase = createClient(config.supabase.url, config.supabase.anonKey);

export default supabase;