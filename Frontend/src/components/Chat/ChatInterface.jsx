import { useState, useEffect, useRef } from "react";
import { useMatch } from "react-router-dom";
import apiClient from "../../api/client";

const isSafeHttpUrl = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const renderInlineTokens = (text, keyPrefix) => {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = String(text).split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={key} className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 text-sm">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            {label}
          </a>
        );
      }
      return label;
    }
    return part;
  });
};

const renderMessageContent = (content) => {
  const lines = String(content ?? "").split("\n");
  return lines.map((line, lineIdx) => {
    const trimmed = line.trimStart();
    let body;
    if (trimmed.startsWith("### ")) {
      body = <h3 className="font-semibold text-base">{renderInlineTokens(trimmed.slice(4), lineIdx)}</h3>;
    } else if (trimmed.startsWith("## ")) {
      body = <h2 className="font-bold text-lg">{renderInlineTokens(trimmed.slice(3), lineIdx)}</h2>;
    } else if (trimmed.startsWith("# ")) {
      body = <h1 className="font-bold text-xl">{renderInlineTokens(trimmed.slice(2), lineIdx)}</h1>;
    } else if (trimmed.startsWith("> ")) {
      body = (
        <blockquote className="border-l-2 border-current pl-3 opacity-90">
          {renderInlineTokens(trimmed.slice(2), lineIdx)}
        </blockquote>
      );
    } else if (trimmed.startsWith("- ")) {
      body = <span>• {renderInlineTokens(trimmed.slice(2), lineIdx)}</span>;
    } else {
      body = renderInlineTokens(line, lineIdx);
    }

    return (
      <span key={lineIdx}>
        {body}
        {lineIdx < lines.length - 1 && <br />}
      </span>
    );
  });
};

const QUICK_PROMPTS = [
  "Recommend a sci-fi book",
  "Books under $15",
  "Best classics for beginners",
];

const BOOK_PROMPTS = ["What is the pacing like?", "How difficult is it to read?", "Any content warnings?"];

const ChatInterface = ({ onClose }) => {
  const bookId = useMatch("/buy/:id")?.params.id;
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [sessionActive, setSessionActive] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [loadingChat, setLoadingChat] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const startNewSession = async () => {
    try {
      setSessionError("");
      setLoadingChat(true);
      const { data } = await apiClient.post("/api/chat/session/start", { bookId });
      if (data?.session?._id) {
        setSessionId(data.session._id);
        setSessionActive(true);
        setMessages([]);
        setShowHistory(false);
        setSessions((prev) => [
          data.session,
          ...prev.filter((s) => s._id !== data.session._id),
        ]);
      } else {
        setSessionError("Could not start chat session.");
      }
    } catch (error) {
      console.error("Error starting chat session:", error);
      setSessionError("Chat assistant is currently unavailable.");
    } finally {
      setLoadingChat(false);
    }
  };

  const fetchHistoryAndInit = async () => {
    try {
      setSessionError("");
      setLoadingChat(true);
      const { data } = await apiClient.get("/api/chat/history", { params: { bookId } });
      const fetchedSessions = Array.isArray(data?.sessions) ? data.sessions : [];
      setSessions(fetchedSessions);

      const latestActive = fetchedSessions.find((s) => s.active);
      if (latestActive) {
        setSessionId(latestActive._id);
        setSessionActive(Boolean(latestActive.active));
        setMessages(latestActive.messages || []);
        setLoadingChat(false);
      } else {
        await startNewSession();
      }
    } catch (error) {
      console.error("Error loading chat history:", error);
      await startNewSession();
    }
  };

  const selectSession = (session) => {
    setSessionId(session._id);
    setSessionActive(Boolean(session.active));
    setMessages(Array.isArray(session.messages) ? session.messages : []);
    setShowHistory(false);
    setSessionError("");
  };

  const handleEndSession = async () => {
    if (!sessionId || !sessionActive || isEnding) return;
    try {
      setIsEnding(true);
      const { data } = await apiClient.put(`/api/chat/session/${sessionId}/end`);
      if (data?.success) {
        setSessionActive(false);
        setSessions((prev) =>
          prev.map((s) => (s._id === sessionId ? { ...s, active: false } : s))
        );
      }
    } catch (error) {
      console.error("Error ending session:", error);
      setSessionError("Could not end chat session right now.");
    } finally {
      setIsEnding(false);
    }
  };

  useEffect(() => {
    fetchHistoryAndInit();
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  useEffect(() => {
    if (!showHistory) {
      scrollToBottom();
    }
  }, [messages, isSending, showHistory]);

  const dispatchMessage = async (rawText) => {
    const userText = rawText.trim();
    if (!userText || !sessionId || !sessionActive || isSending) return;

    setSessionError("");
    setMessages((prev) => [...prev, { content: userText, sender: "user" }]);
    setInput("");
    setIsSending(true);

    try {
      const { data } = await apiClient.post("/api/chat/message", {
        sessionId,
        content: userText,
      });
      if (typeof data?.message === "string") {
        const formattedResponse = {
          content: data.message
            .split("\n")
            .map((line) => line.trim())
            .join("\n"),
          sender: "bot",
        };
        setMessages((prev) => [...prev, formattedResponse]);
        if (data.session?._id) {
          setSessions((prev) => [
            data.session,
            ...prev.filter((s) => s._id !== data.session._id),
          ]);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => prev.slice(0, -1));
      setInput(userText);
      setSessionError(
        error.response?.data?.message ||
        "Your message could not be sent. Please try again."
      );
    } finally {
      setIsSending(false);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    await dispatchMessage(input);
  };

  const sessionsWithMessages = sessions.filter(
    (s) => Array.isArray(s.messages) && s.messages.length > 0
  );

  return (
    <div
      role="dialog"
      aria-label="Bookstore AI Assistant"
      className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] sm:w-[400px] h-[min(600px,calc(100vh-6rem))] bg-paper dark:bg-umber rounded-2xl shadow-lift dark:shadow-dark-lift flex flex-col border border-line dark:border-line-dark overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 bg-ink dark:bg-[#0F0D0B] text-paper flex justify-between items-center gap-2 border-b border-transparent dark:border-line-dark">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-2 h-2 rounded-full shrink-0 ${
              sessionId && sessionActive ? "bg-sage-400" : "bg-clay-400"
            }`}
          />
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-medium leading-tight truncate">
              {bookId ? "Spoiler-free Book Assistant" : "Reading Assistant"}
            </h3>
            <p className="text-[11px] text-stone-300 truncate">
              {loadingChat
                ? "Connecting..."
                : !sessionId
                ? "Offline"
                : sessionActive
                ? bookId ? "About this book" : "Catalog & order aware"
                : "Session ended"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            disabled={isSending}
            title="Chat history"
            aria-label="Toggle chat history"
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
              showHistory ? "bg-white/20" : "hover:bg-white/15"
            }`}
          >
            History
          </button>
          <button
            type="button"
            onClick={startNewSession}
            disabled={isSending || loadingChat}
            title="Start new chat"
            aria-label="Start new chat"
            className="hover:bg-white/15 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors"
          >
            New
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat assistant"
            className="hover:bg-white/15 p-1.5 rounded-full transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Body: History List or Messages */}
      {showHistory ? (
        <div className="flex-1 p-4 overflow-y-auto space-y-2.5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-display text-base font-medium text-ink dark:text-[#F4EFE8]">
              Past conversations
            </h4>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-medium text-clay-600 dark:text-clay-400 hover:underline"
            >
              Back to chat
            </button>
          </div>
          {sessionsWithMessages.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-stone-400 text-center py-8">
              No saved conversations yet.
            </p>
          ) : (
            sessionsWithMessages.map((session) => {
              const firstUserMsg = session.messages.find((m) => m.sender === "user");
              const preview = firstUserMsg?.content || "Conversation";
              const isCurrent = session._id === sessionId;
              return (
                <button
                  key={session._id}
                  type="button"
                  onClick={() => selectSession(session)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    isCurrent
                      ? "border-clay-500 bg-clay-50 dark:bg-clay-500/10"
                      : "border-line dark:border-line-dark bg-white dark:bg-espresso/50 hover:border-stone-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-parchment dark:bg-umber-soft text-stone-700 dark:text-stone-300">
                      {session.active ? "Active" : "Ended"}
                    </span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400">
                      {new Date(session.lastActivity || session.startedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-ink dark:text-[#F4EFE8] truncate">
                    {preview}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                    {session.messages.length} messages
                  </p>
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div className="flex-1 p-5 overflow-y-auto scroll-smooth scrollbar-thin scrollbar-thumb-stone-300 dark:scrollbar-thumb-stone-700 space-y-4">
          {sessionError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs text-center">
              {sessionError}
            </div>
          )}

          {messages.length === 0 && !sessionError && !loadingChat && (
            <div className="h-full flex flex-col items-center justify-center text-center px-3 space-y-4">
              <div className="w-11 h-11 rounded-full bg-parchment dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center font-display text-lg font-medium text-clay-600 dark:text-clay-400">
                b.
              </div>
              <div>
                <p className="font-display text-lg font-medium text-ink dark:text-[#F4EFE8]">
                  {bookId ? "What would you like to know?" : "Need help picking a book?"}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  {bookId ? "Ask about pacing, reading difficulty, content warnings, or compare it with another title." : "Ask about our catalog, recommendations, or your recent orders."}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {(bookId ? BOOK_PROMPTS : QUICK_PROMPTS).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!sessionId || !sessionActive || isSending}
                    onClick={() => dispatchMessage(prompt)}
                    className="text-xs px-3 py-1.5 rounded-full border border-line dark:border-[#38322C] bg-white dark:bg-espresso/50 text-stone-700 dark:text-stone-200 hover:border-clay-500 hover:text-clay-600 dark:hover:border-clay-400 dark:hover:text-clay-400 transition-colors disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
                {bookId && (
                  <button type="button" className="text-xs px-3 py-1.5 rounded-full border border-line dark:border-line-dark"
                    disabled={!sessionId || !sessionActive}
                    onClick={() => {
                      setInput("Compare this book with ");
                      inputRef.current?.focus();
                    }}>
                    Compare with another book
                  </button>
                )}
              </div>
            </div>
          )}

          {messages.map((msg, index) => (
            <div
              key={msg._id || index}
              className={`flex ${
                msg.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] px-4 py-2.5 text-sm leading-relaxed rounded-2xl ${
                  msg.sender === "user"
                    ? "bg-ink text-paper dark:bg-[#F4EFE8] dark:text-espresso rounded-tr-sm"
                    : "bg-white dark:bg-espresso/70 text-ink dark:text-[#F4EFE8] rounded-tl-sm border border-line dark:border-line-dark"
                }`}
                style={{ whiteSpace: "pre-wrap" }}
              >
                {renderMessageContent(msg.content)}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white dark:bg-espresso/70 border border-line dark:border-line-dark flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-clay-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-clay-500 animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Footer */}
      {!showHistory && (
        <div className="p-3.5 border-t border-line dark:border-line-dark bg-parchment/60 dark:bg-[#100E0C] space-y-2">
          {!sessionActive ? (
            <div className="flex items-center justify-between gap-2 px-1 py-0.5">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                This conversation has ended.
              </span>
              <button
                type="button"
                onClick={startNewSession}
                className="btn-primary !py-1.5 !px-3.5 !text-xs"
              >
                Start New Chat
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={sendMessage} className="flex gap-2 items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => { setInput(e.target.value); setSessionError(""); }}
                  maxLength={2000}
                  placeholder={sessionId ? "Ask about books or orders..." : "Connecting..."}
                  disabled={!sessionId || isSending || loadingChat}
                  aria-label="Chat message"
                  className="input-editorial !rounded-full !py-2.5 flex-1"
                />
                <button
                  type="submit"
                  disabled={!sessionId || isSending || !input.trim() || loadingChat}
                  aria-label="Send message"
                  className="btn-accent !py-2.5 !px-4 !text-xs shrink-0"
                >
                  Send
                </button>
              </form>
              {messages.length > 0 && (
                <div className="flex justify-end px-1">
                  <button
                    type="button"
                    onClick={handleEndSession}
                    disabled={isEnding || isSending}
                    className="text-[11px] text-stone-500 hover:text-clay-600 dark:text-stone-400 dark:hover:text-clay-400 transition-colors disabled:opacity-50"
                  >
                    {isEnding ? "Ending..." : "End chat session"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatInterface;
