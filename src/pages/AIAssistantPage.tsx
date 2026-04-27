import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, Sparkles, RefreshCw, Square, Trash2, MessageSquare, Plus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAIChat } from '@/hooks/useAIChat';

const quickActions = ['Analyze BTC today', 'Explain my portfolio risk', 'Best wallet security steps', 'How does Earn work?'];

export function AIAssistantPage() {
  const { messages, isStreaming, error, sendMessage, stopStreaming, clearChat } = useAIChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    sendMessage(input);
    setInput('');
  };

  const history = messages.filter((m) => m.role === 'user').slice(-6).reverse();

  return (
    <div className="flex min-h-screen flex-col bg-background bg-atmosphere bg-grid">
      <TopBar title="AI Assistant" showBack rightContent={<span className="beta-badge">Beta</span>} />

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 py-4 pb-36 md:grid-cols-[280px_1fr] md:pb-24">
        <aside className="hidden md:block space-y-3">
          <button onClick={clearChat} className="premium-panel flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold shadow-button">
            <Plus className="h-4 w-4" /> New chat
          </button>
          <div className="premium-panel rounded-2xl p-3">
            <p className="section-label mb-3">History</p>
            <div className="space-y-1">
              {history.length ? history.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" /><span className="truncate">{m.content}</span>
                </div>
              )) : <p className="px-3 py-6 text-center text-sm text-muted-foreground">No chats yet</p>}
            </div>
          </div>
        </aside>

        <main className="premium-panel flex min-h-[calc(100dvh-180px)] flex-col overflow-hidden rounded-[28px]">
          <div className="border-b border-border/40 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background shadow-button"><Bot className="h-5 w-5" /></div>
              <div>
                <h1 className="font-display text-lg font-semibold">Crypto Pope AI</h1>
                <p className="text-xs text-muted-foreground">Market help, wallet guidance, and platform support</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div key={message.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn('flex max-w-[88%] gap-3', message.role === 'user' && 'flex-row-reverse')}>
                    {message.role === 'assistant' && <div className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-secondary"><Bot className="h-4 w-4" /></div>}
                    <div className={cn('px-4 py-3 text-[15px] leading-relaxed shadow-card', message.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai')}>
                      {message.role === 'assistant' ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-strong:text-foreground prose-code:text-foreground">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      ) : <p className="whitespace-pre-line">{message.content}</p>}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary"><Bot className="h-4 w-4" /></div><div className="chat-bubble-ai px-4 py-3"><div className="flex gap-1.5"><span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" /><span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" /><span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" /></div></div></div>
            )}
            {error && <button onClick={() => sendMessage(history[0]?.content || 'Retry')} className="mx-auto flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-2 text-sm text-destructive"><RefreshCw className="h-4 w-4" />Retry</button>}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-border/40 bg-background/75 p-3 backdrop-blur-xl">
            {messages.length < 3 && <div className="mb-3 flex gap-2 overflow-x-auto scrollbar-hide">{quickActions.map((a) => <button key={a} onClick={() => sendMessage(a)} className="min-w-max rounded-full border border-border/50 bg-secondary px-3 py-2 text-xs font-semibold text-muted-foreground">{a}</button>)}</div>}
            <div className="flex items-end gap-2">
              <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} placeholder="Message Crypto Pope AI…" rows={1} className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border border-border/50 bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring" disabled={isStreaming} />
              {isStreaming ? <Button onClick={stopStreaming} variant="outline" className="h-12 w-12 rounded-2xl p-0"><Square className="h-4 w-4" /></Button> : <Button onClick={handleSend} disabled={!input.trim()} className="h-12 w-12 rounded-2xl p-0 shadow-button"><Send className="h-5 w-5" /></Button>}
              <Button onClick={clearChat} variant="outline" className="hidden h-12 w-12 rounded-2xl p-0 sm:inline-flex"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </main>
      </div>
      <SecondaryNav />
    </div>
  );
}
