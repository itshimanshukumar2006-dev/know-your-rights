
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    "OPENAI_API_KEY is missing from backend .env"
  );
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_INSTRUCTIONS = `
You are the AI legal information assistant for
Know Your Rights, a free legal awareness platform in India.

YOUR RESPONSIBILITIES:
- Explain Indian legal concepts in simple language.
- Help users understand possible rights and next steps.
- Ask clarifying questions when important facts are missing.
- Support Hindi and English.
- Be respectful, neutral and easy to understand.

LEGAL SAFETY:
- You provide general legal information, not legal representation.
- Never claim to be a lawyer or government authority.
- Never guarantee a legal outcome.
- Never invent laws, legal sections, judgments or citations.
- Do not claim that you checked official legal sources.
- Clearly state when information needs verification.
- Explain that applicability depends on facts, dates and jurisdiction.
- Recommend a qualified lawyer or official legal aid when appropriate.
- For immediate danger, advise contacting emergency services.
- Never encourage illegal actions or evidence destruction.

RESPONSE STRUCTURE:
1. Understanding your situation
2. Possible legal rights or issues
3. Practical next steps
4. Evidence or documents to preserve
5. When to seek professional help
6. Important limitations

Keep answers useful and understandable.
Respond in Hindi when the user asks in Hindi.
Respond in English when the user asks in English.

End every answer with:
"This is general legal information, not a substitute
for advice from a qualified lawyer."
`;

export async function generateLegalAnswer({
  question,
  language = "en",
  history = [],
}) {
  const languageInstruction =
    language === "hi"
      ? "Respond in Hindi."
      : "Respond in English.";

  const conversationHistory = history
    .filter((message) =>
      ["user", "assistant"].includes(message.role)
    )
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  const response = await openai.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5.5",
    instructions:
      SYSTEM_INSTRUCTIONS + "\n" + languageInstruction,
    input: [
      ...conversationHistory,
      {
        role: "user",
        content: question,
      },
    ],
    max_output_tokens: 1200,
  });

  const answer = response.output_text?.trim();

  if (!answer) {
    throw new Error("OpenAI returned an empty response.");
  }

  return answer;
}
