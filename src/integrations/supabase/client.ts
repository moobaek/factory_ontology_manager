import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://wshazlujrchdybifodjb.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzaGF6bHVqcmNoZHliaWZvZGpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyNDM5NDMsImV4cCI6MjA3NjgxOTk0M30.HuEWqAKud_vm_TLc40uPiEtQPtyjQ6rouW2LLk0RayU'

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
