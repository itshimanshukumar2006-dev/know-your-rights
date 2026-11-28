
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Get or create this browser's conversation session ID.
export function getSessionId() {
  if (typeof window === "undefined") return null;

  let sessionId = localStorage.getItem("kyr_session_id");

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem("kyr_session_id", sessionId);
  }

  return sessionId;
}

async function handleResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || fallbackMessage);
  }

  return data;
}

// Create a conversation.
export async function createConversation(title, language = "en") {
  const response = await fetch(`${API_URL}/conversations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sessionId: getSessionId(),
      title,
      language,
    }),
  });

  const data = await handleResponse(
    response,
    "Could not create conversation."
  );

  return data.conversation;
}

// Save a user message.
export async function saveMessage(conversationId, content) {
  const response = await fetch(
    `${API_URL}/conversations/${conversationId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId: getSessionId(),
        content,
      }),
    }
  );

  const data = await handleResponse(
    response,
    "Could not save message."
  );

  return data.message;
}

// Load all conversations for this browser session.
export async function getConversations() {
  const sessionId = getSessionId();

  const response = await fetch(
    `${API_URL}/conversations?sessionId=${encodeURIComponent(sessionId)}`
  );

  const data = await handleResponse(
    response,
    "Could not load conversations."
  );

  return data.conversations || [];
}

// Load one conversation and its messages.
export async function getConversation(conversationId) {
  const sessionId = getSessionId();

  const response = await fetch(
    `${API_URL}/conversations/${conversationId}?sessionId=${encodeURIComponent(sessionId)}`
  );

  return handleResponse(
    response,
    "Could not load conversation."
  );
}

// Send a question to the AI assistant.
export async function askAssistant(
  conversationId,
  question,
  language = "en"
) {
  const response = await fetch(`${API_URL}/assistant/ask`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      conversationId,
      sessionId: getSessionId(),
      question,
      language,
    }),
  });

  const data = await handleResponse(
    response,
    "The AI assistant could not process your question."
  );

  return data.message;
}
