"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "../lib/types";

type ChatPanelProps = {
  messages: ChatMessage[];
  prompt: string;
  isSending: boolean;
  errorMessage: string | null;
  gatewayOfflineMessage: string | null;
  chatDisabled: boolean;
  onPromptChange: (value: string) => void;
  onSend: () => void;
  onRetryGateway: () => void;
};

export function ChatPanel(props: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [props.messages.length]);

  return (
    <section className="card mt-4 overflow-hidden">
      <div className="border-b border-red-400/10 px-6 py-4">
        <h2 className="m-0 text-lg font-bold tracking-tight">Chat</h2>
        <p className="m-0 mt-0.5 text-xs text-slate-500">Gateway-backed with conversation context.</p>
      </div>

      {props.gatewayOfflineMessage ? (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
            !
          </div>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-sm text-amber-200">{props.gatewayOfflineMessage}</p>
            <button
              className="mt-1.5 cursor-pointer rounded-md border-none bg-amber-500/20 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-500/30"
              onClick={props.onRetryGateway}
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto px-6 py-4">
        {props.messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`animate-fade-in flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                message.role === "assistant"
                  ? "rounded-bl-md border border-red-400/15 bg-red-500/10 text-slate-200"
                  : "rounded-br-md bg-slate-700/60 text-slate-100"
              }`}
            >
              {message.text}
            </div>
          </div>
        ))}
        {props.messages.length === 0 ? (
          <div className="py-8 text-center">
            <p className="m-0 text-sm text-slate-500">No messages yet. Start a conversation below.</p>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-red-400/10 px-4 py-3">
        <div className="flex gap-2">
          <textarea
            value={props.prompt}
            onChange={(event) => props.onPromptChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                props.onSend();
              }
            }}
            placeholder={props.chatDisabled ? "Agent is not available." : "Type a message..."}
            disabled={props.chatDisabled}
            rows={1}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-red-400/15 bg-black/30 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            onClick={props.onSend}
            disabled={props.isSending || props.chatDisabled}
            className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border-none bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-md shadow-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {props.isSending ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
        {props.errorMessage ? (
          <p className="mb-0 mt-2 text-xs text-red-400">{props.errorMessage}</p>
        ) : null}
      </div>
    </section>
  );
}
