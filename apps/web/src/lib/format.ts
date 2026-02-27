import type { EventRecord } from "./contracts";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short",
});

const currencyFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

export function formatEventDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function formatPriceRub(value: number): string {
  return currencyFormatter.format(value);
}

export function buildEventImageSrc(event: Pick<EventRecord, "pictureBase64" | "pictureContentType">): string | undefined {
  if (!event.pictureBase64) {
    return undefined;
  }

  const contentType = event.pictureContentType ?? "application/octet-stream";
  return `data:${contentType};base64,${event.pictureBase64}`;
}

export function toDateTimeLocalValue(value: string): string {
  const date = new Date(value);
  const timezoneOffset = date.getTimezoneOffset();
  return new Date(date.getTime() - timezoneOffset * 60_000).toISOString().slice(0, 16);
}

export function fromDateTimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}

export function getAvailabilityTone(event: EventRecord): "green" | "orange" | "red" {
  if (event.remainingTickets <= 0) {
    return "red";
  }

  if (event.remainingTickets <= Math.max(1, Math.floor(event.ticketCount / 3))) {
    return "orange";
  }

  return "green";
}
