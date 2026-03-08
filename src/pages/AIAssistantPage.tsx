import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, Sparkles, RefreshCw, Square, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAIChat } from '@/hooks/useAIChat';

const quickActions = [
  "How do I buy Bitcoin?",
  "What are trading fees?",
  "How secure is my wallet?",
  "Explain DeFi to me",
  "What's the Earn feature?",
  "How does copy trading work?",
];

export function AIAssistantPage() {
  const { messages, isStreaming, error, sendMessage, stopStreaming, clearChat } = useAIChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    sendMessage(input);
    setInput('');
  };

  const handleQuickAction = (action: string) => {
    if (isStreaming) return;
    sendMessage(action);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar
        title="AI Assistant"
        showBack
        rightContent={
          <div className="flex items-center gap-2">
            <button onClick={clearChat} className="p-2 rounded-lg hover:bg-secondary transition-colors">
              <Trash2 className="w-4 h-4 text-muted-foreground" />
            </button>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span className="text-xs text-accent font-medium">AI</span>
            </div>
          </div>
        }
      />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-40">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex", message.role === 'user' ? "justify-end" : "justify-start")}
            >
              <div className={cn(
                "max-w-[85%] flex gap-2.5",
                message.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}>
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-accent" />
                  </div>
                )}

                <div className={cn(
                  "px-4 py-3",
                  message.role === 'user' ? "chat-bubble-user" : "chat-bubble-ai"
                )}>
                  {message.role === 'assistant' ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none text-[15px] leading-relaxed
                      prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5
                      prose-headings:mt-3 prose-headings:mb-1.5 prose-headings:text-foreground
                      prose-strong:text-foreground prose-code:text-accent prose-code:bg-accent/10 
                      prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:text-sm
                      prose-a:text-accent prose-a:no-underline hover:prose-a:underline">
                      <ReactMarkdown>{message.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-[15px] leading-relaxed whitespace-pre-line">{message.content}</p>
                  )}
                  <p className="text-xs mt-2 opacity-50">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Streaming indicator */}
        {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
              <Bot className="w-4 h-4 text-accent" />
            </div>
            <div className="chat-bubble-ai px-4 py-3">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground typing-dot" />
              </div>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center">
            <button
              onClick={() => {
                const lastUser = [...messages].reverse().find(m => m.role === 'user');
                if (lastUser) sendMessage(lastUser.content);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive/10 text-destructive text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="fixed bottom-20 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border/50 pb-safe z-30">
        {messages.length < 3 && (
          <div className="px-4 pt-3 pb-2">
            <p className="text-xs text-muted-foreground mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action) => (
                <button
                  key={action}
                  onClick={() => handleQuickAction(action)}
                  className="px-3 py-2 rounded-lg bg-secondary text-sm hover:bg-secondary/80 transition-colors"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="px-4 py-3">
          <div className="flex items-center gap-3 max-w-lg mx-auto">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything about crypto..."
              className="flex-1 h-12 px-4 rounded-xl bg-secondary border border-border/50 text-base focus:outline-none focus:ring-2 focus:ring-accent/50"
              disabled={isStreaming}
            />
            {isStreaming ? (
              <Button onClick={stopStreaming} variant="outline" className="w-12 h-12 rounded-xl p-0">
                <Square className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleSend} disabled={!input.trim()} className="w-12 h-12 rounded-xl btn-accent p-0">
                <Send className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <SecondaryNav />
    </div>
  );
}
