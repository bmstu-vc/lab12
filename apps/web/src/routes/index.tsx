import { Box, Button, Input, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useDeferredValue, useState } from "react";
import { EventCard } from "../components/event-card";
import { Notice } from "../components/notice";
import { useSession } from "../components/session-provider";
import type { EventRecord } from "../lib/contracts";
import { formatEventDate } from "../lib/format";
import { eventsTrpc } from "../trpc";

const HomePage = observer(function HomePage() {
  const navigate = useNavigate();
  const session = useSession();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const eventsQuery = useQuery(eventsTrpc.list.queryOptions({ includePast: true, limit: 100 }));
  const events = [ ...((eventsQuery.data as EventRecord[] | undefined) ?? []) ].sort(
    (left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  );
  const filteredEvents = events.filter((event) => {
    if (!deferredSearch) {
      return true;
    }

    return `${event.title} ${event.description}`.toLowerCase().includes(deferredSearch);
  });

  const upcomingEvents = events.filter((event) => new Date(event.startsAt).getTime() > Date.now());

  return (
    <Stack gap={{ base: 6, md: 8 }}>
      <Box
        rounded="32px"
        overflow="hidden"
        position="relative"
        px={{ base: 5, md: 8 }}
        py={{ base: 6, md: 10 }}
        bg="linear-gradient(135deg, rgba(196, 106, 61, 0.16), rgba(17, 99, 89, 0.1) 62%, rgba(255, 255, 255, 0.85))"
        borderWidth="1px"
        borderColor="rgba(95, 56, 30, 0.12)"
      >
        <Stack gap={6} maxW="4xl">
          <Stack gap={3}>
            <Text textTransform="uppercase" letterSpacing="0.32em" fontSize="xs" color="brand.700">
              Афиша недели
            </Text>
            <Text
              as="h1"
              fontFamily="'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif"
              fontSize={{ base: "4xl", md: "6xl" }}
              lineHeight={{ base: "1.05", md: "0.98" }}
            >
              Куда сходить в ближайшие дни
            </Text>
            <Text fontSize={{ base: "md", md: "lg" }} maxW="2xl" color="fg.muted">
              Концерты, выставки и вечерние программы в одном месте. Выбирайте событие, смотрите даты и бронируйте
              места заранее.
            </Text>
          </Stack>

          <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
            <Box rounded="24px" bg="rgba(255,255,255,0.76)" px={4} py={4} borderWidth="1px" borderColor="rgba(95, 56, 30, 0.1)">
              <Text fontSize="sm" color="fg.muted">Всего событий</Text>
              <Text fontSize="3xl" fontWeight="700">{events.length}</Text>
            </Box>
            <Box rounded="24px" bg="rgba(255,255,255,0.76)" px={4} py={4} borderWidth="1px" borderColor="rgba(95, 56, 30, 0.1)">
              <Text fontSize="sm" color="fg.muted">Будущих событий</Text>
              <Text fontSize="3xl" fontWeight="700">{upcomingEvents.length}</Text>
            </Box>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={3} maxW="lg">
            <Button rounded="full" size="lg" colorPalette="orange" onClick={() => navigate({ to: "/auth" })}>
              {session.isAuthenticated ? "Сменить аккаунт" : "Войти или зарегистрироваться"}
            </Button>
            <Button
              rounded="full"
              size="lg"
              variant="outline"
              onClick={() => navigate({ to: session.isAdmin ? "/admin" : "/auth" })}
            >
              {session.isAdmin ? "Кабинет организатора" : "Организаторам"}
            </Button>
          </SimpleGrid>
        </Stack>
      </Box>

      {eventsQuery.error ? <Notice title="Не удалось загрузить афишу" tone="error">{eventsQuery.error.message}</Notice> : null}

      <Stack gap={4}>
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Поиск по событиям"
          rounded="full"
          bg="rgba(255,255,255,0.76)"
          borderColor="rgba(95, 56, 30, 0.16)"
          size="lg"
        />

        {!eventsQuery.isPending && upcomingEvents[0] ? (
          <Notice title="Ближайшее событие">
            {upcomingEvents[0].title} — {formatEventDate(upcomingEvents[0].startsAt)}
          </Notice>
        ) : null}
      </Stack>

      {eventsQuery.isPending ? (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={5}>
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} height="420px" rounded="28px" />
          ))}
        </SimpleGrid>
      ) : filteredEvents.length > 0 ? (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={5}>
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </SimpleGrid>
      ) : (
        <Notice title="Ничего не найдено">
          Попробуйте изменить запрос или загляните позже.
        </Notice>
      )}
    </Stack>
  );
});

export const Route = createFileRoute("/")({
  component: HomePage,
});
