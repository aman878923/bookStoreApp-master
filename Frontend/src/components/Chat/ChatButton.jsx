import { useState } from "react";
import ChatInterface from "./ChatInterface";
import { useAuth } from "../../context/AuthProvider";

const ChatButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { authUser } = useAuth();

  if (!authUser) return null;

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Bookstore AI Assistant"
          title="Ask Bookstore AI Assistant"
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white shadow-xl hover:shadow-purple-500/40 hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center ring-4 ring-purple-500/20"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        </button>
      )}
      {isOpen && <ChatInterface onClose={() => setIsOpen(false)} />}
    </>
  );
};

export default ChatButton;
