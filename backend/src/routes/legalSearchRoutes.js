
import express from "express";
import { z } from "zod";
import pool from "../db.js";

const router = express.Router();

const searchSchema = z.object({
  q: z.string().trim().min(2).max(300)
});

router.get("/search", async (req, res, next) => {
  try {
    const validation = searchSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Enter a search query between 2 and 300 characters."
      });
    }

    const { q } = validation.data;

    const result = await pool.query(
      `SELECT
        lc.id AS chunk_id,
        lc.chunk_index,
        lc.section_reference,
        lc.heading,
        lc.content,
        ld.id AS document_id,
        ld.title AS document_title,
        ld.source_name,
        ld.source_url,
        ld.jurisdiction,
        ld.language,
        ld.verification_status,
        ld.last_verified_at,
        ts_rank(
          to_tsvector(
            'english',
            coalesce(lc.heading, '') || ' ' || lc.content
          ),
          websearch_to_tsquery('english', $1)
        ) AS relevance
      FROM legal_chunks lc
      JOIN legal_documents ld
        ON ld.id = lc.document_id
      WHERE
        to_tsvector(
          'english',
          coalesce(lc.heading, '') || ' ' || lc.content
        ) @@ websearch_to_tsquery('english', $1)
        OR lc.heading ILIKE '%' || $1 || '%'
        OR lc.content ILIKE '%' || $1 || '%'
      ORDER BY
        relevance DESC,
        lc.chunk_index ASC
      LIMIT 10`,
      [q]
    );

    return res.status(200).json({
      success: true,
      query: q,
      totalResults: result.rows.length,
      results: result.rows
    });

  } catch (error) {
    next(error);
  }
});

export default router;
