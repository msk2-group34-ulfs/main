// User roles and authentication contracts (FR1-FR4)
export type UserRole = "STUDENT" | "STAFF" | "ADMIN" | "SYSTEM_ADMIN";

export interface User {
  id: string;
  fullName: string;
  email: string;
  universityId: string;
  role: UserRole;
  isVerified: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
  role?: UserRole;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  universityId: string;
  password: string;
  role?: "STUDENT" | "STAFF";
}

export interface AuthSession {
  accessToken: string;
  expiresInSeconds: number;
  user: User;
}
