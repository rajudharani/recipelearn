"use client";

import { useState } from "react";

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! 👋 Ask me anything... I'm your AI Cooking Assistant!" }
  ]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    try {
      console.log("Sending to API:", input);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }), 
      });

      const data = await response.json();
      console.log("API Response:", data);

      const aiMessage = { role: "assistant", content: data.reply };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("AI ERROR:", error);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error contacting AI server." },
      ]);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-yellow-500 text-black font-bold px-5 py-3 rounded-full shadow-xl hover:bg-yellow-400 transition-all animate-bounce"
      >
        🍳 Ask AI
      </button>

      {/* Popup Panel */}
      {isOpen && (
        <div className="fixed bottom-20 right-6 w-80 h-[450px] bg-white shadow-2xl rounded-xl border border-gray-200 flex flex-col">
          
          {/* Header */}
          <div className="p-4 bg-yellow-400 text-black font-bold flex justify-between items-center rounded-t-xl">
            <span>🍳 AI Cooking Assistant</span>
            <button onClick={() => setIsOpen(false)} className="text-black font-bold">✖</button>
          </div>

          {/* Message Box */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`p-2 rounded-lg text-sm ${
                  msg.role === "assistant"
                    ? "bg-gray-100 text-black"
                    : "bg-yellow-200 text-black ml-auto"
                } max-w-[85%]`}
              >
                {msg.content}
              </div>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 border-t flex">
            <input
              className="flex-1 border rounded-lg p-2 text-sm text-black"
              placeholder="Ask something..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              onClick={sendMessage}
              className="ml-2 bg-yellow-400 px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-300"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
}
