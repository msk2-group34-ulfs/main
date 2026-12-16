// Password & university email validation helpers aligned with SRS FR1
export function isValidUniversityEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@(ou\.ac\.lk|ousl\.lk)$/.test(normalized);
}

export interface PasswordCheckResult {
  isValid: boolean;
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordCheckResult {
  const errors: string[] = [];
  if (password.length < 8) errors.push("At least 8 characters");
  if (!/[A-Z]/.test(password)) errors.push("One uppercase letter");
  if (!/[a-z]/.test(password)) errors.push("One lowercase letter");
  if (!/[0-9]/.test(password)) errors.push("One number");
  if (!/[^A-Za-z0-9]/.test(password)) errors.push("One special character");

  return {
    isValid: errors.length === 0,
    errors,
  };
}