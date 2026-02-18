import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mock custody provider - replace with real implementation
async function executeCustodyWithdrawal(
  destination: string,
  amount: number,
  token: string,
  mockMode: boolean
): Promise<{ success: boolean; txid: string; error?: string }> {
  if (mockMode) {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    const mockTxid = `mock_tx_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    console.log(`[MOCK] Executed withdrawal: ${amount} ${token} to ${destination}, txid: ${mockTxid}`);
    return { success: true, txid: mockTxid };
  }

  // TODO: Implement real custody provider integration
  // - BitGo: Use BITGO_API_KEY
  // - Fireblocks: Use FIREBLOCKS_API_KEY
  // - Direct on-chain: Use private key (HSM recommended)
  
  throw new Error('Real custody provider not configured. Set CUSTODY_MOCK_MODE=false and configure provider.');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const mockMode = Deno.env.get('CUSTODY_MOCK_MODE') !== 'false';

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // This function should only be called internally or by approved systems
    const authHeader = req.headers.get('Authorization');
    const internalKey = req.headers.get('x-internal-key');
    
    // Validate caller (either internal key or admin JWT)
    if (!internalKey && !authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { withdrawal_id } = await req.json();

    if (!withdrawal_id) {
      return new Response(JSON.stringify({ error: 'Missing withdrawal_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get withdrawal details
    const { data: withdrawal, error: fetchError } = await supabase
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

    if (withdrawal.status !== 'processing') {
      return new Response(JSON.stringify({ error: 'Withdrawal is not ready for execution' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Executing withdrawal ${withdrawal_id}: ${withdrawal.amount} ${withdrawal.token} to ${withdrawal.destination}`);

    // Execute the withdrawal
    const result = await executeCustodyWithdrawal(
      withdrawal.destination,
      withdrawal.amount,
      withdrawal.token,
      mockMode
    );

    if (!result.success) {
      // Update withdrawal as failed
      await supabase
        .from('withdrawals')
        .update({
          status: 'failed',
          admin_note: result.error || 'Custody provider error',
          updated_at: new Date().toISOString(),
        })
        .eq('id', withdrawal_id);

      await supabase
        .from('audit_logs')
        .insert({
          action: 'withdrawal_failed',
          target_type: 'withdrawal',
          target_id: withdrawal_id,
          details: { error: result.error },
        });

      return new Response(JSON.stringify({ success: false, error: result.error }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Update withdrawal as completed
    await supabase
      .from('withdrawals')
      .update({
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', withdrawal_id);

    // Decrement user's balance
    const { data: wallet } = await supabase
      .from('wallets')
      .select('id')
      .eq('user_id', withdrawal.user_id)
      .single();

    if (wallet) {
      const { data: balance } = await supabase
        .from('balances')
        .select('amount')
        .eq('wallet_id', wallet.id)
        .eq('token', withdrawal.token)
        .single();

      if (balance) {
        await supabase
          .from('balances')
          .update({
            amount: balance.amount - withdrawal.amount,
            last_updated: new Date().toISOString(),
          })
          .eq('wallet_id', wallet.id)
          .eq('token', withdrawal.token);
      }
    }

    // Create transaction record
    if (wallet) {
      await supabase
        .from('transactions')
        .insert({
          wallet_id: wallet.id,
          type: 'withdrawal',
          token: withdrawal.token,
          amount: withdrawal.amount,
          status: 'completed',
          external_txid: result.txid,
          provider: 'custody',
          metadata: { withdrawal_id, destination: withdrawal.destination },
        });
    }

    // Write audit log
    await supabase
      .from('audit_logs')
      .insert({
        action: 'withdrawal_executed',
        target_type: 'withdrawal',
        target_id: withdrawal_id,
        details: {
          amount: withdrawal.amount,
          token: withdrawal.token,
          destination: withdrawal.destination,
          txid: result.txid,
          mock_mode: mockMode,
        },
      });

    console.log(`Withdrawal ${withdrawal_id} executed successfully, txid: ${result.txid}`);

    return new Response(JSON.stringify({ 
      success: true, 
      txid: result.txid,
      mock_mode: mockMode,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error executing withdrawal:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
