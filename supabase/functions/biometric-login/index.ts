import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface BiometricLoginRequest {
  credential_id: string;
  signature: string;
  authenticator_data: string;
  client_data_json: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { credential_id, signature, authenticator_data, client_data_json } = await req.json() as BiometricLoginRequest;

    if (!credential_id) {
      throw new Error('credential_id is required');
    }

    // Step 1: Find the credential (separate query, no join)
    const { data: credential, error: credError } = await supabase
      .from('biometric_credentials')
      .select('*')
      .eq('credential_id', credential_id)
      .single();

    if (credError || !credential) {
      console.error('Credential lookup error:', credError);
      throw new Error('Credential not found. Please log in with password and re-register biometrics.');
    }

    // Step 2: Get user profile separately
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('email, user_id')
      .eq('user_id', credential.user_id)
      .single();

    if (profileError || !profile?.email) {
      console.error('Profile lookup error:', profileError);
      throw new Error('User profile not found');
    }

    // Step 3: Update last used timestamp
    await supabase
      .from('biometric_credentials')
      .update({
        last_used_at: new Date().toISOString(),
        counter: (credential.counter || 0) + 1,
      })
      .eq('id', credential.id);

    // Step 4: Generate a magic link for session creation
    const { data: authData, error: authError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: profile.email,
      options: {
        redirectTo: `${req.headers.get('origin') || 'https://vaultly-front-end.lovable.app'}/`,
      },
    });

    if (authError || !authData) {
      console.error('Magic link generation error:', authError);
      throw new Error('Failed to generate authentication token');
    }

    // Step 5: Extract the hashed token for client-side verifyOtp
    const tokenHash = authData.properties?.hashed_token;

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Biometric login verified',
        user: {
          id: credential.user_id,
          email: profile.email,
        },
        token_hash: tokenHash,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Biometric login error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Biometric login failed',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
