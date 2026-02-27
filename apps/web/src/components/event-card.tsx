import { AspectRatio, Badge, Card, HStack, Image, LinkBox, LinkOverlay, Stack, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "@tanstack/react-router";
import type { EventRecord } from "../lib/contracts";
import { buildEventImageSrc, formatEventDate, formatPriceRub, getAvailabilityTone } from "../lib/format";

type EventCardProps = {
  event: EventRecord;
};

export function EventCard({ event }: EventCardProps) {
  const imageSrc = buildEventImageSrc(event);
  const availabilityTone = getAvailabilityTone(event);

  return (
    <Card.Root
      as={LinkBox}
      rounded="28px"
      overflow="hidden"
      borderWidth="1px"
      borderColor="rgba(90, 54, 26, 0.1)"
      bg="rgba(255, 252, 247, 0.92)"
      boxShadow="panel"
      height="100%"
      transition="transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease"
      _hover={{
        transform: "translateY(-4px)",
        boxShadow: "0 24px 56px rgba(62, 37, 18, 0.16)",
        borderColor: "rgba(196, 106, 61, 0.28)",
      }}
    >
      {imageSrc ? (
        <AspectRatio ratio={4 / 3}>
          <Image src={imageSrc} alt={event.title} objectFit="cover" />
        </AspectRatio>
      ) : null}

      <Card.Body gap={4}>
        <Stack gap={3}>
          <HStack wrap="wrap">
            <Badge colorPalette={availabilityTone} rounded="full" px={3} py={1}>
              Осталось {event.remainingTickets}
            </Badge>
            <Badge colorPalette="orange" rounded="full" px={3} py={1}>
              До {event.ticketLimitPerUser} в одни руки
            </Badge>
            {event.myReservedTickets > 0 ? (
              <Badge colorPalette="green" rounded="full" px={3} py={1}>
                У вас уже {event.myReservedTickets}
              </Badge>
            ) : null}
          </HStack>

          <Stack gap={2}>
            <Card.Title fontSize="2xl">
              <LinkOverlay asChild>
                <RouterLink to="/events/$eventId" params={{ eventId: event.id }}>
                  {event.title}
                </RouterLink>
              </LinkOverlay>
            </Card.Title>
            <Text color="fg.muted" lineClamp={3}>
              {event.description}
            </Text>
          </Stack>

          <Stack gap={1} color="fg.muted">
            <Text>{formatEventDate(event.startsAt)}</Text>
            <Text>Цена: {formatPriceRub(event.ticketPriceRub)}</Text>
            <Text>Свободных мест: {event.remainingTickets}</Text>
          </Stack>
        </Stack>
      </Card.Body>

      <Card.Footer pt={0}>
        <Text fontWeight="600" color="brand.700">
          Подробнее
        </Text>
      </Card.Footer>
    </Card.Root>
  );
}
