import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types para o banco de dados
export interface Barber {
  id: string;
  name: string;
  specialty: string;
  image_url?: string;
  start_time: string;
  end_time: string;
  created_at?: string;
}

export interface Appointment {
  id: string;
  barber_id: string;
  client_name: string;
  client_phone: string;
  service: string;
  date: string;
  time: string;
  status: string;
  created_at?: string;
}
