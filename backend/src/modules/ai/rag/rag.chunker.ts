import type {
  RagDocument,
  RagDocumentChunk
} from "./rag.types.js";

export type RagChunkingOptions = Readonly<{
  maxCharacters?: number;
  overlapCharacters?: number;
}>;

type MarkdownSection = Readonly<{
  sectionPath: readonly string[];
  content: string;
}>;

const DEFAULT_MAX_CHARACTERS = 1_200;
const DEFAULT_OVERLAP_CHARACTERS = 150;

const headingPattern = /^(#{1,6})\s+(.+?)\s*$/;

const splitMarkdownSections = (
  markdown: string
): readonly MarkdownSection[] => {
  const sections: MarkdownSection[] = [];
  const lines = markdown.split(/\r?\n/);

  let sectionPath: string[] = [];
  let sectionLines: string[] = [];

  const flushSection = (): void => {
    const content = sectionLines.join("\n").trim();

    if (content) {
      sections.push({
        sectionPath: [...sectionPath],
        content
      });
    }

    sectionLines = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(headingPattern);

    if (!headingMatch) {
      sectionLines.push(line);
      continue;
    }

    flushSection();

    const headingLevel = headingMatch[1]?.length;
    const headingTitle = headingMatch[2]?.trim();

    if (!headingLevel || !headingTitle) {
      continue;
    }

    sectionPath = [
      ...sectionPath.slice(0, headingLevel - 1),
      headingTitle
    ];

    sectionLines.push(line.trim());
  }

  flushSection();

  return sections;
};

const getOverlapText = (
  text: string,
  overlapCharacters: number
): string => {
  if (overlapCharacters <= 0) {
    return "";
  }

  return text.slice(-overlapCharacters);
};

const splitSectionIntoChunks = (
  section: MarkdownSection,
  maxCharacters: number,
  overlapCharacters: number
): readonly string[] => {
  const units = section.content
    .split(/\n\s*\n/)
    .map((unit) => unit.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let currentChunk = "";

  const pushCurrentChunk = (): void => {
    const trimmedChunk = currentChunk.trim();

    if (trimmedChunk) {
      chunks.push(trimmedChunk);
    }
  };

  for (const unit of units) {
    if (!currentChunk) {
      currentChunk = unit;
      continue;
    }

    const candidate = `${currentChunk}\n\n${unit}`;

    if (candidate.length <= maxCharacters) {
      currentChunk = candidate;
      continue;
    }

    pushCurrentChunk();

    const overlap = getOverlapText(
      currentChunk,
      overlapCharacters
    );

    const nextChunk = overlap
      ? `${overlap}\n\n${unit}`
      : unit;

    if (nextChunk.length <= maxCharacters) {
      currentChunk = nextChunk;
      continue;
    }

    for (
      let start = 0;
      start < unit.length;
      start += maxCharacters - overlapCharacters
    ) {
      const piece = unit.slice(
        start,
        start + maxCharacters
      );

      if (piece.trim()) {
        chunks.push(piece.trim());
      }
    }

    currentChunk = "";
  }

  pushCurrentChunk();

  return chunks;
};

export const chunkRagDocument = (
  document: RagDocument,
  options: RagChunkingOptions = {}
): readonly RagDocumentChunk[] => {
  const maxCharacters =
    options.maxCharacters ?? DEFAULT_MAX_CHARACTERS;

  const overlapCharacters =
    options.overlapCharacters ?? DEFAULT_OVERLAP_CHARACTERS;

  if (maxCharacters <= 0) {
    throw new Error(
      "RAG maxCharacters must be greater than zero."
    );
  }

  if (
    overlapCharacters < 0 ||
    overlapCharacters >= maxCharacters
  ) {
    throw new Error(
      "RAG overlapCharacters must be between zero and maxCharacters."
    );
  }

  const sections = splitMarkdownSections(
    document.content
  );

  const chunks: RagDocumentChunk[] = [];

  for (const section of sections) {
    const sectionChunks = splitSectionIntoChunks(
      section,
      maxCharacters,
      overlapCharacters
    );

    for (const content of sectionChunks) {
      chunks.push({
        chunkId: `${document.metadata.sourceId}:v${document.metadata.version}:chunk-${String(
          chunks.length + 1
        ).padStart(3, "0")}`,
        sourceId: document.metadata.sourceId,
        sourceVersion: document.metadata.version,
        title: document.metadata.title,
        sectionPath: section.sectionPath,
        audience: document.metadata.audience,
        content,
        ordinal: chunks.length
      });
    }
  }

  return chunks;
};