// Shared API response envelope and normalized error shapes
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiError {
  statusCode: number;
  message: string;
  fieldErrors?: Record<string, string>;
}