"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { getAnalyticsConsent, shouldTrackPublicPath, trackAnalyticsAction } from "@/lib/analytics";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type InquiryType =
  | "GENERAL"
  | "PROJECT_DISCOVERY"
  | "TRAINING"
  | "PARTNERSHIP"
  | "SUPPORT";

const suggestions = [
  "What services do you offer?",
  "How does pricing work?",
  "How can I get a quote?",
];

function responseData(value: unknown): value is { reply?: string; error?: string } {
  return typeof value === "object" && value !== null;
}

function isInquiryType(value: string): value is InquiryType {
  return [
    "GENERAL",
    "PROJECT_DISCOVERY",
    "TRAINING",
    "PARTNERSHIP",
    "SUPPORT",
  ].includes(value);
}

export function SiteChatbot() {
  const pathname = usePathname();
  const [analyticsConsent, setAnalyticsConsentState] = useState<"unknown" | "accepted" | "rejected">("unknown");
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I can help with RoarInsightCorp services, training, project enquiries, and more. What would you like to know?",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [leadSent, setLeadSent] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isPublicPage = shouldTrackPublicPath(pathname ?? "");
  const canShowChatbot = isPublicPage && analyticsConsent !== "unknown";

  useEffect(() => {
    const syncConsent = () => setAnalyticsConsentState(getAnalyticsConsent());
    syncConsent();
    window.addEventListener("analytics-consent-change", syncConsent);
    return () => window.removeEventListener("analytics-consent-change", syncConsent);
  }, []);

  useEffect(() => {
    if (!canShowChatbot) setIsOpen(false);
  }, [canShowChatbot]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, showLeadForm]);

  async function sendMessage(value: string) {
    const content = value.trim();
    if (!content || isSending || content.length > 1200) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft("");
    setChatError("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-12).map(({ role, content: text }) => ({
            role,
            content: text,
          })),
        }),
      });
      const data: unknown = await response.json();
      const reply =
        responseData(data) && typeof data.reply === "string"
          ? data.reply
          : undefined;

      if (!response.ok) {
        const message =
          responseData(data) && typeof data.error === "string"
            ? data.error
            : "Your message could not be sent. Please try again.";
        throw new Error(message);
      }

      if (!reply) {
        throw new Error("The assistant returned an invalid response. Please try again.");
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (error) {
      setChatError(
        error instanceof Error
          ? error.message
          : "The assistant could not respond. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleChatKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(draft);
    }
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const rawTopic = String(formData.get("type") ?? "GENERAL");
    const topic = isInquiryType(rawTopic) ? rawTopic : "GENERAL";
    const message = String(formData.get("message") ?? "").trim();

    setIsSubmittingLead(true);
    setLeadError("");

    try {
      await apiRequest("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          type: topic,
          name,
          email,
          phone: String(formData.get("phone") ?? "").trim() || undefined,
          company: String(formData.get("company") ?? "").trim() || undefined,
          subject: `Website assistant enquiry — ${topic.replaceAll("_", " ").toLowerCase()}`,
          message,
        }),
      });
      trackAnalyticsAction("LEAD_SUBMITTED", { inquiryType: topic, form: "chat_assistant" });
      form.reset();
      setLeadSent(true);
    } catch (error) {
      setLeadError(
        error instanceof Error
          ? error.message
          : "Your enquiry could not be sent. Please try again.",
      );
    } finally {
      setIsSubmittingLead(false);
    }
  }

  return (
    canShowChatbot && <div className="site-chatbot">
      {isOpen && (
        <section
          id="site-chat-panel"
          className="site-chat-panel"
          role="dialog"
          aria-labelledby="site-chat-title"
        >
          <header className="site-chat-header">
            <div>
              <span className="site-chat-status" aria-hidden="true" />
              <div>
                <h2 id="site-chat-title">RoarInsight assistant</h2>
                <p>Business questions and project enquiries</p>
              </div>
            </div>
            <button
              className="site-chat-close"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              ×
            </button>
          </header>

          <div
            className="site-chat-messages"
            role="log"
            aria-live="polite"
            data-clarity-mask="true"
          >
            {messages.map((message) => (
              <div
                className={`site-chat-message site-chat-message-${message.role}`}
                key={message.id}
              >
                {message.content}
              </div>
            ))}
            {isSending && (
              <div className="site-chat-message site-chat-message-assistant" role="status">
                Thinking…
              </div>
            )}
            {chatError && (
              <p className="site-chat-error" role="alert">
                {chatError}
              </p>
            )}
            {messages.length === 1 && (
              <div className="site-chat-suggestions">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="site-chat-contact">
            <button
              className="site-chat-contact-toggle"
              type="button"
              onClick={() => {
                setShowLeadForm((visible) => !visible);
                setLeadError("");
              }}
            >
              {showLeadForm ? "Back to chat" : "Contact our team"}
            </button>
            {showLeadForm && (
              <div className="site-chat-lead" data-clarity-mask="true">
                {leadSent ? (
                  <p className="site-chat-success" role="status">
                    Thanks. Your enquiry has been sent to the RoarInsight team.
                  </p>
                ) : (
                  <form onSubmit={submitLead}>
                    <label>
                      Your name
                      <input name="name" autoComplete="name" required minLength={2} maxLength={120} />
                    </label>
                    <label>
                      Email
                      <input name="email" type="email" autoComplete="email" required maxLength={254} />
                    </label>
                    <label>
                      What is this about?
                      <select name="type" defaultValue="PROJECT_DISCOVERY">
                        <option value="PROJECT_DISCOVERY">A project</option>
                        <option value="TRAINING">Training</option>
                        <option value="PARTNERSHIP">Partnership</option>
                        <option value="SUPPORT">Existing customer support</option>
                        <option value="GENERAL">Something else</option>
                      </select>
                    </label>
                    <div className="site-chat-field-row">
                      <label>
                        Phone <span>(optional)</span>
                        <input name="phone" type="tel" autoComplete="tel" maxLength={40} />
                      </label>
                      <label>
                        Company <span>(optional)</span>
                        <input name="company" autoComplete="organization" maxLength={160} />
                      </label>
                    </div>
                    <label>
                      How can we help?
                      <textarea name="message" required minLength={10} maxLength={2000} rows={3} />
                    </label>
                    <p className="site-chat-privacy">
                      Your details and enquiry will be shared with our team so they can respond.
                    </p>
                    {leadError && (
                      <p className="site-chat-error" role="alert">
                        {leadError}
                      </p>
                    )}
                    <button
                      className="site-chat-send"
                      type="submit"
                      disabled={isSubmittingLead}
                    >
                      {isSubmittingLead ? "Sending…" : "Send enquiry"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {!showLeadForm && (
            <form
              className="site-chat-composer"
              data-clarity-mask="true"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(draft);
              }}
            >
              <label className="sr-only" htmlFor="site-chat-input">
                Message the RoarInsight assistant
              </label>
              <textarea
                id="site-chat-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleChatKeyDown}
                placeholder="Ask a question..."
                rows={1}
                maxLength={1200}
                disabled={isSending}
              />
              <button
                className="site-chat-send"
                type="submit"
                disabled={isSending || !draft.trim()}
                aria-label="Send message"
              >
                Send
              </button>
            </form>
          )}

          <p className="site-chat-disclaimer">
            Please don&apos;t share passwords, payment details, or verification codes.
            When AI replies are enabled, messages are processed by the configured AI provider.
          </p>
        </section>
      )}

      <button
        className="site-chat-launcher"
        type="button"
        onClick={() => {
          if (!isOpen) trackAnalyticsAction("CHAT_STARTED");
          setIsOpen((open) => !open);
        }}
        aria-expanded={isOpen}
        aria-controls="site-chat-panel"
      >
        <span aria-hidden="true">{isOpen ? "×" : "✦"}</span>
        {isOpen ? "Close chat" : "Ask us"}
      </button>
    </div>
  );
}
