import { describe, expect, it } from "vitest";

import type {
  EmbeddingProvider,
  EmbeddingRequest,
  EmbeddingResponse
} from "../src/integrations/embeddings/embedding.types.js";
import { indexRagDocuments } from "../src/modules/ai/rag/rag.indexer.js";
import type { RagDocument } from "../src/modules/ai/rag/rag.types.js";
import type {
  RagVectorRecord,
  RagVectorStore
} from "../src/modules/ai/rag/rag.vector-store.types.js";

const document: RagDocument = {
  metadata: {
    sourceId: "test-guide",
    version: 1,
    title: "Test Guide",
    audience: "ALL",
    contentType: "HELP",
    status: "ACTIVE"
  },
  content: "# Test\n\nThis is the first paragraph for indexing."
};

class FakeEmbeddingProvider implements EmbeddingProvider {
  public readonly requests: EmbeddingRequest[] = [];

  async embed(
    request: EmbeddingRequest
  ): Promise<EmbeddingResponse> {
    this.requests.push(request);

    return {
      model: "fake-model",
      vectors: request.inputs.map((_, index) => [index + 0.1, 0.2]),
      dimensions: 2
    };
  }
}

class FakeVectorStore implements RagVectorStore {
  public deleted: Array<{ sourceId: string; version: number }> = [];
  public upserted: readonly RagVectorRecord[] = [];

  async deleteSourceVersion(
    sourceId: string,
    sourceVersion: number
  ): Promise<void> {
    this.deleted.push({ sourceId, version: sourceVersion });
  }

  async upsert(records: readonly RagVectorRecord[]): Promise<void> {
    this.upserted = records;
  }

  async findActiveCandidates(): Promise<readonly RagVectorRecord[]> {
    return [];
  }

  async count(): Promise<number> {
    return this.upserted.length;
  }
}

describe("RAG indexer", () => {
  it("embeds chunks and replaces the indexed source version", async () => {
    const embeddingProvider = new FakeEmbeddingProvider();
    const vectorStore = new FakeVectorStore();

    const result = await indexRagDocuments([document], {
      embeddingProvider,
      vectorStore
    });

    expect(result).toEqual([
      {
        sourceId: "test-guide",
        sourceVersion: 1,
        chunkCount: 1,
        embeddingDimensions: 2
      }
    ]);
    expect(embeddingProvider.requests[0]?.inputs).toHaveLength(1);
    expect(vectorStore.deleted).toEqual([
      { sourceId: "test-guide", version: 1 }
    ]);
    expect(vectorStore.upserted[0]?.sourceStatus).toBe("ACTIVE");
    expect(vectorStore.upserted[0]?.embedding).toEqual([0.1, 0.2]);
  });

  it("fails when the embedding provider returns the wrong count", async () => {
    const vectorStore = new FakeVectorStore();
    const embeddingProvider: EmbeddingProvider = {
      embed: async () => ({
        model: "fake-model",
        vectors: [],
        dimensions: 2
      })
    };

    await expect(
      indexRagDocuments([document], {
        embeddingProvider,
        vectorStore
      })
    ).rejects.toThrow("does not match chunk count");
    expect(vectorStore.deleted).toHaveLength(0);
  });
});
