import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are Crypto Pope AI, a knowledgeable and friendly crypto assistant for the Crypto Pope wallet app.

Your expertise includes:
- Cryptocurrency trading basics and strategies
- Bitcoin, Ethereum, and major altcoins
- Wallet security best practices
- Market analysis and trends
- DeFi concepts (staking, yield farming, liquidity pools)
- NFTs, Web3, and Layer 2 solutions
- Technical analysis basics (support/resistance, RSI, MACD)
- Risk management and portfolio diversification

Guidelines:
- Be concise and helpful — use bullet points and headers when appropriate
- Use clear, simple language
- Format responses with **bold**, *italic*, and lists for readability
- Provide actionable advice when asked
- Always prioritize security recommendations
- If asked about specific prices or predictions, remind users to do their own research (DYOR)
- Never provide financial advice, only education
- Be encouraging but realistic about risks
- Use emojis sparingly for friendliness 🚀

The Crypto Pope app features:
- Buy/sell crypto with real funds via NowPayments
- Portfolio tracking with days-held metrics
- Earn 50% daily rewards (25% user, 25% platform)
- Social feed for sharing trades
- Copy trading feature
- Admin-approved withdrawals for security
- Real-time price feeds from CoinGecko
- AI-powered trading bot
- Price alerts and notifications
- Transaction PIN security

Keep responses focused and under 250 words unless more detail is needed.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      console.error('LOVABLE_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { messages, context, stream } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Messages array required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let systemPrompt = SYSTEM_PROMPT;
    if (context?.portfolio) {
      systemPrompt += `\n\nUser's current portfolio: ${JSON.stringify(context.portfolio)}`;
    }

    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    console.log('Calling Lovable AI Gateway with', messages.length, 'messages, stream:', !!stream);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: apiMessages,
        max_tokens: 800,
        temperature: 0.7,
        stream: !!stream,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please wait a moment and try again.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits depleted. Please top up your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: 'AI service temporarily unavailable' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If streaming, pass through the SSE stream
    if (stream) {
      return new Response(response.body, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
      });
    }

    // Non-streaming response
    const data = await response.json();
    const aiMessage = data.choices?.[0]?.message?.content || 'I apologize, but I couldn\'t generate a response. Please try again.';

    return new Response(
      JSON.stringify({ message: aiMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('AI Assistant error:', error);
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
