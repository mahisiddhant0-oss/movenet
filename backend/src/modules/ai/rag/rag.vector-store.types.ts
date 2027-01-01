import type { EmbeddingVector } from "../../../integrations/embeddings/embedding.types.js";
import type {
  RagAudience,
  RagContentType,
  RagDocumentChunk,
  RagSourceStatus
} from "./rag.types.js";

export type RagStoredEmbedding = Readonly<{
  chunk: RagDocumentChunk;
  sourceStatus: RagSourceStatus;
  contentType: RagContentType;
  embedding: EmbeddingVector;
}>;

export type RagVectorRecord = Readonly<{
  chunkId: string;
  sourceId: string;
  sourceVersion: number;
  title: string;
  sectionPath: readonly string[];
  audience: RagAudience;
  contentType: RagContentType;
  sourceStatus: RagSourceStatus;
  content: string;
  ordinal: number;
  embedding: EmbeddingVector;
}>;

export interface RagVectorStore {
  upsert(records: readonly RagVectorRecord[]): Promise<void>;
  deleteSourceVersion(
    sourceId: string,
    sourceVersion: number
  ): Promise<void>;
  findActiveCandidates(
    audience: RagAudience
  ): Promise<readonly RagVectorRecord[]>;
  count(): Promise<number>;
}

export const toRagVectorRecords = (
  records: readonly RagStoredEmbedding[]
): readonly RagVectorRecord[] => records.map((record) => ({
  chunkId: record.chunk.chunkId,
  sourceId: record.chunk.sourceId,
  sourceVersion: record.chunk.sourceVersion,
  title: record.chunk.title,
  sectionPath: record.chunk.sectionPath,
  audience: record.chunk.audience,
  contentType: record.contentType,
  sourceStatus: record.sourceStatus,
  content: record.chunk.content,
  ordinal: record.chunk.ordinal,
  embedding: record.embedding
}));
