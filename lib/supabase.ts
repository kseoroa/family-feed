import { createClient } from '@supabase/supabase-js';

// const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseUrl = "https://btkijvdyvpcvtjynhmhz.supabase.co";
const supabaseAnonKey = "sb_publishable_WqD4vjr8DofixJvYxSPo1w_8lVoIb4O";

// NEXT_PUBLIC_SUPABASE_URL=https://btkijvdyvpcvtjynhmhz.supabase.co/rest/v1/
// NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_WqD4vjr8DofixJvYxSPo1w_8lVoIb4O

export const supabase = createClient(supabaseUrl, supabaseAnonKey);