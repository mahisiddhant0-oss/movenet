import { describe, expect, it } from "vitest";

import {
  ingestRagDocument,
  ingestRagDocuments,
  ingestRegisteredRagDocuments
} from "../src/modules/ai/rag/rag.ingestion.js";
import type { RagDocument } from "../src/modules/ai/rag/rag.types.js";

const createDocument = (
  overrides: Partial<RagDocument> = {}
): RagDocument => ({
  metadata: {
    sourceId: "test-source",
    version: 1,
    title: "Test source",
    audience: "ALL",
    contentType: "HELP",
    status: "DRAFT"
  },
  content: "# Test source\n\nThis is valid RAG content.",
  ...overrides
});

describe("RAG ingestion pipeline", () => {
  it("validates and chunks one document", () => {
    const result = ingestRagDocument(
      createDocument()
    );

    expect(result).toMatchObject({
      sourceId: "test-source",
      sourceVersion: 1,
      sourceStatus: "DRAFT",
      chunkCount: 1
    });

    expect(result.chunks[0]).toMatchObject({
      sourceId: "test-source",
      sourceVersion: 1,
      title: "Test source"
    });
  });

  it("rejects empty documents", () => {
    expect(() =>
      ingestRagDocument(
        createDocument({ content: "   " })
      )
    ).toThrow("cannot be empty");
  });

  it("rejects documents without a valid source version", () => {
    expect(() =>
      ingestRagDocument(
        createDocument({
          metadata: {
            ...createDocument().metadata,
            version: 0
          }
        })
      )
    ).toThrow("valid version");
  });

  it("rejects duplicate source IDs in a batch", () => {
    const document = createDocument();

    expect(() =>
      ingestRagDocuments([document, document])
    ).toThrow("Duplicate RAG source ID");
  });

  it("ingests all registered MoveNet knowledge documents", async () => {
    const results = await ingestRegisteredRagDocuments();

    expect(results).toHaveLength(5);
    expect(
      results.reduce(
        (total, result) => total + result.chunkCount,
        0
      )
    ).toBeGreaterThan(0);

    for (const result of results) {
      expect(result.chunks.length).toBe(
        result.chunkCount
      );
    }
  });
});
