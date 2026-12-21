import { useState, useEffect, useRef } from "react";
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
  "Free programming books",
  "Best classics for beginners",
];

const ChatInterface = ({ onClose }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    startNewSession();
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const startNewSession = async () => {
    try {
      setSessionError("");
      const { data } = await apiClient.post("/api/chat/session/start");
      if (data?.session?._id) {
        setSessionId(data.session._id);
      } else {
        setSessionError("Could not start chat session.");
      }
    } catch (error) {
      console.error("Error starting chat session:", error);
      setSessionError("Chat assistant is currently unavailable.");
    }
  };

  const dispatchMessage = async (rawText) => {
    const userText = rawText.trim();
    if (!userText || !sessionId || isSending) return;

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
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          content: "Sorry, I couldn't process that right now. Please try again.",
          sender: "bot",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    await dispatchMessage(input);
  };

  return (
    <div
      role="dialog"
      aria-label="Bookstore AI Assistant"
      className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] sm:w-[400px] h-[min(580px,calc(100vh-6rem))] bg-white/95 dark:bg-slate-900/95 rounded-3xl shadow-2xl flex flex-col border border-slate-200 dark:border-slate-700 backdrop-blur-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white flex justify-between items-center shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse ring-4 ring-emerald-300/25"></div>
          <div>
            <h3 className="text-base font-bold leading-tight">
              Bookstore AI Assistant
            </h3>
            <p className="text-[11px] text-white/80">
              {sessionId ? "Online · Ready to help" : sessionError ? "Offline" : "Connecting..."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat assistant"
          className="hover:bg-white/20 p-2 rounded-full transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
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

      {/* Messages Container */}
      <div className="flex-1 p-5 overflow-y-auto scroll-smooth scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 space-y-4">
        {sessionError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs text-center">
            {sessionError}
          </div>
        )}

        {messages.length === 0 && !sessionError && (
          <div className="h-full flex flex-col items-center justify-center text-center px-3 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/20 dark:to-purple-500/20 flex items-center justify-center text-pink-500 text-xl font-bold">
              AI
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-white text-sm">
                Need help picking your next read?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Ask for recommendations, genres, or bookstore info.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!sessionId || isSending}
                  onClick={() => dispatchMessage(prompt)}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-pink-400 hover:text-pink-500 transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed rounded-2xl shadow-sm ${
                msg.sender === "user"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-tr-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm border border-slate-200/70 dark:border-slate-700"
              }`}
              style={{ whiteSpace: "pre-wrap" }}
            >
              {renderMessageContent(msg.content)}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-pink-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={sendMessage}
        className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90"
      >
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={sessionId ? "Ask anything about books..." : "Connecting..."}
            disabled={!sessionId || isSending}
            aria-label="Chat message"
            className="flex-1 bg-white dark:bg-slate-800 rounded-full px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-800 dark:text-white placeholder-slate-400 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!sessionId || isSending || !input.trim()}
            aria-label="Send message"
            className="px-4 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full text-sm font-medium hover:opacity-95 transition-opacity flex items-center gap-1.5 shadow disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Send</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatInterface;
