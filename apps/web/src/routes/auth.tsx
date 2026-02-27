import { Button, Card, Field, Input, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Notice } from "../components/notice";
import { useSession } from "../components/session-provider";
import { queryClient, usersTrpc } from "../trpc";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const session = useSession();
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const registerMutation = useMutation(
    usersTrpc.register.mutationOptions({
      onSuccess: async (result) => {
        await session.setSessionToken(result.token);
        await queryClient.invalidateQueries({ queryKey: usersTrpc.me.queryKey() });
        navigate({ to: result.user.role === "ADMIN" ? "/admin" : "/" });
      },
    }),
  );

  const loginMutation = useMutation(
    usersTrpc.login.mutationOptions({
      onSuccess: async (result) => {
        await session.setSessionToken(result.token);
        await queryClient.invalidateQueries({ queryKey: usersTrpc.me.queryKey() });
        navigate({ to: result.user.role === "ADMIN" ? "/admin" : "/" });
      },
    }),
  );

  const authError = registerMutation.error?.message ?? loginMutation.error?.message;

  return (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text
          as="h1"
          fontSize={{ base: "3xl", md: "5xl" }}
          fontFamily="'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif"
        >
          Войти или создать аккаунт
        </Text>
        <Text color="fg.muted" maxW="2xl">
          Войдите, чтобы бронировать билеты, быстрее оформлять заказы и возвращаться к своим событиям в пару кликов.
        </Text>
      </Stack>

      {session.user ? (
        <Notice title="Вы уже вошли" tone="success">
          Вы уже вошли как {session.user.name || session.user.email}. Можно сразу вернуться к афише.
        </Notice>
      ) : null}

      {authError ? <Notice title="Не удалось выполнить действие" tone="error">{authError}</Notice> : null}

      <SimpleGrid columns={{ base: 1, xl: 2 }} gap={5}>
        <Card.Root rounded="28px" bg="rgba(255, 251, 245, 0.92)" boxShadow="panel">
          <Card.Body>
            <Stack gap={5}>
              <Stack gap={1}>
                <Card.Title fontSize="2xl">Создать аккаунт</Card.Title>
                <Text color="fg.muted">Аккаунт пригодится для бронирования и быстрого оформления в следующий раз.</Text>
              </Stack>

              <Field.Root>
                <Field.Label>Имя</Field.Label>
                <Input value={registerName} onChange={(event) => setRegisterName(event.target.value)} />
              </Field.Root>

              <Field.Root required>
                <Field.Label>Email</Field.Label>
                <Input
                  type="email"
                  value={registerEmail}
                  onChange={(event) => setRegisterEmail(event.target.value)}
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label>Пароль</Field.Label>
                <Input
                  type="password"
                  value={registerPassword}
                  onChange={(event) => setRegisterPassword(event.target.value)}
                />
                <Field.HelperText>Минимум 8 символов</Field.HelperText>
              </Field.Root>

              <Button
                rounded="full"
                colorPalette="orange"
                disabled={registerMutation.isPending}
                onClick={() =>
                  void registerMutation.mutateAsync({
                    email: registerEmail,
                    password: registerPassword,
                    name: registerName.trim() || undefined,
                  })
                }
              >
                {registerMutation.isPending ? "Создаём аккаунт…" : "Зарегистрироваться"}
              </Button>
            </Stack>
          </Card.Body>
        </Card.Root>

        <Card.Root rounded="28px" bg="rgba(255, 251, 245, 0.92)" boxShadow="panel">
          <Card.Body>
            <Stack gap={5}>
              <Stack gap={1}>
                <Card.Title fontSize="2xl">Войти</Card.Title>
                <Text color="fg.muted">Если аккаунт уже есть, просто войдите и продолжайте с того места, где остановились.</Text>
              </Stack>

              <Field.Root required>
                <Field.Label>Email</Field.Label>
                <Input type="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} />
              </Field.Root>

              <Field.Root required>
                <Field.Label>Пароль</Field.Label>
                <Input
                  type="password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                />
              </Field.Root>

              <Button
                rounded="full"
                variant="outline"
                colorPalette="orange"
                disabled={loginMutation.isPending}
                onClick={() => void loginMutation.mutateAsync({ email: loginEmail, password: loginPassword })}
              >
                {loginMutation.isPending ? "Входим…" : "Войти"}
              </Button>
            </Stack>
          </Card.Body>
        </Card.Root>
      </SimpleGrid>
    </Stack>
  );
}
