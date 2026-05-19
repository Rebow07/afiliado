import { createClient } from '@supabase/supabase-js'

// Clean and extract standard Supabase URL
const rawUrl = 'https://zopmqnkiimhxbpnbhvxu.supabase.co/rest/v1/'
const supabaseUrl = rawUrl.replace('/rest/v1/', '').trim()
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvcG1xbmtpaW1oeGJwbmJodnh1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTIwMjI3MSwiZXhwIjoyMDk0Nzc4MjcxfQ.DA58PQ-QUJExLxPkptP-dHOBGGkXJkYcj2gbVCmCVG0'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
