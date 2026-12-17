import { Response } from "express";

export interface ApiResponse<T = any> {
  status: "success" | "error";
  message: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: any;
  };
  timestamp: string;
  version: string;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message: string = "Operation completed successfully",
  meta?: ApiResponse["meta"],
  statusCode: number = 200
) {
  const response: ApiResponse<T> = {
    status: "success",
    message,
    data,
    ...(meta ? { meta } : {}),
    timestamp: new Date().toISOString(),
    version: "v1",
  };

  return res.status(statusCode).json(response);
}

export function sendError(
  res: Response,
  message: string = "An error occurred",
  statusCode: number = 400,
  details?: any
) {
  const response: ApiResponse = {
    status: "error",
    message,
    ...(details ? { data: details } : {}),
    timestamp: new Date().toISOString(),
    version: "v1",
  };

  return res.status(statusCode).json(response);
}
