import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ChatResponse {
  content: string;
  quickReplies?: string[];
  intent?: string;
  confidence?: number;
}

export function useChatService() {
  const [isLoading, setIsLoading] = useState(false);

  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const sendMessage = async (message: string, sessionId: string): Promise<ChatResponse> => {
    setIsLoading(true);
    
    try {
      // Save user message to database
      const { error: saveError } = await supabase
        .from('chat_messages' as any)
        .insert({
          user_id: (await supabase.auth.getUser()).data.user?.id,
          message: message,
          created_at: new Date().toISOString(),
        });

      if (saveError) {
        console.error('Error saving message:', saveError);
      }

      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: {
          messages: [{ role: 'user', content: message }],
          stream: false,
        },
      });
      if (error) throw error;
      const response: ChatResponse = {
        content: data?.message || 'I could not generate a response right now.',
        intent: 'crypto_assistance',
        confidence: 1,
      };

      // Save bot response to database
      const { error: saveResponseError } = await supabase
        .from('chat_messages' as any)
        .insert({
          user_id: (await supabase.auth.getUser()).data.user?.id,
          message: message,
          response: response.content,
          intent: response.intent,
          confidence: response.confidence,
          created_at: new Date().toISOString(),
        });

      if (saveResponseError) {
        console.error('Error saving response:', saveResponseError);
      }

      return response;
    } catch (error) {
      console.error('Chat service error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    sendMessage,
    generateSessionId,
    isLoading
  };
}