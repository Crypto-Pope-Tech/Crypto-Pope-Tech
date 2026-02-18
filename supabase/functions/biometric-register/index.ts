import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface RegisterRequest {
  credential_id: string;
  public_key: string;
  device_name?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { credential_id, public_key, device_name } = await req.json() as RegisterRequest;

    if (!credential_id || !public_key) {
      throw new Error('credential_id and public_key are required');
    }

    // Check if credential already exists
    const { data: existing } = await supabase
      .from('biometric_credentials')
      .select('id')
      .eq('credential_id', credential_id)
      .single();

    if (existing) {
      throw new Error('This credential is already registered');
    }

    // Store the credential
    const { data: credential, error: insertError } = await supabase
      .from('biometric_credentials')
      .insert({
        user_id: user.id,
        credential_id: credential_id,
        public_key: public_key,
        device_name: device_name || 'Unknown Device',
        counter: 0,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to register credential:', insertError);
      throw new Error('Failed to register biometric credential');
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Biometric credential registered successfully',
        credential: {
          id: credential.id,
          device_name: credential.device_name,
          created_at: credential.created_at,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Biometric registration error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
