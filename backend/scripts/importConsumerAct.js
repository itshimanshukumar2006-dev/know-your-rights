
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import pool from "../src/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_PATH = path.join(
  __dirname,
  "../data/The Consumer Protection Act, 2019.pdf"
);

const DOCUMENT_ID = "7c1cd569-0ae0-4334-b391-078fb2a2f925";

// The Act's chapter and section arrangement.
const CHAPTERS = [
  { from: 1, to: 2, number: "I", title: "Preliminary" },
  { from: 3, to: 9, number: "II", title: "Consumer Protection Councils" },
  { from: 10, to: 27, number: "III", title: "Central Consumer Protection Authority" },
  { from: 28, to: 73, number: "IV", title: "Consumer Disputes Redressal Commission" },
  { from: 74, to: 81, number: "V", title: "Mediation" },
  { from: 82, to: 87, number: "VI", title: "Product Liability" },
  { from: 88, to: 93, number: "VII", title: "Offences and Penalties" },
  { from: 94, to: 107, number: "VIII", title: "Miscellaneous" }
];

function getChapter(sectionNumber) {
  return CHAPTERS.find(
    chapter =>
      sectionNumber >= chapter.from &&
      sectionNumber <= chapter.to
  );
}

// Remove PDF layout artefacts without removing statutory clauses.
function cleanPdfText(text) {
  let cleaned = text;

  // Remove the Statement of Objects and Reasons and anything after it.
  const statementIndex = cleaned.search(
    /STATEMENT OF OBJECTS AND REASONS/i
  );

  if (statementIndex !== -1) {
    cleaned = cleaned.slice(0, statementIndex);
  }

  // Remove IndiaCode page-header/footer text.
  cleaned = cleaned.replace(/\bIndiaCode\b/gi, "");

  // Remove standalone PDF page-number lines.
  // Does not remove numbers inside statutory clauses.
  cleaned = cleaned.replace(
    /^[ \t]*\d{1,2}[ \t]*$/gm,
    ""
  );

  // Remove chapter heading and its separate uppercase title line.
  cleaned = cleaned.replace(
    /^[ \t]*CHAPTER[ \t]+[IVXLC]+[ \t]*\r?\n[ \t]*[A-Z][A-Z0-9 ,&()'-]*[ \t]*$/gm,
    ""
  );

  // Remove excessive horizontal spaces while preserving line breaks.
  cleaned = cleaned.replace(/[ \t]{2,}/g, " ");

  // Remove excessive blank lines.
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

  return cleaned.trim();
}

async function importAct() {
  let client;
  let transactionStarted = false;

  try {
    console.log("Reading Consumer Protection Act PDF...");

    // 1. Check the PDF.
    if (!fs.existsSync(PDF_PATH)) {
      throw new Error("PDF file not found in backend/data.");
    }

    const pdfBuffer = fs.readFileSync(PDF_PATH);

    if (pdfBuffer.length === 0) {
      throw new Error("PDF file is empty.");
    }

    // 2. Extract text.
    const pdfData = await pdfParse(pdfBuffer);

    if (!pdfData.text || pdfData.text.trim().length === 0) {
      throw new Error("No readable text found in PDF.");
    }

    const fullText = pdfData.text;

    const enactmentIndex = fullText.indexOf("as follows:");

    if (enactmentIndex === -1) {
      throw new Error("Could not locate the Act's main text.");
    }

    // 3. Isolate and clean the Act text.
    const rawActText = fullText.slice(enactmentIndex);
    const actText = cleanPdfText(rawActText);

    // 4. Detect numbered sections.
    const sectionRegex =
      /^[ \t]*(10[0-7]|[1-9][0-9]?)[.]\s+[A-Z]/gm;

    const matches = [...actText.matchAll(sectionRegex)];
    const sections = [];

    for (let i = 0; i < matches.length; i++) {
      const number = Number(matches[i][1]);
      const start = matches[i].index;

      const end =
        i + 1 < matches.length
          ? matches[i + 1].index
          : actText.length;

      const content = actText.slice(start, end).trim();

      if (number < 1 || number > 107 || !content) {
        continue;
      }

      // Extract the section heading from its first line.
      const firstLine = content
        .split(/\r?\n/)[0]
        .trim();

      const heading = firstLine
        .replace(/^\d+\.\s*/, "")
        .split(/[—–]/)[0]
        .trim();

      const chapter = getChapter(number);

      if (!chapter) {
        throw new Error(`Chapter not found for Section ${number}.`);
      }

      sections.push({
        number,
        heading,
        content,
        chapter
      });
    }

    // 5. Remove duplicate section numbers.
    const uniqueSections = new Map();

    for (const section of sections) {
      if (!uniqueSections.has(section.number)) {
        uniqueSections.set(section.number, section);
      }
    }

    const orderedSections = [...uniqueSections.values()]
      .sort((a, b) => a.number - b.number);

    // 6. Check that all 107 sections exist.
    const missing = [];

    for (let number = 1; number <= 107; number++) {
      if (!uniqueSections.has(number)) {
        missing.push(number);
      }
    }

    console.log("\nExtraction report");
    console.log("-----------------");
    console.log("Sections detected:", orderedSections.length);
    console.log("Missing sections:", missing);

    if (missing.length > 0 || orderedSections.length !== 107) {
      throw new Error("Extraction incomplete. Import cancelled.");
    }

    // 7. Check cleaned text for known PDF artefacts.
    const sectionsWithIndiaCode = orderedSections.filter(
      section => /\bIndiaCode\b/i.test(section.content)
    );

    const sectionsWithChapterHeadings = orderedSections.filter(
      section => /CHAPTER\s+[IVXLC]+/i.test(section.content)
    );

    const sectionsWithStatement = orderedSections.filter(
      section => /STATEMENT OF OBJECTS AND REASONS/i.test(section.content)
    );

    console.log("Sections with IndiaCode text:", sectionsWithIndiaCode.length);
    console.log("Sections with chapter headings:", sectionsWithChapterHeadings.length);
    console.log("Sections with Statement of Objects:", sectionsWithStatement.length);

    if (
      sectionsWithIndiaCode.length > 0 ||
      sectionsWithChapterHeadings.length > 0 ||
      sectionsWithStatement.length > 0
    ) {
      throw new Error(
        "Known PDF artefacts remain. Import cancelled for inspection."
      );
    }

    console.log("\nConnecting to PostgreSQL...");

    // 8. Connect to the database.
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // 9. Confirm the legal document exists.
    const documentResult = await client.query(
      `SELECT id, title, verification_status
       FROM legal_documents
       WHERE id = $1`,
      [DOCUMENT_ID]
    );

    if (documentResult.rowCount === 0) {
      throw new Error("Legal document record not found.");
    }

    const document = documentResult.rows[0];

    console.log("Document:", document.title);
    console.log("Verification status:", document.verification_status);

    // 10. Insert or update the 107 sections.
    console.log("\nImporting cleaned sections...");

    let imported = 0;

    for (const section of orderedSections) {
      await client.query(
        `INSERT INTO legal_chunks (
          document_id,
          chunk_index,
          section_reference,
          heading,
          content,
          metadata
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (document_id, chunk_index)
        DO UPDATE SET
          section_reference = EXCLUDED.section_reference,
          heading = EXCLUDED.heading,
          content = EXCLUDED.content,
          metadata = EXCLUDED.metadata`,
        [
          DOCUMENT_ID,
          section.number,
          `Section ${section.number}`,
          section.heading,
          section.content,
          JSON.stringify({
            source_file: "The Consumer Protection Act, 2019.pdf",
            source_name: "India Code",
            source_as_of: "2026-09-01",
            extraction_method: "pdf-parse",
            import_type: "section",
            chapter_number: section.chapter.number,
            chapter_title: section.chapter.title,
            cleaned_pdf_artifacts: true
          })
        ]
      );

      imported++;

      if (imported % 20 === 0 || imported === 107) {
        console.log(`Processed ${imported}/107 sections`);
      }
    }

    // 11. Verify the database records.
    const verificationResult = await client.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(DISTINCT chunk_index)::int AS unique_sections,
         MIN(chunk_index)::int AS first_section,
         MAX(chunk_index)::int AS last_section,
         COUNT(*) FILTER (
           WHERE content ILIKE '%IndiaCode%'
         )::int AS remaining_page_headers,
         COUNT(*) FILTER (
           WHERE content ILIKE '%STATEMENT OF OBJECTS AND REASONS%'
         )::int AS remaining_statement_text
       FROM legal_chunks
       WHERE document_id = $1
         AND chunk_index BETWEEN 1 AND 107`,
      [DOCUMENT_ID]
    );

    const result = verificationResult.rows[0];

    if (
      result.total !== 107 ||
      result.unique_sections !== 107 ||
      result.first_section !== 1 ||
      result.last_section !== 107 ||
      result.remaining_page_headers !== 0 ||
      result.remaining_statement_text !== 0
    ) {
      throw new Error("Database verification failed.");
    }

    // 12. Commit the transaction.
    await client.query("COMMIT");
    transactionStarted = false;

    console.log("\n================================");
    console.log("     CLEAN IMPORT SUCCESSFUL");
    console.log("================================");
    console.log("Sections processed:", imported);
    console.log("Unique sections:", result.unique_sections);
    console.log("First section:", result.first_section);
    console.log("Last section:", result.last_section);
    console.log("Remaining IndiaCode headers:", result.remaining_page_headers);
    console.log("Remaining Statement text:", result.remaining_statement_text);
    console.log("Source version: 1 September 2026");
    console.log("Document verification status unchanged.");
    console.log("================================");

  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
        console.log("Database transaction rolled back.");
      } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
      }
    }

    console.error("\nIMPORT FAILED:", error.message);

  } finally {
    if (client) {
      client.release();
    }

    await pool.end();
  }
}

importAct();
