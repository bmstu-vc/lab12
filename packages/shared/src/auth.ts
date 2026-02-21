import jwt from "jsonwebtoken";

export const USER_ROLES = ["ADMIN", "USER"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type AuthUser = {
  userId: string;
  email: string;
  role: UserRole;
};

export function signAccessToken(payload: AuthUser, secret: string): string {
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string, secret: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, secret);

    if (
      typeof payload === "object" &&
      payload !== null &&
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.role === "string" &&
      USER_ROLES.includes(payload.role as UserRole)
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        role: payload.role as UserRole,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function getBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authorizationHeader.slice(7);
}
