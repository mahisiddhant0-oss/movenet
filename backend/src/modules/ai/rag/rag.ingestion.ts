import { chunkRagDocument } from "./rag.chunker.js";
import { loadAllRagDocuments } from "./rag.document-loader.js";
import type {
  RagDocument,
  RagDocumentChunk
} from "./rag.types.js";

export type RagIngestionResult = Readonly<{
  sourceId: string;
  sourceVersion: number;
  sourceStatus: RagDocument["metadata"]["status"];
  chunkCount: number;
  chunks: readonly RagDocumentChunk[];
}>;

const validateRagDocument = (
  document: RagDocument
): void => {
  if (!document.metadata.sourceId.trim()) {
    throw new Error(
      "RAG document sourceId cannot be empty."
    );
  }

  if (!document.metadata.title.trim()) {
    throw new Error(
      `RAG document "${document.metadata.sourceId}" must have a title.`
    );
  }

  if (document.metadata.version < 1) {
    throw new Error(
      `RAG document "${document.metadata.sourceId}" must have a valid version.`
    );
  }

  if (!document.content.trim()) {
    throw new Error(
      `RAG document "${document.metadata.sourceId}" cannot be empty.`
    );
  }
};

export const ingestRagDocument = (
  document: RagDocument
): RagIngestionResult => {
  validateRagDocument(document);

  const chunks = chunkRagDocument(document);

  if (chunks.length === 0) {
    throw new Error(
      `RAG document "${document.metadata.sourceId}" produced no chunks.`
    );
  }

  return {
    sourceId: document.metadata.sourceId,
    sourceVersion: document.metadata.version,
    sourceStatus: document.metadata.status,
    chunkCount: chunks.length,
    chunks
  };
};

export const ingestRagDocuments = (
  documents: readonly RagDocument[]
): readonly RagIngestionResult[] => {
  const sourceIds = new Set<string>();

  for (const document of documents) {
    if (sourceIds.has(document.metadata.sourceId)) {
      throw new Error(
        `Duplicate RAG source ID detected: "${document.metadata.sourceId}".`
      );
    }

    sourceIds.add(document.metadata.sourceId);
  }

  return documents.map(ingestRagDocument);
};

export const ingestRegisteredRagDocuments = async (): Promise<
  readonly RagIngestionResult[]
> => {
  const documents = await loadAllRagDocuments();

  return ingestRagDocuments(documents);
};
