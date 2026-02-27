export type UserRole = "ADMIN" | "USER";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
};

export type EventRecord = {
  id: string;
  title: string;
  description: string;
  pictureBase64: string | null;
  pictureContentType: string | null;
  startsAt: string;
  ticketPriceRub: number;
  ticketCount: number;
  ticketLimitPerUser: number;
  reservedTickets: number;
  remainingTickets: number;
  myReservedTickets: number;
  createdByUserId: string;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  token: string;
  user: SessionUser;
};
