import { signAccessToken as signWithSecret, type AuthUser } from "@packages/shared";

const envJwtSecret = process.env.JWT_SECRET;
if (!envJwtSecret) {
  throw new Error("JWT_SECRET is required");
}

export const jwtSecret: string = envJwtSecret;

export function signAccessToken(payload: AuthUser): string {
  return signWithSecret(payload, jwtSecret);
}
