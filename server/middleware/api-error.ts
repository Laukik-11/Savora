import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export const handleApiError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  response.set("Cache-Control", "no-store");
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        message: "Invalid restaurant request.",
        details: error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })),
      },
    });
    return;
  }
  if (error instanceof ApiError) {
    if (error.status >= 500) console.error(error.message, error.cause instanceof Error ? error.cause.name : "");
    response.status(error.status).json({ error: { message: error.message } });
    return;
  }
  console.error("Unexpected API error:", error instanceof Error ? error.name : "Unknown error");
  response.status(500).json({ error: { message: "An unexpected error occurred." } });
};
