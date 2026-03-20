import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Heading,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useLocation, useNavigate } from "@tanstack/react-router";
import type { PropsWithChildren } from "react";
import { useSession } from "./session-provider";

type NavItem = {
  label: string;
  to: "/" | "/auth" | "/admin";
  visible: boolean;
};

export const AppShell = observer(function AppShell({ children }: PropsWithChildren) {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();

  const navItems: NavItem[] = [
    { label: "Афиша", to: "/", visible: true },
    { label: "Войти", to: "/auth", visible: !session.isAuthenticated },
    { label: "Кабинет организатора", to: "/admin", visible: session.isAdmin },
  ];

  return (
    <Box minH="100vh" position="relative">
      <Box
        position="fixed"
        insetX="0"
        top="0"
        height="96px"
        bg="linear-gradient(180deg, rgba(251, 247, 240, 0.95), rgba(251, 247, 240, 0))"
        pointerEvents="none"
        zIndex="base"
      />

      <Container maxW="7xl" px={{ base: 4, md: 6 }} py={{ base: 5, md: 6 }} position="relative">
        <Box
          borderWidth="1px"
          borderColor="rgba(94, 62, 36, 0.12)"
          bg="rgba(255, 251, 245, 0.76)"
          backdropFilter="blur(18px)"
          rounded="32px"
          boxShadow="float"
          overflow="hidden"
        >
          <Flex
            align={{ base: "flex-start", lg: "center" }}
            direction={{ base: "column", lg: "row" }}
            gap={4}
            justify="space-between"
            px={{ base: 5, md: 8 }}
            py={{ base: 5, md: 6 }}
          >
            <Stack gap={1}>
              <Text fontSize="xs" textTransform="uppercase" letterSpacing="0.32em" color="brand.600">
                Билеты онлайн
              </Text>
              <Heading
                size={{ base: "lg", md: "xl" }}
                fontFamily="'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif"
              >
                Афиша города
              </Heading>
            </Stack>

            <Stack gap={3} align={{ base: "stretch", lg: "flex-end" }}>
              <HStack wrap="wrap" justify={{ base: "flex-start", lg: "flex-end" }}>
                {navItems
                  .filter((item) => item.visible)
                  .map((item) => (
                    <Button
                      key={item.to}
                      size="sm"
                      rounded="full"
                      variant={location.pathname === item.to ? "solid" : "outline"}
                      colorPalette={location.pathname === item.to ? "orange" : "gray"}
                      onClick={() => navigate({ to: item.to })}
                    >
                      {item.label}
                    </Button>
                  ))}
              </HStack>

              <HStack
                align={{ base: "flex-start", lg: "center" }}
                justify={{ base: "space-between", lg: "flex-end" }}
                flexWrap="wrap"
                gap={3}
              >
                {session.user ? (
                  <>
                    <HStack gap={2} wrap="wrap">
                      <Badge rounded="full" px={3} py={1} colorPalette={session.isAdmin ? "orange" : "green"}>
                        {session.isAdmin ? "Организатор" : "Пользователь"}
                      </Badge>
                      <Text fontWeight="600">{session.user.name || session.user.email}</Text>
                    </HStack>

                    <Button rounded="full" variant="ghost" colorPalette="orange" onClick={session.clearSession}>
                      Выйти
                    </Button>
                  </>
                ) : (
                  <Text color="fg.muted">
                    {session.isSessionPending ? "Проверяем вход…" : "Войдите, чтобы бронировать билеты."}
                  </Text>
                )}
              </HStack>
            </Stack>
          </Flex>

          <Separator borderColor="rgba(94, 62, 36, 0.1)" />

          <Box px={{ base: 4, md: 8 }} py={{ base: 5, md: 8 }}>
            {children}
          </Box>
        </Box>
      </Container>
    </Box>
  );
});
