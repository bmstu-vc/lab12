import { AspectRatio, Badge, Button, Card, Field, Image, Input, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Notice } from "../components/notice";
import { useSession } from "../components/session-provider";
import type { EventRecord } from "../lib/contracts";
import { buildEventImageSrc, formatEventDate, formatPriceRub } from "../lib/format";
import { queryClient, eventsTrpc } from "../trpc";

const EventPage = observer(function EventPage() {
  const navigate = useNavigate();
  const session = useSession();
  const { eventId } = Route.useParams();
  const [quantity, setQuantity] = useState("1");

  const eventQuery = useQuery(eventsTrpc.getById.queryOptions({ eventId }));
  const reserveMutation = useMutation(
    eventsTrpc.reserveTickets.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
      },
    }),
  );

  if (eventQuery.isPending) {
    return <Skeleton height="520px" rounded="32px" />;
  }

  if (eventQuery.error) {
    return <Notice title="Не удалось загрузить событие" tone="error">{eventQuery.error.message}</Notice>;
  }

  const event = eventQuery.data as EventRecord;
  const imageSrc = buildEventImageSrc(event);
  const reserveError = reserveMutation.error?.message;
  const eventDateReached = new Date(event.startsAt).getTime() <= Date.now();
  const maxReservableForUser = Math.max(
    0,
    Math.min(event.remainingTickets, event.ticketLimitPerUser - event.myReservedTickets),
  );

  return (
    <Stack gap={6}>
      <Button rounded="full" variant="ghost" width="fit-content" onClick={() => navigate({ to: "/" })}>
        ← Назад к афише
      </Button>

      <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
        <Card.Root rounded="32px" overflow="hidden" boxShadow="panel" bg="rgba(255, 251, 245, 0.92)">
          {imageSrc ? (
            <AspectRatio ratio={4 / 3}>
              <Image src={imageSrc} alt={event.title} objectFit="cover" />
            </AspectRatio>
          ) : null}
          <Card.Body>
            <Stack gap={4}>
              <Stack gap={2}>
                <Text
                  as="h1"
                  fontSize={{ base: "3xl", md: "5xl" }}
                  fontFamily="'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif"
                  lineHeight="1.02"
                >
                  {event.title}
                </Text>
                <Text color="fg.muted">{event.description}</Text>
              </Stack>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                <BoxStat label="Когда" value={formatEventDate(event.startsAt)} />
                <BoxStat label="Цена" value={formatPriceRub(event.ticketPriceRub)} />
                <BoxStat label="Осталось" value={`${event.remainingTickets} из ${event.ticketCount}`} />
                <BoxStat label="Забронировано вами" value={`${event.myReservedTickets}`} />
              </SimpleGrid>

              <Badge rounded="full" px={3} py={1} colorPalette="orange" width="fit-content">
                До {event.ticketLimitPerUser} билетов в одни руки
              </Badge>
            </Stack>
          </Card.Body>
        </Card.Root>

        <Card.Root rounded="32px" bg="rgba(255, 251, 245, 0.92)" boxShadow="panel">
          <Card.Body>
            <Stack gap={5}>
              <Card.Title fontSize="2xl">Бронирование</Card.Title>
              <Text color="fg.muted">
                Стоимость указана для справки. Доступность мест подтверждается при бронировании.
              </Text>

              {reserveError ? <Notice title="Не удалось забронировать" tone="error">{reserveError}</Notice> : null}

              {!session.isAuthenticated ? (
                <Notice title="Войдите, чтобы продолжить">
                  Только авторизованный пользователь может забронировать билеты.
                </Notice>
              ) : eventDateReached ? (
                <Notice title="Бронирование закрыто">
                  Дата события уже наступила, новые бронирования недоступны.
                </Notice>
              ) : maxReservableForUser <= 0 ? (
                <Notice title="Лимит исчерпан">
                  Либо билеты закончились, либо вы уже достигли своего лимита по этому событию.
                </Notice>
              ) : (
                <Stack gap={4}>
                  <Field.Root required>
                    <Field.Label>Количество билетов</Field.Label>
                    <Input
                      type="number"
                      min={1}
                      max={maxReservableForUser}
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                    />
                  </Field.Root>

                  <Button
                    rounded="full"
                    colorPalette="orange"
                    disabled={reserveMutation.isPending}
                    onClick={() =>
                      void reserveMutation.mutateAsync({
                        eventId,
                        ticketQuantity: Number(quantity),
                      })
                    }
                  >
                    {reserveMutation.isPending ? "Бронируем…" : "Забронировать"}
                  </Button>
                </Stack>
              )}
            </Stack>
          </Card.Body>
        </Card.Root>
      </SimpleGrid>
    </Stack>
  );
});

export const Route = createFileRoute("/events/$eventId")({
  component: EventPage,
});

type BoxStatProps = {
  label: string;
  value: string;
};

function BoxStat({ label, value }: BoxStatProps) {
  return (
    <Stack
      gap={1}
      rounded="24px"
      borderWidth="1px"
      borderColor="rgba(90, 54, 26, 0.12)"
      bg="rgba(255,255,255,0.72)"
      px={4}
      py={4}
    >
      <Text fontSize="sm" color="fg.muted">
        {label}
      </Text>
      <Text fontWeight="700">{value}</Text>
    </Stack>
  );
}
