import { Button, Card, Field, Input, SimpleGrid, Stack, Text, Textarea } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type ChangeEvent } from "react";
import { AdminEventEditor } from "../components/admin-event-editor";
import { Notice } from "../components/notice";
import { useSession } from "../components/session-provider";
import type { EventRecord } from "../lib/contracts";
import { readImageFile } from "../lib/file";
import { fromDateTimeLocalValue } from "../lib/format";
import { queryClient, eventsTrpc, usersTrpc } from "../trpc";

const AdminPage = observer(function AdminPage() {
  const navigate = useNavigate();
  const session = useSession();
  const [promoteEmail, setPromoteEmail] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pictureBase64, setPictureBase64] = useState("");
  const [pictureContentType, setPictureContentType] = useState("");
  const [pictureFileName, setPictureFileName] = useState<string | null>(null);
  const [pictureInputKey, setPictureInputKey] = useState(0);
  const [isReadingPicture, setIsReadingPicture] = useState(false);
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [ticketPriceRub, setTicketPriceRub] = useState("1500");
  const [ticketCount, setTicketCount] = useState("120");
  const [ticketLimitPerUser, setTicketLimitPerUser] = useState("4");
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  const eventsQuery = useQuery(eventsTrpc.list.queryOptions({ includePast: true, limit: 100 }));

  const promoteMutation = useMutation(
    usersTrpc.promoteToAdmin.mutationOptions({
      onSuccess: (result) => {
        setLastMessage(`Для ${result.user.email} открыт доступ к кабинету организатора.`);
        setPromoteEmail("");
      },
    }),
  );

  const createEventMutation = useMutation(
    eventsTrpc.create.mutationOptions({
      onSuccess: async () => {
        setLastMessage("Событие опубликовано.");
        setTitle("");
        setDescription("");
        setPictureBase64("");
        setPictureContentType("");
        setPictureFileName(null);
        setPictureInputKey((current) => current + 1);
        setCreateFormError(null);
        setStartsAt("");
        setTicketPriceRub("1500");
        setTicketCount("120");
        setTicketLimitPerUser("4");
        await queryClient.invalidateQueries();
      },
    }),
  );

  const updateEventMutation = useMutation(
    eventsTrpc.update.mutationOptions({
      onSuccess: async () => {
        setLastMessage("Изменения сохранены.");
        await queryClient.invalidateQueries();
      },
    }),
  );

  const handlePictureChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    setCreateFormError(null);

    if (!file) {
      setPictureBase64("");
      setPictureContentType("");
      setPictureFileName(null);
      return;
    }

    setIsReadingPicture(true);

    try {
      const picture = await readImageFile(file);
      setPictureBase64(picture.base64);
      setPictureContentType(picture.contentType ?? "");
      setPictureFileName(file.name);
    } catch (error) {
      setPictureBase64("");
      setPictureContentType("");
      setPictureFileName(null);
      setCreateFormError(error instanceof Error ? error.message : "Не удалось обработать файл.");
    } finally {
      setIsReadingPicture(false);
    }
  };

  if (session.isSessionPending) {
    return <Notice title="Открываем кабинет">Секунду, проверяем доступ.</Notice>;
  }

  if (!session.isAuthenticated) {
    return (
      <Stack gap={4}>
        <Notice title="Нужна авторизация" tone="error">
          Войдите, чтобы открыть кабинет организатора.
        </Notice>
        <Button rounded="full" colorPalette="orange" onClick={() => navigate({ to: "/auth" })}>
          Перейти ко входу
        </Button>
      </Stack>
    );
  }

  if (!session.isAdmin) {
    return (
      <Notice title="Недостаточно прав" tone="error">
        Эта страница доступна только организаторам.
      </Notice>
    );
  }

  const events = (eventsQuery.data as EventRecord[] | undefined) ?? [];
  const mutationError =
    createFormError ??
    promoteMutation.error?.message ??
    createEventMutation.error?.message ??
    updateEventMutation.error?.message ??
    eventsQuery.error?.message;

  return (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text
          as="h1"
          fontSize={{ base: "3xl", md: "5xl" }}
          fontFamily="'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif"
        >
          Кабинет организатора
        </Text>
        <Text color="fg.muted" maxW="3xl">
          Добавляйте события, обновляйте информацию и следите за количеством доступных мест.
        </Text>
      </Stack>

      {lastMessage ? <Notice title="Готово" tone="success">{lastMessage}</Notice> : null}
      {mutationError ? <Notice title="Что-то пошло не так" tone="error">{mutationError}</Notice> : null}

      <SimpleGrid columns={{ base: 1, xl: 2 }} gap={5}>
        <Card.Root rounded="28px" bg="rgba(255, 251, 245, 0.92)" boxShadow="panel">
          <Card.Body>
            <Stack gap={4}>
              <Card.Title fontSize="2xl">Доступ для команды</Card.Title>
              <Text color="fg.muted">Укажите email сотрудника, чтобы открыть ему доступ к управлению событиями.</Text>
              <Field.Root required>
                <Field.Label>Email сотрудника</Field.Label>
                <Input value={promoteEmail} onChange={(event) => setPromoteEmail(event.target.value)} />
              </Field.Root>
              <Button
                rounded="full"
                colorPalette="orange"
                disabled={promoteMutation.isPending}
                onClick={() => void promoteMutation.mutateAsync({ email: promoteEmail })}
              >
                {promoteMutation.isPending ? "Открываем доступ…" : "Открыть доступ"}
              </Button>
            </Stack>
          </Card.Body>
        </Card.Root>

        <Card.Root rounded="28px" bg="rgba(255, 251, 245, 0.92)" boxShadow="panel">
          <Card.Body>
            <Stack gap={4}>
              <Card.Title fontSize="2xl">Добавить событие</Card.Title>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <Field.Root required>
                  <Field.Label>Название</Field.Label>
                  <Input value={title} onChange={(event) => setTitle(event.target.value)} />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Дата и время</Field.Label>
                  <Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Цена, RUB</Field.Label>
                  <Input
                    type="number"
                    min={0}
                    value={ticketPriceRub}
                    onChange={(event) => setTicketPriceRub(event.target.value)}
                  />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Всего билетов</Field.Label>
                  <Input type="number" min={1} value={ticketCount} onChange={(event) => setTicketCount(event.target.value)} />
                </Field.Root>
                <Field.Root required>
                  <Field.Label>Лимит на пользователя</Field.Label>
                  <Input
                    type="number"
                    min={1}
                    value={ticketLimitPerUser}
                    onChange={(event) => setTicketLimitPerUser(event.target.value)}
                  />
                </Field.Root>
              </SimpleGrid>

              <Field.Root required>
                <Field.Label>Описание</Field.Label>
                <Textarea minH="120px" value={description} onChange={(event) => setDescription(event.target.value)} />
              </Field.Root>

              <Field.Root required>
                <Field.Label>Изображение</Field.Label>
                <Input
                  key={pictureInputKey}
                  type="file"
                  accept="image/*"
                  pt="1"
                  onChange={(event) => void handlePictureChange(event)}
                />
                <Field.HelperText>
                  Загрузите обложку события в формате JPG, PNG, WebP или другом поддерживаемом формате.
                </Field.HelperText>
                {pictureFileName ? (
                  <Text fontSize="sm" color="fg.muted">
                    Выбран файл: {pictureFileName}
                  </Text>
                ) : null}
              </Field.Root>

              <Button
                rounded="full"
                colorPalette="orange"
                disabled={createEventMutation.isPending || isReadingPicture}
                onClick={() => {
                  if (!pictureBase64) {
                    setCreateFormError("Добавьте изображение для события.");
                    return;
                  }

                  setCreateFormError(null);

                  void createEventMutation.mutateAsync({
                    title,
                    description,
                    pictureBase64,
                    pictureContentType: pictureContentType || undefined,
                    startsAt: fromDateTimeLocalValue(startsAt),
                    ticketPriceRub: Number(ticketPriceRub),
                    ticketCount: Number(ticketCount),
                    ticketLimitPerUser: Number(ticketLimitPerUser),
                  });
                }}
              >
                {isReadingPicture ? "Обрабатываем изображение…" : createEventMutation.isPending ? "Публикуем…" : "Опубликовать"}
              </Button>
            </Stack>
          </Card.Body>
        </Card.Root>
      </SimpleGrid>

      <Stack gap={4}>
        <Text fontSize="2xl" fontWeight="700">
          Все события
        </Text>

        {events.length === 0 && !eventsQuery.isPending ? (
          <Notice title="Пока ничего не опубликовано">Добавьте первое событие через форму выше.</Notice>
        ) : null}

        <Stack gap={5}>
          {events.map((event) => (
            <AdminEventEditor
              key={event.id}
              event={event}
              isSaving={updateEventMutation.isPending}
              onSave={(input) => updateEventMutation.mutateAsync(input)}
            />
          ))}
        </Stack>
      </Stack>
    </Stack>
  );
});

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});
