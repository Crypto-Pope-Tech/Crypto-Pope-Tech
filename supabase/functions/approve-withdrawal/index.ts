import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;

    // Create client with user's JWT for auth check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the authenticated user
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      console.error('Auth error:', authError);
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Use service role client to check admin status
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user is admin
    const { data: roleData, error: roleError } = await serviceClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .single();

    if (roleError || !roleData) {
      console.error('User is not admin:', user.id);
      return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { withdrawal_id, approved, note } = await req.json();

    if (!withdrawal_id) {
      return new Response(JSON.stringify({ error: 'Missing withdrawal_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get withdrawal details
    const { data: withdrawal, error: fetchError } = await serviceClient
      .from('withdrawals')
      .select('*')
      .eq('id', withdrawal_id)
      .single();

    if (fetchError || !withdrawal) {
      return new Response(JSON.stringify({ error: 'Withdrawal not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (withdrawal.status !== 'pending') {
      return new Response(JSON.stringify({ error: 'Withdrawal is not pending' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Record the approval
    const { error: approvalError } = await serviceClient
      .from('withdrawal_approvals')
      .insert({
        withdrawal_id,
        approver_id: user.id,
        approved: approved !== false,
        note,
      });

    if (approvalError) {
      console.error('Error recording approval:', approvalError);
      throw approvalError;
    }

    // Update withdrawal
    const newApprovalsReceived = withdrawal.approvals_received + 1;
    const newStatus = approved === false 
      ? 'cancelled' 
      : newApprovalsReceived >= withdrawal.approvals_required 
        ? 'processing' 
        : 'pending';

    const { error: updateError } = await serviceClient
      .from('withdrawals')
      .update({
        approvals_received: newApprovalsReceived,
        status: newStatus,
        admin_note: note || withdrawal.admin_note,
        updated_at: new Date().toISOString(),
      })
      .eq('id', withdrawal_id);

    if (updateError) {
      console.error('Error updating withdrawal:', updateError);
      throw updateError;
    }

    // Write audit log
    await serviceClient
      .from('audit_logs')
      .insert({
        actor_id: user.id,
        action: approved === false ? 'withdrawal_rejected' : 'withdrawal_approved',
        target_type: 'withdrawal',
        target_id: withdrawal_id,
        details: {
          amount: withdrawal.amount,
          token: withdrawal.token,
          destination: withdrawal.destination,
          note,
          new_status: newStatus,
        },
      });

    console.log(`Withdrawal ${withdrawal_id} ${approved === false ? 'rejected' : 'approved'} by ${user.id}`);

    // If fully approved, trigger execution
    if (newStatus === 'processing') {
      console.log('Withdrawal ready for execution');
      // TODO: Call execute-withdrawal function or custody provider
    }

    return new Response(JSON.stringify({ 
      success: true, 
      status: newStatus,
      approvals_received: newApprovalsReceived,
      approvals_required: withdrawal.approvals_required,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error approving withdrawal:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
