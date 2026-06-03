"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2 } from "lucide-react";
import type { Message } from "@/lib/types";

interface ChatPanelProps {
  title: string;
  icon: React.ReactNode;
  messages: Message[];
  onSendMessage: (message: string) => Promise<void>;
  disabled?: boolean;
  disabledReason?: string;
  accentColor: string;
  accentGlow: string;
}

export default function ChatPanel({
  title,
  icon,
  messages,
  onSendMessage,
  disabled = false,
  disabledReason,
  accentColor,
  accentGlow,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isScrolledToBottomRef = useRef(true);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // 下から50px以内なら一番下とみなす
    isScrolledToBottomRef.current = scrollHeight - scrollTop - clientHeight < 50;
  };

  // 新規メッセージで自動スクロール
  useEffect(() => {
    if (isScrolledToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending || disabled) return;

    const msg = input.trim();
    setInput("");
    setSending(true);

    // ユーザー自身が送信したときは強制的に一番下へスクロールする
    isScrolledToBottomRef.current = true;
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 10);

    try {
      await onSendMessage(msg);
    } catch (error) {
      console.error("送信エラー:", error);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="chat-panel flex flex-col h-full">
      {/* ヘッダー */}
      <div
        className="chat-panel-header flex items-center gap-2 px-4 py-3"
        style={{ borderColor: accentColor }}
      >
        <span className="chat-icon" style={{ color: accentColor }}>
          {icon}
        </span>
        <h2 className="text-sm font-bold tracking-wide uppercase" style={{ color: accentColor }}>
          {title}
        </h2>
      </div>

      {/* メッセージエリア */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="chat-messages flex-1 overflow-y-auto px-4 py-3 space-y-3"
      >
        {messages.length === 0 && (
          <div className="text-center text-zinc-500 text-sm py-8">
            まだメッセージがありません
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.messageId}
            className={`chat-bubble ${msg.type === "player"
              ? "chat-bubble-player"
              : msg.type === "system"
                ? "chat-bubble-system"
                : "chat-bubble-ai"
              }`}
          >
            {msg.type === "system" ? (
              <div
                className="system-message text-center py-3 px-4 rounded-xl text-sm font-medium"
                style={{
                  background: `linear-gradient(135deg, ${accentColor}22, ${accentColor}11)`,
                  border: `1px solid ${accentColor}44`,
                  color: accentColor,
                }}
              >
                {msg.text}
              </div>
            ) : (
              <div
                className={`flex flex-col ${msg.type === "player" ? "items-end" : "items-start"}`}
              >
                <span className="text-[10px] text-zinc-500 mb-1 px-1">
                  {msg.senderName}
                </span>
                <div
                  className={`bubble-content px-4 py-2.5 rounded-2xl max-w-[85%] text-sm leading-relaxed ${msg.type === "player"
                    ? "bg-zinc-700/80 text-zinc-100"
                    : ""
                    }`}
                  style={
                    msg.type === "ai"
                      ? {
                        background: `linear-gradient(135deg, ${accentColor}33, ${accentColor}18)`,
                        border: `1px solid ${accentColor}44`,
                        boxShadow: `0 0 20px ${accentGlow}`,
                        color: "#e4e4e7",
                      }
                      : undefined
                  }
                >
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 入力エリア */}
      <form onSubmit={handleSubmit} className="chat-input-area px-4 py-3">
        <div className="chat-input-wrapper flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              disabled
                ? disabledReason || "送信できません"
                : "メッセージを入力..."
            }
            disabled={disabled || sending}
            className="chat-input flex-1"
            maxLength={200}
          />
          <button
            type="submit"
            disabled={!input.trim() || sending || disabled}
            className="chat-send-btn"
            style={
              input.trim() && !sending && !disabled
                ? {
                  background: accentColor,
                  boxShadow: `0 0 16px ${accentGlow}`,
                }
                : undefined
            }
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
