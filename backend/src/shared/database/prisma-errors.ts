const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const hasPrismaErrorCode = (error: unknown, code: string): boolean =>
  isRecord(error) && error.code === code;

const containsConstraintName = (
  value: unknown,
  constraintNames: ReadonlySet<string>
): boolean => {
  if (typeof value === "string") {
    return constraintNames.has(value);
  }

  if (Array.isArray(value)) {
    return value.some((entry) => containsConstraintName(entry, constraintNames));
  }

  if (isRecord(value)) {
    return Object.values(value).some((entry) =>
      containsConstraintName(entry, constraintNames)
    );
  }

  return false;
};

// Prisma adapters can expose a unique-constraint name through different metadata
// shapes, so inspect only the error metadata instead of assuming one provider format.
export const isPrismaUniqueConstraintViolation = (
  error: unknown,
  constraintNames: ReadonlySet<string>
): boolean =>
  hasPrismaErrorCode(error, "P2002") &&
  isRecord(error) &&
  containsConstraintName(error.meta, constraintNames);

export const isPrismaDatabaseConstraintViolation = (
  error: unknown,
  constraintNames: Set<string>
): boolean =>
  (isRecord(error) && containsConstraintName(error.meta, constraintNames)) ||
  (error instanceof Error &&
    [...constraintNames].some((constraintName) =>
      error.message.includes(constraintName)
    ));
