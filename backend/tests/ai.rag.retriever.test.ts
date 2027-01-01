import { describe, expect, it } from "vitest";

import type {
  EmbeddingProvider,
  EmbeddingRequest,
  EmbeddingResponse
} from "../src/integrations/embeddings/embedding.types.js";
import { RagRetriever } from "../src/modules/ai/rag/rag.retriever.js";
import type { RagSearchQuery } from "../src/modules/ai/rag/rag.types.js";
import type {
  RagVectorRecord,
  RagVectorStore
} from "../src/modules/ai/rag/rag.vector-store.types.js";

const query: RagSearchQuery = {
  text: "How do I create a shipment?",
  audience: "SHIPPER",
  topK: 2,
  minSimilarity: 0.5
};

const records: readonly RagVectorRecord[] = [
  {
    chunkId: "shipper-guide:v1:chunk-001",
    sourceId: "shipper-guide",
    sourceVersion: 1,
    title: "MoveNet Shipper Guide",
    sectionPath: ["Creating a shipment"],
    audience: "SHIPPER",
    contentType: "HELP",
    sourceStatus: "ACTIVE",
    content: "Create a shipment by entering pickup and delivery details.",
    ordinal: 0,
    embedding: [1, 0, 0]
  },
  {
    chunkId: "booking-guide:v1:chunk-001",
    sourceId: "booking-guide",
    sourceVersion: 1,
    title: "MoveNet Booking Guide",
    sectionPath: ["Bookings"],
    audience: "ALL",
    contentType: "WORKFLOW",
    sourceStatus: "ACTIVE",
    content: "A booking is created after a bid is accepted.",
    ordinal: 0,
    embedding: [0.8, 0.6, 0]
  },
  {
    chunkId: "unrelated:v1:chunk-001",
    sourceId: "unrelated",
    sourceVersion: 1,
    title: "Unrelated",
    sectionPath: [],
    audience: "SHIPPER",
    contentType: "HELP",
    sourceStatus: "ACTIVE",
    content: "Unrelated content.",
    ordinal: 0,
    embedding: [0, 1, 0]
  }
];

class FakeEmbeddingProvider implements EmbeddingProvider {
  public readonly requests: EmbeddingRequest[] = [];

  async embed(
    request: EmbeddingRequest
  ): Promise<EmbeddingResponse> {
    this.requests.push(request);

    return {
      model: "fake-embedding-model",
      vectors: [[1, 0, 0]],
      dimensions: 3
    };
  }
}

class FakeVectorStore implements RagVectorStore {
  async upsert(): Promise<void> {}

  async deleteSourceVersion(): Promise<void> {}

  async findActiveCandidates(): Promise<readonly RagVectorRecord[]> {
    return records;
  }

  async count(): Promise<number> {
    return records.length;
  }
}

describe("RagRetriever", () => {
  it("returns top matching chunks in descending similarity order", async () => {
    const embeddingProvider = new FakeEmbeddingProvider();
    const retriever = new RagRetriever({
      embeddingProvider,
      vectorStore: new FakeVectorStore()
    });

    const result = await retriever.retrieve(query);

    expect(embeddingProvider.requests).toEqual([
      { inputs: [query.text] }
    ]);
    expect(result.map((item) => item.chunk.chunkId)).toEqual([
      "shipper-guide:v1:chunk-001",
      "booking-guide:v1:chunk-001"
    ]);
    expect(result[0]?.similarity).toBe(1);
    expect(result[1]?.similarity).toBeCloseTo(0.8);
  });

  it("applies the minimum similarity threshold and topK limit", async () => {
    const retriever = new RagRetriever({
      embeddingProvider: new FakeEmbeddingProvider(),
      vectorStore: new FakeVectorStore()
    });

    const result = await retriever.retrieve({
      ...query,
      topK: 1,
      minSimilarity: 0.95
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.chunk.sourceId).toBe("shipper-guide");
  });

  it("rejects invalid search settings before embedding", async () => {
    const embeddingProvider = new FakeEmbeddingProvider();
    const retriever = new RagRetriever({
      embeddingProvider,
      vectorStore: new FakeVectorStore()
    });

    await expect(
      retriever.retrieve({ ...query, text: "  " })
    ).rejects.toThrow("search text cannot be empty");
    await expect(
      retriever.retrieve({ ...query, topK: 21 })
    ).rejects.toThrow("topK must be an integer");
    await expect(
      retriever.retrieve({ ...query, minSimilarity: 2 })
    ).rejects.toThrow("minSimilarity must be between");

    expect(embeddingProvider.requests).toHaveLength(0);
  });

  it("ignores candidates with incompatible embedding dimensions", async () => {
    const retriever = new RagRetriever({
      embeddingProvider: new FakeEmbeddingProvider(),
      vectorStore: {
        ...new FakeVectorStore(),
        findActiveCandidates: async () => [
          { ...records[0]!, embedding: [1, 0] }
        ]
      }
    });

    await expect(retriever.retrieve(query)).resolves.toEqual([]);
  });
});
