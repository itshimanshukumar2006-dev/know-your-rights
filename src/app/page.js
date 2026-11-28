
"use client";

import { useEffect, useState } from "react";
import {
  Scale,
  ShieldCheck,
  BriefcaseBusiness,
  House,
  HeartHandshake,
  Monitor,
  GraduationCap,
  ArrowRight,
  Send,
  Mic,
  Paperclip,
  Menu,
  MessageCircle,
  FileText,
  Users,
  Lock,
  Sparkles,
  Search,
  Clock3,
  AlertCircle,
  RotateCcw,
} from "lucide-react";

import {
  createConversation,
  saveMessage,
  getConversations,
  getConversation,
  askAssistant,
} from "@/lib/api";

const categories = [
  {
    name: "Women's Rights",
    icon: HeartHandshake,
    desc: "Safety, equality and legal protection.",
  },
  {
    name: "Employment Rights",
    icon: BriefcaseBusiness,
    desc: "Salary, workplace and labour laws.",
  },
  {
    name: "Property Rights",
    icon: House,
    desc: "Land, ownership and property disputes.",
  },
  {
    name: "Consumer Rights",
    icon: ShieldCheck,
    desc: "Fraud, refunds and unfair practices.",
  },
  {
    name: "Cybercrime",
    icon: Monitor,
    desc: "Online fraud and digital safety.",
  },
  {
    name: "Student Rights",
    icon: GraduationCap,
    desc: "Education and student protection.",
  },
];

const steps = [
  {
    number: "01",
    icon: MessageCircle,
    title: "Tell your story",
    desc: "Explain what happened in simple everyday language.",
  },
  {
    number: "02",
    icon: Scale,
    title: "Understand your rights",
    desc: "Discover potentially relevant laws and legal protections.",
  },
  {
    number: "03",
    icon: FileText,
    title: "Get action steps",
    desc: "Understand possible next steps and evidence to preserve.",
  },
  {
    number: "04",
    icon: Users,
    title: "Find legal help",
    desc: "Explore relevant advocates when professional help is needed.",
  },
];

const initialMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hello! I'm your Know Your Rights assistant. Tell me what happened, in your own words. You don't need to know legal terminology. I'll help you understand the legal questions involved and possible next steps.",
};

export default function Home() {
  const [problem, setProblem] = useState("");
  const [messages, setMessages] = useState([initialMessage]);
  const [isTyping, setIsTyping] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Restore the latest saved conversation.
  useEffect(() => {
    let cancelled = false;

    async function loadPreviousConversation() {
      try {
        const conversations = await getConversations();

        if (!conversations.length || cancelled) {
          return;
        }

        const latestConversation = conversations[0];

        const result = await getConversation(latestConversation.id);

        if (cancelled) return;

        const conversation = result.conversation;
        const savedMessages =
          result.messages ||
          conversation?.messages ||
          [];

        setConversationId(latestConversation.id);

        if (conversation?.language) {
          setLanguage(conversation.language);
        }

        if (savedMessages.length > 0) {
          setMessages(
            savedMessages.map((message) => ({
              id: message.id,
              role: message.role,
              text: message.content,
            }))
          );
        }
      } catch (error) {
        console.error("Conversation history error:", error);
      } finally {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      }
    }

    loadPreviousConversation();

    return () => {
      cancelled = true;
    };
  }, []);

  // Submit a legal question.
  async function handleSubmit(e) {
    e.preventDefault();

    const question = problem.trim();

    if (!question || isTyping || isLoadingHistory) return;

    setProblem("");
    setIsTyping(true);
    setErrorMessage("");

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: question,
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    try {
      let activeConversationId = conversationId;

      // Create a new database conversation if required.
      if (!activeConversationId) {
        const conversation = await createConversation(
          question.slice(0, 60),
          language
        );

        activeConversationId = conversation.id;

        setConversationId(activeConversationId);
      }

      // Save the user's question.
      await saveMessage(activeConversationId, question);

      // Ask the AI backend.
      const aiMessage = await askAssistant(
        activeConversationId,
        question,
        language
      );

      // Display the saved AI response.
      setMessages((previous) => [
        ...previous,
        {
          id: aiMessage.id || `assistant-${Date.now()}`,
          role: "assistant",
          text: aiMessage.content,
        },
      ]);
    } catch (error) {
      console.error("Assistant request failed:", error);

      setErrorMessage(error.message);

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text:
            "I'm sorry, I couldn't generate your response right now. Your question may already have been saved. Please check the backend connection and API billing, then try again.",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  // Start a new conversation.
  function resetChat() {
    if (isTyping) return;

    setMessages([
      {
        ...initialMessage,
        id: `welcome-${Date.now()}`,
      },
    ]);

    setProblem("");
    setConversationId(null);
    setErrorMessage("");
  }

  return (
    <main className="site">

      {/* NAVIGATION */}

      <nav className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">
            <Scale size={23} />
          </span>

          <span>
            know<span className="brand-light">your</span>rights
          </span>
        </a>

        <div className={`nav-links ${mobileMenu ? "nav-open" : ""}`}>
          <a href="#home" onClick={() => setMobileMenu(false)}>
            Home
          </a>

          <a href="#categories" onClick={() => setMobileMenu(false)}>
            Explore Rights
          </a>

          <a href="#how-it-works" onClick={() => setMobileMenu(false)}>
            How It Works
          </a>

          <a href="#advocates" onClick={() => setMobileMenu(false)}>
            Find Advocates
          </a>
        </div>

        <div className="nav-actions">
          <a href="#chatbot" className="nav-cta">
            Ask AI <ArrowRight size={15} />
          </a>

          <button
            className="menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            <Menu size={23} />
          </button>
        </div>
      </nav>

      {/* HERO */}

      <section className="hero" id="home">
        <div className="hero-content">

          <div className="eyebrow">
            <span className="live-dot" />
            LEGAL AWARENESS, REIMAGINED
          </div>

          <h1>
            Know your rights.
            <br />
            <span>Stand for yourself.</span>
          </h1>

          <p className="hero-description">
            Something happened to you? Tell us your story.
            Understand your legal rights, discover your options
            and know what steps you can take.
          </p>

          <div className="hero-buttons">
            <a href="#chatbot" className="primary-button">
              <MessageCircle size={17} />
              Talk to AI Assistant
              <ArrowRight size={16} />
            </a>

            <a href="#categories" className="secondary-button">
              Explore your rights
            </a>
          </div>

          <div className="hero-trust">
            <ShieldCheck size={17} />
            Accessible legal information for everyone in India
          </div>
        </div>

        {/* HERO CHAT PREVIEW */}

        <div className="hero-visual">
          <div className="visual-card">

            <div className="visual-top">
              <div className="visual-logo">
                <Scale size={20} />
              </div>

              <span>LEGAL AI ASSISTANT</span>
              <span className="online-status">● AI PREVIEW</span>
            </div>

            <div className="visual-message">
              <span className="message-label">YOU</span>
              My employer hasn't paid my salary for two months.
              What can I do?
            </div>

            <div className="ai-response">
              <div className="ai-heading">
                <Sparkles size={17} />
                Understanding your situation
              </div>

              <p>
                Let's understand the employment laws and possible
                remedies that may apply to your situation.
              </p>

              <div className="response-item">
                <ShieldCheck size={17} />
                <span>Potential employment rights</span>
              </div>

              <div className="response-item">
                <FileText size={17} />
                <span>Evidence you should preserve</span>
              </div>

              <div className="response-item">
                <Scale size={17} />
                <span>Possible legal next steps</span>
              </div>
            </div>

            <div className="visual-footer">
              <span>Illustrative interface preview</span>
              <span>KNOW YOUR RIGHTS</span>
            </div>
          </div>

          <div className="floating-card floating-one">
            <ShieldCheck size={19} />
            <div>
              <strong>Your rights matter</strong>
              <small>Know your protections</small>
            </div>
          </div>

          <div className="floating-card floating-two">
            <Scale size={19} />
            <div>
              <strong>Legal clarity</strong>
              <small>Understand the law</small>
            </div>
          </div>
        </div>
      </section>

      {/* CHATBOT */}

      <section className="chat-section" id="chatbot">

        <div className="section-heading">
          <span className="section-tag">YOUR PERSONAL LEGAL GUIDE</span>

          <h2>
            Let's understand <span>your situation.</span>
          </h2>

          <p>
            Tell us what happened. You don't need legal knowledge.
            Just explain it naturally.
          </p>
        </div>

        <div className="chat-workspace">

          {/* CHAT HEADER */}

          <div className="chat-header">
            <div className="chat-profile">
              <div className="assistant-avatar">
                <Scale size={23} />
              </div>

              <div>
                <strong>Legal Rights Assistant</strong>
                <small>Know Your Rights · India</small>
              </div>
            </div>

            <div className="chat-header-actions">
              <span className="demo-status">
                <span className="status-dot" />
                {isLoadingHistory ? "LOADING" : "AI ASSISTANT"}
              </span>

              <button
                type="button"
                className="reset-chat"
                onClick={resetChat}
                disabled={isTyping}
                title="New conversation"
              >
                <RotateCcw size={15} />
                <span>New chat</span>
              </button>
            </div>
          </div>

          {/* CONVERSATION */}

          <div className="chat-conversation">

            <div className="conversation-date">
              YOUR LEGAL ASSISTANCE SESSION
            </div>

            {messages.map((message) => (
              <div
                key={message.id}
                className={`message-row ${message.role}`}
              >
                {message.role === "assistant" && (
                  <div className="message-avatar">
                    <Scale size={17} />
                  </div>
                )}

                <div className="message-content">
                  <span className="message-sender">
                    {message.role === "assistant"
                      ? "LEGAL ASSISTANT"
                      : "YOU"}
                  </span>

                  <div className="message-bubble">
                    {message.text}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="message-row assistant">
                <div className="message-avatar">
                  <Scale size={17} />
                </div>

                <div className="message-content">
                  <span className="message-sender">
                    LEGAL ASSISTANT
                  </span>

                  <div className="typing-bubble">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* ANALYSIS PROCESS */}

          <div className="analysis-panel">

            <div className="analysis-heading">
              <div>
                <span className="section-tag">
                  HOW YOUR CASE WILL BE REVIEWED
                </span>

                <h3>Legal analysis process</h3>
              </div>

              <Sparkles size={20} />
            </div>

            <div className="analysis-grid">

              <div className="analysis-item">
                <div className="analysis-icon">
                  <Search size={19} />
                </div>

                <div>
                  <strong>Understand the facts</strong>
                  <small>
                    Identify what happened and what details are missing.
                  </small>
                </div>

                <Clock3 size={15} className="pending-icon" />
              </div>

              <div className="analysis-item">
                <div className="analysis-icon">
                  <Scale size={19} />
                </div>

                <div>
                  <strong>Identify applicable laws</strong>
                  <small>
                    Check potentially relevant rights and legal provisions.
                  </small>
                </div>

                <Clock3 size={15} className="pending-icon" />
              </div>

              <div className="analysis-item">
                <div className="analysis-icon">
                  <FileText size={19} />
                </div>

                <div>
                  <strong>Recommend next steps</strong>
                  <small>
                    Evidence, complaint procedures and practical options.
                  </small>
                </div>

                <Clock3 size={15} className="pending-icon" />
              </div>

              <div className="analysis-item">
                <div className="analysis-icon">
                  <Users size={19} />
                </div>

                <div>
                  <strong>Find legal assistance</strong>
                  <small>
                    Explore relevant advocates when professional help is needed.
                  </small>
                </div>

                <Clock3 size={15} className="pending-icon" />
              </div>

            </div>

            <div className="analysis-disclaimer">
              <AlertCircle size={15} />

              <span>
                AI responses currently provide general legal information.
                Official legal-source verification is not yet connected.
              </span>
            </div>
          </div>

          {/* MESSAGE INPUT */}

          <form className="chat-input-area" onSubmit={handleSubmit}>

            <textarea
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Describe what happened to you..."
              rows={3}
              disabled={isTyping || isLoadingHistory}
            />

            <div className="chat-input-footer">
              <div className="input-tools">

                <button
                  type="button"
                  title="Document upload coming soon"
                  disabled
                >
                  <Paperclip size={18} />
                </button>

                <button
                  type="button"
                  title="Voice input coming soon"
                  disabled
                >
                  <Mic size={18} />
                </button>

                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label="Response language"
                  disabled={isTyping}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>

              <button
                className="send-button"
                type="submit"
                disabled={
                  !problem.trim() ||
                  isTyping ||
                  isLoadingHistory
                }
              >
                {isTyping ? "Thinking..." : "Send message"}
                <Send size={16} />
              </button>
            </div>
          </form>

          {errorMessage && (
            <div className="analysis-disclaimer">
              <AlertCircle size={15} />
              <span>{errorMessage}</span>
            </div>
          )}

        </div>

        <div className="chat-disclaimer">
          <Lock size={14} />

          <span>
            General legal information only, not legal advice.
            Avoid sharing sensitive personal information.
            Consult a qualified advocate for advice on your circumstances.
          </span>
        </div>

      </section>

      {/* LEGAL CATEGORIES */}

      <section className="categories-section" id="categories">

        <div className="section-heading">
          <span className="section-tag">EXPLORE YOUR PROTECTIONS</span>

          <h2>
            Every citizen deserves <span>to know.</span>
          </h2>

          <p>
            Explore important legal topics and learn about
            the rights that may protect you.
          </p>
        </div>

        <div className="category-grid">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <a
                href="#chatbot"
                key={item.name}
                className="category-card"
                onClick={() =>
                  setProblem(
                    `I want to understand my ${item.name.toLowerCase()}. `
                  )
                }
              >
                <div className="category-icon">
                  <Icon size={23} />
                </div>

                <h3>{item.name}</h3>
                <p>{item.desc}</p>

                <span className="category-arrow">
                  <ArrowRight size={18} />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section className="steps-section" id="how-it-works">

        <div className="section-heading">
          <span className="section-tag">
            SIMPLE. ACCESSIBLE. INFORMATIVE.
          </span>

          <h2>
            From confusion to <span>clarity.</span>
          </h2>

          <p>
            A simple process to help you understand your legal options.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <div className="step-card" key={step.number}>
                <div className="step-number">{step.number}</div>

                <Icon size={26} />

                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ADVOCATES */}

      <section className="advocate-section" id="advocates">

        <div className="advocate-content">
          <span className="section-tag">
            PROFESSIONAL LEGAL SUPPORT
          </span>

          <h2>
            Sometimes, you need more than information.
          </h2>

          <p>
            When a situation requires professional legal assistance,
            discover advocates who specialize in the relevant area of law.
          </p>

          <a href="#chatbot" className="primary-button">
            Explore legal assistance
            <ArrowRight size={17} />
          </a>
        </div>

        <div className="advocate-visual">
          <div className="advocate-icon">
            <Scale size={48} />
          </div>

          <h3>Find the right legal expertise.</h3>

          <p>
            Verified credentials. Relevant specializations.
            Informed choices.
          </p>
        </div>

      </section>

      {/* FOOTER */}

      <footer className="footer">

        <a href="#home" className="brand footer-brand">
          <span className="brand-icon">
            <Scale size={21} />
          </span>

          know<span className="brand-light">your</span>rights
        </a>

        <p>Making legal awareness accessible to everyone.</p>

        <div className="footer-bottom">
          <span>© 2026 Know Your Rights. All rights reserved.</span>
          <span>India · Built for citizens</span>
        </div>

        <p className="footer-disclaimer">
          This platform provides general legal information, not legal advice.
          Consult a qualified advocate for advice on your specific circumstances.
        </p>

      </footer>

    </main>
  );
}
