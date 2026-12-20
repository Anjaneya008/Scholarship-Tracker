import { useEffect, useRef, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';

const SUGGESTIONS = [
  'Which scholarships match me?',
  "What's closing this week?",
  'What documents will I need?',
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [pending, setPending] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi! Ask me about scholarships, deadlines or eligibility. I answer using the scholarships tracked in this app.',
    },
  ]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  // Other pages can open the chat with a ready question ("Ask AI about this")
  useEffect(() => {
    const handler = (e) => {
      setOpen(true);
      setPending(String(e.detail || ''));
    };
    window.addEventListener('ask-assistant', handler);
    return () => window.removeEventListener('ask-assistant', handler);
  }, []);

  useEffect(() => {
    if (pending) {
      send(pending);
      setPending(null);
    }
  }, [pending]);

  const send = async (text) => {
    const question = text.trim().slice(0, 500);
    if (!question || sending) return;

    const history = messages
      .filter((m) => !m.error)
      .slice(1)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setSending(true);

    try {
      const res = await api.post('/chat', { message: question, history });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.data.reply, sources: res.data.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: getErrorMessage(err), error: true }]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  return (
    <>
      {open && (
        <div className="chat-panel">
          <div className="chat-header">
            <strong>🤖 Scholarship Assistant</strong>
            <button className="chat-close" onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
          </div>

          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role === 'user' ? 'bubble-user' : 'bubble-bot'} ${m.error ? 'bubble-error' : ''}`}>
                <div className="bubble-text">{m.content}</div>
                {m.sources && m.sources.length > 0 && (
                  <div className="bubble-sources">
                    {m.sources.map((s) => (
                      <a key={s.id} href={s.link} target="_blank" rel="noopener noreferrer">
                        🔗 {s.name}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 1 && (
              <div className="suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="chip chip-button" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {sending && <div className="bubble bubble-bot muted">Thinking...</div>}
            <div ref={bottomRef} />
          </div>

          <form className="chat-input" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about scholarships..."
              maxLength={500}
            />
            <button className="btn btn-primary btn-sm" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </div>
      )}

      <button className="chat-fab" onClick={() => setOpen((o) => !o)} aria-label="Open assistant">
        {open ? '✕' : '💬'}
      </button>
    </>
  );
}