
import express from "express";
import { z } from "zod";
import pool from "../db.js";
import { generateLegalAnswer } from "../services/openaiService.js";

const router = express.Router();

// Validate incoming requests
const askSchema = z.object({
  conversationId: z.string().uuid(),
  sessionId: z.string().uuid(),
  question: z.string().trim().min(3).max(5000),
  language: z.enum(["en", "hi"]).default("en"),
});

// POST /api/assistant/ask
router.post("/ask", async (req, res, next) => {
  try {
    const {
      conversationId,
      sessionId,
      question,
      language,
    } = askSchema.parse(req.body);

    // 1. Verify conversation ownership
    const conversationResult = await pool.query(
      `SELECT id
       FROM conversations
       WHERE id = $1 AND session_id = $2`,
      [conversationId, sessionId]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    // 2. Load previous conversation messages
    const historyResult = await pool.query(
      `SELECT role, content
       FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at DESC
       LIMIT 11`,
      [conversationId]
    );

    const history = historyResult.rows.reverse();

    // 3. Remove current question if frontend
    // has already saved it in PostgreSQL
    const lastMessage = history[history.length - 1];

    if (
      lastMessage?.role === "user" &&
      lastMessage.content === question
    ) {
      history.pop();
    }

    // 4. Generate AI response
    const answer = await generateLegalAnswer({
      question,
      language,
      history,
    });

    // 5. Save AI response in PostgreSQL
    const savedMessage = await pool.query(
      `INSERT INTO messages
       (conversation_id, role, content)
       VALUES ($1, 'assistant', $2)
       RETURNING id, role, content, created_at`,
      [conversationId, answer]
    );

    // 6. Return response to frontend
    return res.status(200).json({
      success: true,
      message: savedMessage.rows[0],
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data.",
        errors: error.issues,
      });
    }

    next(error);
  }
});

export default router;

