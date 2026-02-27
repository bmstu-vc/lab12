import { Button, Card, Field, Input, SimpleGrid, Stack, Text, Textarea } from "@chakra-ui/react";
import { useEffect, useState, type ChangeEvent } from "react";
import type { EventRecord } from "../lib/contracts";
import { readImageFile } from "../lib/file";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../lib/format";

type UpdateEventInput = {
  eventId: string;
  title: string;
  description: string;
  pictureBase64?: string | null;
  pictureContentType?: string | null;
  startsAt: string;
  ticketPriceRub: number;
  ticketCount: number;
  ticketLimitPerUser: number;
  reservedTickets: number;
};

type PictureAction = "keep" | "replace" | "remove";

type AdminEventEditorProps = {
  event: EventRecord;
  isSaving: boolean;
  onSave: (input: UpdateEventInput) => Promise<unknown>;
};

type Draft = {
  title: string;
  description: string;
  pictureAction: PictureAction;
  pictureBase64: string;
  pictureContentType: string;
  pictureFileName: string | null;
  startsAt: string;
  ticketPriceRub: string;
  ticketCount: string;
  ticketLimitPerUser: string;
  reservedTickets: string;
};

function createDraft(event: EventRecord): Draft {
  return {
    title: event.title,
    description: event.description,
    pictureAction: "keep",
    pictureBase64: event.pictureBase64 ?? "",
    pictureContentType: event.pictureContentType ?? "",
    pictureFileName: null,
    startsAt: toDateTimeLocalValue(event.startsAt),
    ticketPriceRub: String(event.ticketPriceRub),
    ticketCount: String(event.ticketCount),
    ticketLimitPerUser: String(event.ticketLimitPerUser),
    reservedTickets: String(event.reservedTickets),
  };
}

export function AdminEventEditor({ event, isSaving, onSave }: AdminEventEditorProps) {
  const [draft, setDraft] = useState(() => createDraft(event));
  const [pictureInputKey, setPictureInputKey] = useState(0);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [isReadingPicture, setIsReadingPicture] = useState(false);
  const isEventReached = new Date(event.startsAt).getTime() <= Date.now();
  const hasExistingPicture = Boolean(event.pictureBase64);

  useEffect(() => {
    setDraft(createDraft(event));
    setPictureInputKey((current) => current + 1);
    setPictureError(null);
    setIsReadingPicture(false);
  }, [event]);

  const resetEditor = () => {
    setDraft(createDraft(event));
    setPictureInputKey((current) => current + 1);
    setPictureError(null);
    setIsReadingPicture(false);
  };

  const handlePictureChange = async (changeEvent: ChangeEvent<HTMLInputElement>) => {
    const file = changeEvent.target.files?.[0];

    setPictureError(null);

    if (!file) {
      setDraft((current) => ({
        ...current,
        pictureAction: "keep",
        pictureBase64: event.pictureBase64 ?? "",
        pictureContentType: event.pictureContentType ?? "",
        pictureFileName: null,
      }));
      return;
    }

    setIsReadingPicture(true);

    try {
      const picture = await readImageFile(file);
      setDraft((current) => ({
        ...current,
        pictureAction: "replace",
        pictureBase64: picture.base64,
        pictureContentType: picture.contentType ?? "",
        pictureFileName: file.name,
      }));
    } catch (error) {
      setPictureError(error instanceof Error ? error.message : "Не удалось обработать файл.");
    } finally {
      setIsReadingPicture(false);
    }
  };

  const handlePictureReset = () => {
    setPictureInputKey((current) => current + 1);
    setPictureError(null);

    if (hasExistingPicture) {
      setDraft((current) => ({
        ...current,
        pictureAction: "keep",
        pictureBase64: event.pictureBase64 ?? "",
        pictureContentType: event.pictureContentType ?? "",
        pictureFileName: null,
      }));
      return;
    }

    setDraft((current) => ({
      ...current,
      pictureAction: "keep",
      pictureBase64: "",
      pictureContentType: "",
      pictureFileName: null,
    }));
  };

  const handlePictureRemove = () => {
    setPictureInputKey((current) => current + 1);
    setPictureError(null);
    setDraft((current) => ({
      ...current,
      pictureAction: "remove",
      pictureBase64: "",
      pictureContentType: "",
      pictureFileName: null,
    }));
  };

  const pictureStatus =
    draft.pictureAction === "replace"
      ? `Будет загружен новый файл${draft.pictureFileName ? `: ${draft.pictureFileName}` : "."}`
      : draft.pictureAction === "remove"
        ? "Обложка будет удалена."
        : hasExistingPicture
          ? "Текущая обложка сохранится."
          : "Обложка пока не добавлена.";

  return (
    <Card.Root
      rounded="28px"
      borderWidth="1px"
      borderColor="rgba(90, 54, 26, 0.12)"
      bg="rgba(255, 251, 245, 0.92)"
      boxShadow="panel"
    >
      <Card.Body>
        <Stack gap={5}>
          <Stack gap={1}>
            <Card.Title fontSize="xl">{event.title}</Card.Title>
            <Text color="fg.muted">
              Сейчас занято {event.reservedTickets} из {event.ticketCount} мест
            </Text>
            {isEventReached ? (
              <Text color="red.700">
                После начала события редактирование недоступно.
              </Text>
            ) : null}
          </Stack>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Field.Root required>
              <Field.Label>Название</Field.Label>
              <Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
            </Field.Root>

            <Field.Root required>
              <Field.Label>Дата и время</Field.Label>
              <Input
                type="datetime-local"
                value={draft.startsAt}
                onChange={(event) => setDraft((current) => ({ ...current, startsAt: event.target.value }))}
              />
            </Field.Root>

            <Field.Root required>
              <Field.Label>Цена, RUB</Field.Label>
              <Input
                type="number"
                min={0}
                value={draft.ticketPriceRub}
                onChange={(event) => setDraft((current) => ({ ...current, ticketPriceRub: event.target.value }))}
              />
            </Field.Root>

            <Field.Root required>
              <Field.Label>Всего билетов</Field.Label>
              <Input
                type="number"
                min={1}
                value={draft.ticketCount}
                onChange={(event) => setDraft((current) => ({ ...current, ticketCount: event.target.value }))}
              />
            </Field.Root>

            <Field.Root required>
              <Field.Label>Лимит на пользователя</Field.Label>
              <Input
                type="number"
                min={1}
                value={draft.ticketLimitPerUser}
                onChange={(event) => setDraft((current) => ({ ...current, ticketLimitPerUser: event.target.value }))}
              />
            </Field.Root>

            <Field.Root required>
              <Field.Label>Занято мест</Field.Label>
              <Input
                type="number"
                min={0}
                value={draft.reservedTickets}
                onChange={(event) => setDraft((current) => ({ ...current, reservedTickets: event.target.value }))}
              />
            </Field.Root>
          </SimpleGrid>

          <Field.Root required>
            <Field.Label>Описание</Field.Label>
            <Textarea
              minH="120px"
              value={draft.description}
              onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
            />
          </Field.Root>

          <Field.Root>
            <Field.Label>Обложка</Field.Label>
            <Input
              key={pictureInputKey}
              type="file"
              accept="image/*"
              pt="1"
              disabled={isEventReached || isReadingPicture}
              onChange={(event) => void handlePictureChange(event)}
            />
            <Field.HelperText>
              Загрузите новый файл, чтобы заменить изображение, или оставьте текущее.
            </Field.HelperText>
            <Text fontSize="sm" color={pictureError ? "red.700" : "fg.muted"}>
              {pictureError ?? pictureStatus}
            </Text>
          </Field.Root>

          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
            <Button
              rounded="full"
              colorPalette="orange"
              disabled={isSaving || isEventReached || isReadingPicture}
              onClick={() => {
                const pictureUpdate =
                  draft.pictureAction === "replace"
                    ? {
                        pictureBase64: draft.pictureBase64,
                        pictureContentType: draft.pictureContentType || undefined,
                      }
                    : draft.pictureAction === "remove"
                      ? {
                          pictureBase64: null,
                          pictureContentType: null,
                        }
                      : {};

                void onSave({
                  eventId: event.id,
                  title: draft.title,
                  description: draft.description,
                  startsAt: fromDateTimeLocalValue(draft.startsAt),
                  ticketPriceRub: Number(draft.ticketPriceRub),
                  ticketCount: Number(draft.ticketCount),
                  ticketLimitPerUser: Number(draft.ticketLimitPerUser),
                  reservedTickets: Number(draft.reservedTickets),
                  ...pictureUpdate,
                });
              }}
            >
              {isReadingPicture ? "Обрабатываем изображение…" : isSaving ? "Сохраняем…" : "Сохранить изменения"}
            </Button>

            <Button rounded="full" variant="outline" onClick={resetEditor}>
              Сбросить форму
            </Button>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
            {draft.pictureAction === "keep" && hasExistingPicture ? (
              <Button rounded="full" variant="outline" disabled={isEventReached} onClick={handlePictureRemove}>
                Удалить обложку
              </Button>
            ) : null}

            {draft.pictureAction !== "keep" ? (
              <Button rounded="full" variant="outline" disabled={isEventReached} onClick={handlePictureReset}>
                {hasExistingPicture ? "Оставить текущую обложку" : "Убрать выбранный файл"}
              </Button>
            ) : null}
          </SimpleGrid>
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}
