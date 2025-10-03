import { createClient } from '@supabase/supabase-js';

// Pour self-host sur VPS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://109.199.118.183:8000';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';  // Remplace par ta clé

export const supabase = createClient(supabaseUrl, supabaseAnonKey);