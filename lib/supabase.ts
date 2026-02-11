
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://srwauhvoetqpqpiratac.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyd2F1aHZvZXRxcHFwaXJhdGFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzMzU3MTAsImV4cCI6MjA4NDkxMTcxMH0.W0c7sxwvq04uekFdopQyZkdhdg9ol7545cBKEhmQfH4';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
