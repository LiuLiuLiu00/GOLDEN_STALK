import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertCircle, Loader2, Send, Sparkles } from 'lucide-react';
import * as conciergeApi from '@/api/concierge';
import { getApiErrorMessage } from '@/lib/api-error';
import { trackEvent } from '@/lib/analytics';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { ConciergeMessage } from '@shared/api.interface';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const WELCOME_MESSAGE =
  'Welcome to Golden Stalk. I can help with the craft behind mai gan hua, choosing a piece for your wall, shipping, care, or a bespoke commission. What would you like to know?';

const INITIAL_SUGGESTIONS: string[] = [
  'How is it made?',
  'Do you ship worldwide?',
  'How do I care for my piece?',
];

const MAX_HISTORY = 10;
const MAX_MESSAGE_LENGTH = 600;
const MAX_SUGGESTIONS = 4;

const ConciergeWidget: React.FC = () => {
  const reduceMotion = useReducedMotion() ?? false;

  const [open, setOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', content: WELCOME_MESSAGE },
  ]);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);
  const [input, setInput] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const idRef = useRef<number>(0);
  const sendingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }, [messages, isSending, open, reduceMotion]);

  const handleSend = async (rawText: string): Promise<void> => {
    const text = rawText.trim();
    if (!text || sendingRef.current) return;

    const history: ConciergeMessage[] = messages
      .filter((item) => !item.isError)
      .map((item) => ({ role: item.role, content: item.content }))
      .slice(-MAX_HISTORY);

    sendingRef.current = true;
    setIsSending(true);
    idRef.current += 1;
    setMessages((previous) => [
      ...previous,
      { id: `message-${idRef.current}`, role: 'user', content: text },
    ]);
    setInput('');

    try {
      const response = await conciergeApi.chat({ message: text, history });
      idRef.current += 1;
      setMessages((previous) => [
        ...previous,
        { id: `message-${idRef.current}`, role: 'assistant', content: response.reply },
      ]);
      const nextSuggestions = response.suggestions
        .filter((item) => item.trim().length > 0)
        .slice(0, MAX_SUGGESTIONS);
      setSuggestions(nextSuggestions);
    } catch (caught) {
      const errorText = getApiErrorMessage(
        caught,
        'The concierge is unavailable right now. Please try again.',
      );
      idRef.current += 1;
      setMessages((previous) => [
        ...previous,
        { id: `message-${idRef.current}`, role: 'assistant', content: errorText, isError: true },
      ]);
      setInput((current) => (current.trim().length > 0 ? current : text));
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    void handleSend(input);
  };

  const canSend = !isSending && input.trim().length > 0;

  return (
    <>
      <Button
        type="button"
        onClick={() => {
          setOpen(true);
          void trackEvent('concierge_open', { pagePath: window.location.pathname });
        }}
        aria-label="Open Atelier Concierge"
        className="fixed bottom-5 right-4 z-40 h-12 rounded-full px-4 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:right-5 sm:px-5"
      >
        <Sparkles className="size-4" aria-hidden="true" />
        <span className="hidden text-[13px] font-medium tracking-[0.02em] sm:inline">
          Atelier Concierge
        </span>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="flex h-full w-full flex-col gap-0 border-l border-border bg-background p-0 sm:max-w-[440px] [&>button]:right-5 [&>button]:top-5 [&>button]:text-gallery-foreground [&>button]:opacity-80 [&>button]:hover:opacity-100"
        >
          <SheetHeader className="gap-0 bg-gallery p-0 text-left">
            <div className="border-b border-gallery-foreground/10 px-5 py-5 pr-14 sm:px-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-wheat">
                GOLDEN STALK
              </p>
              <SheetTitle className="font-display mt-1.5 text-xl font-medium text-gallery-foreground">
                Atelier Concierge
              </SheetTitle>
              <SheetDescription className="mt-1.5 flex items-center gap-2 text-[12px] text-gallery-foreground/70">
                <span className="relative flex size-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-status-delivered opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-status-delivered" />
                </span>
                Here to help with the craft &amp; your order
              </SheetDescription>
            </div>
          </SheetHeader>

          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="Conversation with Atelier Concierge"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs',
                    message.role === 'user'
                      ? 'rounded-tr-sm bg-primary text-primary-foreground'
                      : message.isError
                        ? 'rounded-tl-sm border border-destructive/40 bg-destructive/5 text-foreground'
                        : 'rounded-tl-sm border border-border bg-card text-card-foreground',
                  )}
                >
                  {message.isError ? (
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      Not delivered
                    </span>
                  ) : null}
                  {message.content}
                </div>
              </div>
            ))}

            {isSending ? (
              <div className="flex justify-start">
                <div
                  role="status"
                  aria-label="Concierge is typing"
                  className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 shadow-xs"
                >
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </div>
              </div>
            ) : null}

            {!isSending && suggestions.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleSend(suggestion)}
                    className="h-auto rounded-full bg-card px-3 py-1.5 text-[12px] font-normal whitespace-normal text-foreground"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="border-t border-border bg-card px-4 pb-4 pt-3 sm:px-6">
            <div className="flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about the craft, a work, or your order…"
                aria-label="Message the concierge"
                rows={2}
                maxLength={MAX_MESSAGE_LENGTH}
                className="max-h-32 min-h-[52px] flex-1 resize-none bg-background text-[13px]"
              />
              <Button
                type="button"
                size="icon"
                onClick={() => void handleSend(input)}
                disabled={!canSend}
                aria-label="Send message"
                className="size-10 shrink-0 rounded-full"
              >
                {isSending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Replies are curated by the atelier; for urgent order issues email
              hello@goldenstalk.art.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default ConciergeWidget;
