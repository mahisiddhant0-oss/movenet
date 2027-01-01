import type { EmbeddingProvider } from "../../../integrations/embeddings/embedding.types.js";
import { ingestRagDocuments } from "./rag.ingestion.js";
import type { RagDocument } from "./rag.types.js";
import {
  toRagVectorRecords,
  type RagStoredEmbedding
} from "./rag.vector-store.types.js";
import type { RagVectorStore } from "./rag.vector-store.types.js";

export type RagIndexingResult = Readonly<{
  sourceId: string;
  sourceVersion: number;
  chunkCount: number;
  embeddingDimensions: number;
}>;

export type RagIndexerDependencies = Readonly<{
  embeddingProvider: EmbeddingProvider;
  vectorStore: RagVectorStore;
}>;

export const indexRagDocuments = async (
  documents: readonly RagDocument[],
  dependencies: RagIndexerDependencies
): Promise<readonly RagIndexingResult[]> => {
  const ingestionResults = ingestRagDocuments(documents);
  const indexingResults: RagIndexingResult[] = [];

  for (const result of ingestionResults) {
    const sourceDocument = documents.find(
      (document) =>
        document.metadata.sourceId === result.sourceId
    );

    if (!sourceDocument) {
      throw new Error(
        `RAG source "${result.sourceId}" was not found during indexing.`
      );
    }

    const embeddingResponse = await dependencies.embeddingProvider.embed({
      inputs: result.chunks.map((chunk) => chunk.content)
    });

    if (
      embeddingResponse.vectors.length !== result.chunks.length
    ) {
      throw new Error(
        `Embedding count does not match chunk count for "${result.sourceId}".`
      );
    }

    const storedEmbeddings: RagStoredEmbedding[] = result.chunks.map(
      (chunk, index) => {
        const embedding = embeddingResponse.vectors[index];

        if (!embedding) {
          throw new Error(
            `Missing embedding for chunk "${chunk.chunkId}".`
          );
        }

        return {
          chunk,
          sourceStatus: sourceDocument.metadata.status,
          contentType: sourceDocument.metadata.contentType,
          embedding
        };
      }
    );

    // Replace the same source version so stale chunks from an earlier chunking
    // configuration cannot remain searchable.
    await dependencies.vectorStore.deleteSourceVersion(
      result.sourceId,
      result.sourceVersion
    );
    await dependencies.vectorStore.upsert(
      toRagVectorRecords(storedEmbeddings)
    );

    indexingResults.push({
      sourceId: result.sourceId,
      sourceVersion: result.sourceVersion,
      chunkCount: result.chunkCount,
      embeddingDimensions: embeddingResponse.dimensions
    });
  }

  return indexingResults;
};
