
import express from "express";
import { z } from "zod";
import pool from "../db.js";

const router = express.Router();

const sessionSchema = z.string().uuid();

// CREATE CONVERSATION
router.post("/", async (req, res, next) => {
  try {
    const schema = z.object({
      sessionId: sessionSchema,
      title: z.string().trim().min(1).max(150).optional(),
      language: z.enum(["en", "hi"]).optional()
    });

    const data = schema.parse(req.body);

    const result = await pool.query(
      `INSERT INTO conversations
       (session_id, title, language)
       VALUES ($1, $2, $3)
       RETURNING id, session_id, title, language, created_at`,
      [
        data.sessionId,
        data.title || "New conversation",
        data.language || "en"
      ]
    );

    res.status(201).json({
      success: true,
      conversation: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// GET ALL CONVERSATIONS
router.get("/", async (req, res, next) => {
  try {
    const sessionId = sessionSchema.parse(req.query.sessionId);

    const result = await pool.query(
      `SELECT id, title, language, created_at, updated_at
       FROM conversations
       WHERE session_id = $1
       ORDER BY updated_at DESC`,
      [sessionId]
    );

    res.json({
      success: true,
      conversations: result.rows
    });
  } catch (error) {
    next(error);
  }
});

// GET ONE CONVERSATION AND ITS MESSAGES
router.get("/:id", async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const sessionId = sessionSchema.parse(req.query.sessionId);

    const conversation = await pool.query(
      `SELECT id, title, language, created_at
       FROM conversations
       WHERE id = $1 AND session_id = $2`,
      [id, sessionId]
    );

    if (conversation.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    const messages = await pool.query(
      `SELECT id, role, content, metadata, created_at
       FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [id]
    );

    res.json({
      success: true,
      conversation: conversation.rows[0],
      messages: messages.rows
    });
  } catch (error) {
    next(error);
  }
});

// SAVE USER MESSAGE
router.post("/:id/messages", async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);

    const schema = z.object({
      sessionId: sessionSchema,
      content: z.string().trim().min(1).max(10000)
    });

    const data = schema.parse(req.body);

    const conversation = await pool.query(
      `SELECT id
       FROM conversations
       WHERE id = $1 AND session_id = $2`,
      [id, data.sessionId]
    );

    if (conversation.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    const result = await pool.query(
      `INSERT INTO messages
       (conversation_id, role, content)
       VALUES ($1, 'user', $2)
       RETURNING id, role, content, created_at`,
      [id, data.content]
    );

    await pool.query(
      `UPDATE conversations
       SET updated_at = NOW()
       WHERE id = $1`,
      [id]
    );

    res.status(201).json({
      success: true,
      message: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;

