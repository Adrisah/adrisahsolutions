import { useState, useRef, useEffect, type FormEvent } from 'react';
import { MessageSquare, Send, X, MessageCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { whatsappHref } from '../lib/format.ts';
import { BrandLogo } from './BrandMark.tsx';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface FloatingWidgetsProps {
  whatsappNumber: string;
  open: boolean;
  onToggle: (next: boolean) => void;
}

const QUICK_CHIPS = ['Our Services', 'How It Works', 'Speak to Us'];

export function FloatingWidgets({
  whatsappNumber,
  open,
  onToggle,
}: FloatingWidgetsProps) {
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Hello! 👋\nHow can I help you today?\n\nYou can ask about our services, submit a request or learn how to become a provider.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setError('');
    const history = messages;
    setMessages([...messages, { role: 'user', text: trimmed }]);
    setInput('');
    setBusy(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: history.slice(-8),
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Adrisah Assistant is unavailable right now. Please reach our team via WhatsApp.'
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <>
      {open && (
        <div
          className="fixed right-4 bottom-20 z-50 flex h-[430px] max-h-[74vh] w-[calc(100vw-2rem)] max-w-[330px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          role="dialog"
          aria-label="Adrisah Assistant chat"
        >
          <div className="flex items-center justify-between bg-[#002D72] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white p-0.5">
                <BrandLogo size={20} />
              </span>
              <p className="font-display text-sm font-bold">Adrisah Assistant</p>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Close Adrisah Assistant"
              className="rounded-lg p-1 text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#003580] text-white'
                      : 'border border-slate-200 bg-slate-50 text-[#062559]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500">
                  Thinking...
                </div>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            {messages.length === 1 && !busy && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_CHIPS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-full border border-[#003580]/40 bg-white px-3 py-1 text-[11px] font-semibold text-[#003580] hover:bg-[#f0f6fd]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-[#003580] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2B6CB0] text-white hover:bg-[#003580] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Bottom-Right Buttons */}
      <div className="fixed right-4 bottom-4 z-40 flex items-center gap-2">
        <a
          href={whatsappHref(
            whatsappNumber,
            'Hello Adrisah Solutions, I would like assistance with a service enquiry.'
          )}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex h-11 items-center gap-2 rounded-full border-2 border-white bg-[#009A44] px-4 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#007a35]"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Chat on WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => onToggle(!open)}
          aria-label={open ? 'Close Adrisah Assistant' : 'Open Adrisah Assistant'}
          className="flex h-11 items-center gap-2 rounded-full border-2 border-white bg-[#002D72] px-4 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#003580]"
        >
          {open ? <X className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
          <span>{open ? 'Close' : 'Assistant'}</span>
        </button>
      </div>
    </>
  );
}
