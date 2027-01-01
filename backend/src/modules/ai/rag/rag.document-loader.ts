import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  MOVENET_RAG_SOURCES,
  getRagSourceById
} from "./rag.source-registry.js";
import type {
  RagDocument,
  RagSourceMetadata
} from "./rag.types.js";

const knowledgeDirectoryUrl = new URL(
  "../knowledge/",
  import.meta.url
);

const toSourceMetadata = (
  source: typeof MOVENET_RAG_SOURCES[number]
): RagSourceMetadata => ({
  sourceId: source.sourceId,
  version: source.version,
  title: source.title,
  audience: source.audience,
  contentType: source.contentType,
  status: source.status
});

export const loadRagDocument = async (
  sourceId: string
): Promise<RagDocument> => {
  const source = getRagSourceById(sourceId);

  if (!source) {
    throw new Error(
      `RAG source "${sourceId}" is not registered.`
    );
  }

  const documentUrl = new URL(
    source.documentPath,
    knowledgeDirectoryUrl
  );

  try {
    const content = await readFile(
      fileURLToPath(documentUrl),
      "utf8"
    );

    return {
      metadata: toSourceMetadata(source),
      content
    };
  } catch {
    throw new Error(
      `Unable to load RAG source "${sourceId}".`
    );
  }
};

export const loadAllRagDocuments = async (): Promise<
  readonly RagDocument[]
> => {
  const documents: RagDocument[] = [];

  for (const source of MOVENET_RAG_SOURCES) {
    documents.push(
      await loadRagDocument(source.sourceId)
    );
  }

  return documents;
};
