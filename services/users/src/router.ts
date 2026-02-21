import { USER_ROLES, createRetryingTransactionRunner, type ServiceContext } from "@packages/shared";
import { initTRPC, TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import type { OpenApiMeta } from "trpc-to-openapi";
import z from "zod";
import { signAccessToken } from "./auth";
import { Prisma } from "./generated/prisma";
import { prisma } from "./prisma";

const t = initTRPC.meta<OpenApiMeta>().context<ServiceContext>().create();

const userRoleSchema = z.enum(USER_ROLES);
const userOutputSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  role: userRoleSchema,
});

const authRequiredMessage = "Требуется авторизация";
const adminOnlyMessage = "Недостаточно прав для этого действия";
const emailSchema = z
  .string("Укажите email")
  .trim()
  .min(1, "Укажите email")
  .email("Укажите корректный email");
const passwordSchema = z
  .string("Укажите пароль")
  .min(8, "Пароль должен содержать минимум 8 символов");
const nameSchema = z
  .string("Имя заполнено некорректно")
  .trim()
  .min(1, "Имя не может быть пустым")
  .optional();

const authMiddleware = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: authRequiredMessage });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

const adminMiddleware = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: authRequiredMessage });
  }

  if (ctx.user.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: adminOnlyMessage });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

const publicProcedure = t.procedure;
const protectedProcedure = t.procedure.use(authMiddleware);
const adminProcedure = protectedProcedure.use(adminMiddleware);

const registerInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: nameSchema,
});

const authResponseSchema = z.object({
  token: z.string(),
  user: userOutputSchema,
});

const promoteUserInputSchema = z.object({
  email: emailSchema,
});

function isUniqueConstraintError(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

const runSerializableTransactionWithRetries = createRetryingTransactionRunner<Prisma.TransactionClient>(
  (operation) =>
    prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }),
);

async function createUserWithInitialRole(input: {
  email: string;
  passwordHash: string;
  name?: string;
}) {
  return runSerializableTransactionWithRetries(async (tx) => {
    const existingUsersCount = await tx.user.count();

    return tx.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        name: input.name,
        role: existingUsersCount === 0 ? "ADMIN" : "USER",
      },
    });
  });
}

export const usersRouter = t.router({
  test: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/test",
        description: "Тест",
        protect: true,
      },
    })
    .output(z.object({
      message: z.string(),
    }))
    .query(async ({ ctx }) => {
      return { message: ctx.user ? ctx.user.userId.toString() : "Не авторизован" };
    }),

  register: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/register",
        description: "Зарегистрировать нового пользователя",
        protect: false,
      },
    })
    .input(registerInputSchema)
    .output(authResponseSchema)
    .mutation(async ({ input }) => {
      const passwordHash = await bcrypt.hash(input.password, 10);

      try {
        const user = await createUserWithInitialRole({
          email: input.email,
          passwordHash,
          name: input.name,
        });

        const token = signAccessToken({ userId: user.id, email: user.email, role: user.role });

        return {
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
        };
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new TRPCError({ code: "CONFLICT", message: "Пользователь с таким email уже зарегистрирован" });
        }

        throw error;
      }
    }),

  login: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/login",
        description: "Вход в систему",
        protect: false,
      },
    })
    .input(z.object({
      email: emailSchema,
      password: passwordSchema,
    }))
    .output(authResponseSchema)
    .mutation(async ({ input }) => {
      const user = await prisma.user.findUnique({ where: { email: input.email } });
      if (!user) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Неверный email или пароль" });
      }

      const valid = await bcrypt.compare(input.password, user.passwordHash);
      if (!valid) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Неверный email или пароль" });
      }

      const token = signAccessToken({ userId: user.id, email: user.email, role: user.role });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      };
    }),

  me: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/me",
        description: "Получить информацию о пользователе",
        protect: true,
      },
    })
    .output(userOutputSchema)
    .query(async ({ ctx }) => {
      const user = await prisma.user.findUnique({ where: { id: ctx.user.userId } });
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Пользователь не найден" });
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
    }),

  promoteToAdmin: adminProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/promote-to-admin",
        description: "Выдать существующему пользователю роль администратора",
        protect: true,
      },
    })
    .input(promoteUserInputSchema)
    .output(z.object({
      user: userOutputSchema,
      requiresRelogin: z.boolean(),
    }))
    .mutation(async ({ input, ctx }) => {
      const user = await prisma.user.findUnique({ where: { email: input.email } });

      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Пользователь не найден" });
      }

      if (user.id === ctx.user.userId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Нельзя открыть доступ самому себе" });
      }

      const promotedUser = user.role === "ADMIN"
        ? user
        : await prisma.user.update({
            where: { id: user.id },
            data: { role: "ADMIN" },
          });

      return {
        user: {
          id: promotedUser.id,
          email: promotedUser.email,
          name: promotedUser.name,
          role: promotedUser.role,
        },
        requiresRelogin: true,
      };
    }),
});

export type UsersRouter = typeof usersRouter;
