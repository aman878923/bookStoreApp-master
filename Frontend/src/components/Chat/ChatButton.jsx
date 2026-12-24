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
          title="Ask Reading Assistant"
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-ink text-paper dark:bg-[#F4EFE8] dark:text-espresso hover:bg-clay-500 dark:hover:bg-clay-400 shadow-lift hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center border border-transparent"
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
              strokeWidth={1.8}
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
