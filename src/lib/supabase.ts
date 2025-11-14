import { createClient } from '@supabase/supabase-js';

// Validação das variáveis de ambiente
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Verifica se as variáveis estão configuradas (SILENCIOSO - sem console.error)
const isConfigured = !!(supabaseUrl && supabaseAnonKey);

// Cria o cliente Supabase com validação e supressão de erros de rede
export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: (url, options = {}) => {
          return fetch(url, options).catch(() => {
            // Suprime erros de rede silenciosamente
            return new Response(JSON.stringify({ data: null, error: { message: 'Network error' } }), {
              status: 500,
              headers: { 'Content-Type': 'application/json' }
            });
          });
        }
      }
    })
  : null;

// Função helper para verificar se Supabase está configurado
export const isSupabaseConfigured = () => {
  return isConfigured;
};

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
