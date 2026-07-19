export class AppError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export class ValidationError extends AppError {
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message = "Некорректные данные.",
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message, "VALIDATION_ERROR");
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Не найдено.") {
    super(message, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Конфликт данных.") {
    super(message, "CONFLICT");
    this.name = "ConflictError";
  }
}

export class DatabaseOperationError extends AppError {
  constructor(message = "Не удалось выполнить операцию.") {
    super(message, "DATABASE_ERROR");
    this.name = "DatabaseOperationError";
  }
}
