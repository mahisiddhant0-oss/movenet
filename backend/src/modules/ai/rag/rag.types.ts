export type RagAudience =
  | "ALL"
  | "SHIPPER"
  | "AGENCY";

export type RagContentType =
  | "HELP"
  | "GLOSSARY"
  | "POLICY"
  | "WORKFLOW";

export type RagSourceStatus =
  | "DRAFT"
  | "ACTIVE"
  | "ARCHIVED";

export type RagSourceMetadata = Readonly<{
  sourceId: string;
  version: number;
  title: string;
  audience: RagAudience;
  contentType: RagContentType;
  status: RagSourceStatus;
}>;

export type RagDocument = Readonly<{
  metadata: RagSourceMetadata;
  content: string;
}>;

export type RagDocumentChunk = Readonly<{
  chunkId: string;
  sourceId: string;
  sourceVersion: number;
  title: string;
  sectionPath: readonly string[];
  audience: RagAudience;
  content: string;
  ordinal: number;
}>;

export type RagSearchQuery = Readonly<{
  text: string;
  audience: RagAudience;
  topK: number;
  minSimilarity: number;
}>;

export type RagRetrievalResult = Readonly<{
  chunk: RagDocumentChunk;
  similarity: number;
}>;