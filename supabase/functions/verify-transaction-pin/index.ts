import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple hash function for PIN verification (bcrypt alternative for edge runtime)
async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.slice(0, 16));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get user from token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { action, pin } = body;

    // Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('transaction_pin_hash, pin_attempts, pin_locked_until')
      .eq('user_id', user.id)
      .single();

    if (profileError) {
      return new Response(JSON.stringify({ error: 'Profile not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if account is locked
    if (profile.pin_locked_until && new Date(profile.pin_locked_until) > new Date()) {
      const remainingTime = Math.ceil((new Date(profile.pin_locked_until).getTime() - Date.now()) / 60000);
      return new Response(JSON.stringify({ 
        error: 'Account locked', 
        message: `Too many failed attempts. Try again in ${remainingTime} minutes.`,
        locked: true,
        remainingMinutes: remainingTime
      }), {
        status: 423,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'setup') {
      // Setup new PIN
      if (!pin || pin.length !== 6 || !/^\d+$/.test(pin)) {
        return new Response(JSON.stringify({ error: 'PIN must be 6 digits' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const pinHash = await hashPin(pin);
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          transaction_pin_hash: pinHash,
          pin_attempts: 0,
          pin_locked_until: null
        })
        .eq('user_id', user.id);

      if (updateError) {
        return new Response(JSON.stringify({ error: 'Failed to set PIN' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ success: true, message: 'PIN set successfully' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'verify') {
      // Verify existing PIN
      if (!profile.transaction_pin_hash) {
        return new Response(JSON.stringify({ error: 'No PIN set', needsSetup: true }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const pinHash = await hashPin(pin);
      const isValid = pinHash === profile.transaction_pin_hash;

      if (!isValid) {
        const newAttempts = (profile.pin_attempts || 0) + 1;
        const updateData: Record<string, unknown> = { pin_attempts: newAttempts };
        
        // Lock after 5 failed attempts for 30 minutes
        if (newAttempts >= 5) {
          updateData.pin_locked_until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        }

        await supabase
          .from('profiles')
          .update(updateData)
          .eq('user_id', user.id);

        return new Response(JSON.stringify({ 
          error: 'Invalid PIN',
          attemptsRemaining: Math.max(0, 5 - newAttempts),
          locked: newAttempts >= 5
        }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Reset attempts on successful verification
      await supabase
        .from('profiles')
        .update({ pin_attempts: 0 })
        .eq('user_id', user.id);

      return new Response(JSON.stringify({ success: true, verified: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'check') {
      // Check if PIN is set
      return new Response(JSON.stringify({ 
        hasPin: !!profile.transaction_pin_hash,
        isLocked: profile.pin_locked_until && new Date(profile.pin_locked_until) > new Date()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error in verify-transaction-pin:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
