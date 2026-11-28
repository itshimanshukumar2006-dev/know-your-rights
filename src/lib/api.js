
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

// ==========================================
// SESSION MANAGEMENT
// ==========================================

export function getSessionId() {
  if (typeof window === "undefined") {
    return null;
  }

  const storageKey = "kyr_session_id";

  let sessionId = localStorage.getItem(storageKey);

  // Validate existing session ID
  if (!sessionId || !isValidUUID(sessionId)) {
    sessionId = crypto.randomUUID();
    localStorage.setItem(storageKey, sessionId);
  }

  return sessionId;
}

function isValidUUID(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

// ==========================================
// RESPONSE HANDLING
// ==========================================

async function handleResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || fallbackMessage);
  }

  return data;
}

// ==========================================
// COMMON REQUEST HEADERS
// ==========================================

function getHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

// ==========================================
// CREATE CONVERSATION
// ==========================================

export async function createConversation(title, language = "en") {
  const sessionId = getSessionId();

  if (!sessionId) {
    throw new Error("Session could not be initialized.");
  }

  const response = await fetch(`${API_URL}/conversations`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      sessionId,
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

// ==========================================
// SAVE USER MESSAGE
// ==========================================

export async function saveMessage(conversationId, content) {
  const sessionId = getSessionId();

  if (!sessionId) {
    throw new Error("Session could not be initialized.");
  }

  const response = await fetch(
    `${API_URL}/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        sessionId,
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

// ==========================================
// GET ALL CONVERSATIONS
// ==========================================

export async function getConversations() {
  const sessionId = getSessionId();

  if (!sessionId) {
    return [];
  }

  const response = await fetch(
    `${API_URL}/conversations?sessionId=${encodeURIComponent(sessionId)}`
  );

  const data = await handleResponse(
    response,
    "Could not load conversations."
  );

  return data.conversations || [];
}

// ==========================================
// GET ONE CONVERSATION
// ==========================================

export async function getConversation(conversationId) {
  const sessionId = getSessionId();

  if (!sessionId) {
    throw new Error("Session could not be initialized.");
  }

  const response = await fetch(
    `${API_URL}/conversations/${encodeURIComponent(conversationId)}?sessionId=${encodeURIComponent(sessionId)}`
  );

  return handleResponse(
    response,
    "Could not load conversation."
  );
}

// ==========================================
// ASK AI ASSISTANT
// ==========================================

export async function askAssistant(
  conversationId,
  question,
  language = "en"
) {
  const sessionId = getSessionId();

  if (!sessionId) {
    throw new Error("Session could not be initialized.");
  }

  const response = await fetch(`${API_URL}/assistant/ask`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      conversationId,
      sessionId,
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
