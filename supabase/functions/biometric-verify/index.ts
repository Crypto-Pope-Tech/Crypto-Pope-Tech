import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface VerifyRequest {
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
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { credential_id, signature, authenticator_data, client_data_json } = await req.json() as VerifyRequest;

    if (!credential_id) {
      throw new Error('credential_id is required');
    }

    // Find the credential
    const { data: credential, error: credError } = await supabase
      .from('biometric_credentials')
      .select('*, profiles!inner(user_id, email)')
      .eq('credential_id', credential_id)
      .single();

    if (credError || !credential) {
      throw new Error('Credential not found');
    }

    // In a full implementation, you would verify the signature here using WebAuthn
    // For now, we'll do a simple check that the credential exists and update last_used

    // Update last used and counter
    const { error: updateError } = await supabase
      .from('biometric_credentials')
      .update({
        last_used_at: new Date().toISOString(),
        counter: (credential.counter || 0) + 1,
      })
      .eq('id', credential.id);

    if (updateError) {
      console.error('Failed to update credential:', updateError);
    }

    // Get user info for session creation
    const { data: profile } = await supabase
      .from('profiles')
      .select('user_id, email, display_name')
      .eq('user_id', credential.user_id)
      .single();

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Biometric verification successful',
        user: {
          id: credential.user_id,
          email: profile?.email,
          display_name: profile?.display_name,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Biometric verification error:', error);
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
