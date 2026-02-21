import { getBearerToken, verifyAccessToken } from "./auth";

export type ServiceContext = {
  user: {
    userId: string;
    email: string;
    role: "ADMIN" | "USER";
  } | null;
};

export function buildServiceContext(authorizationHeader: string | undefined, jwtSecret: string): ServiceContext {
  const token = getBearerToken(authorizationHeader);
  const user = token ? verifyAccessToken(token, jwtSecret) : null;

  return { user };
}
