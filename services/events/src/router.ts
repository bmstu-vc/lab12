import { USER_ROLES, createRetryingTransactionRunner, type ServiceContext } from "@packages/shared";
import { initTRPC, TRPCError } from "@trpc/server";
import type { OpenApiMeta } from "trpc-to-openapi";
import z from "zod";
import { Prisma } from "./generated/prisma";
import { prisma } from "./prisma";

const t = initTRPC.meta<OpenApiMeta>().context<ServiceContext>().create();

const userRoleSchema = z.enum(USER_ROLES);
const eventSelect = {
  id: true,
  title: true,
  description: true,
  pictureData: true,
  pictureContentType: true,
  startsAt: true,
  ticketPriceRub: true,
  ticketCount: true,
  ticketLimitPerUser: true,
  manualReservedTickets: true,
  createdByUserId: true,
  createdByEmail: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.EventSelect;

type EventRecord = Prisma.EventGetPayload<{ select: typeof eventSelect }>;

const eventOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  pictureBase64: z.string().nullable(),
  pictureContentType: z.string().nullable(),
  startsAt: z.string(),
  ticketPriceRub: z.number().int().min(0),
  ticketCount: z.number().int().min(1),
  ticketLimitPerUser: z.number().int().min(1),
  reservedTickets: z.number().int().min(0),
  remainingTickets: z.number().int().min(0),
  myReservedTickets: z.number().int().min(0),
  createdByUserId: z.string(),
  createdByEmail: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const authRequiredMessage = "Требуется авторизация";
const adminOnlyMessage = "Недостаточно прав для этого действия";

function requiredStringField(_label: string, missingMessage: string) {
  return z
    .string(missingMessage)
    .min(1, missingMessage);
}

function optionalStringField(label: string, emptyMessage: string, maxLength?: number) {
  let schema = z.string(`Поле «${label}» заполнено некорректно`).min(1, emptyMessage);

  if (maxLength !== undefined) {
    schema = schema.max(maxLength, `Поле «${label}» слишком длинное`);
  }

  return schema.optional();
}

function optionalNullableStringField(label: string, emptyMessage: string, maxLength?: number) {
  let schema = z.string(`Поле «${label}» заполнено некорректно`).min(1, emptyMessage);

  if (maxLength !== undefined) {
    schema = schema.max(maxLength, `Поле «${label}» слишком длинное`);
  }

  return schema.nullable().optional();
}

function integerField(label: string, requiredMessage: string, minValue: number, minMessage: string) {
  return z
    .number(requiredMessage)
    .int(`Поле «${label}» должно быть целым числом`)
    .min(minValue, minMessage);
}

const eventIdSchema = requiredStringField("идентификатор события", "Не указан идентификатор события");

const createEventInputSchema = z.object({
  title: requiredStringField("название", "Укажите название события"),
  description: requiredStringField("описание", "Укажите описание события"),
  pictureBase64: requiredStringField("изображение", "Добавьте изображение"),
  pictureContentType: optionalStringField("формат изображения", "Формат изображения не может быть пустым", 255),
  startsAt: requiredStringField("дата и время", "Укажите дату и время события"),
  ticketPriceRub: integerField("цена билета", "Укажите цену билета", 0, "Цена билета не может быть отрицательной"),
  ticketCount: integerField("количество билетов", "Укажите количество билетов", 1, "Количество билетов должно быть больше нуля"),
  ticketLimitPerUser: integerField("лимит билетов на пользователя", "Укажите лимит билетов на пользователя", 1, "Лимит билетов на пользователя должен быть больше нуля"),
});

const updateEventInputSchema = z.object({
  eventId: eventIdSchema,
  title: optionalStringField("название", "Название события не может быть пустым"),
  description: optionalStringField("описание", "Описание события не может быть пустым"),
  pictureBase64: optionalNullableStringField("изображение", "Изображение не может быть пустым"),
  pictureContentType: optionalNullableStringField("формат изображения", "Формат изображения не может быть пустым", 255),
  startsAt: optionalStringField("дата и время", "Дата и время события не могут быть пустыми"),
  ticketPriceRub: integerField("цена билета", "Укажите цену билета", 0, "Цена билета не может быть отрицательной").optional(),
  ticketCount: integerField("количество билетов", "Укажите количество билетов", 1, "Количество билетов должно быть больше нуля").optional(),
  ticketLimitPerUser: integerField("лимит билетов на пользователя", "Укажите лимит билетов на пользователя", 1, "Лимит билетов на пользователя должен быть больше нуля").optional(),
  reservedTickets: integerField("количество занятых мест", "Укажите количество занятых мест", 0, "Количество занятых мест не может быть отрицательным").optional(),
});

const reserveTicketsInputSchema = z.object({
  eventId: eventIdSchema,
  ticketQuantity: integerField("количество билетов", "Укажите количество билетов", 1, "Количество билетов должно быть больше нуля"),
});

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

const runSerializableTransactionWithRetries = createRetryingTransactionRunner<Prisma.TransactionClient>(
  (operation) =>
    prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }),
);

function parseDate(value: string): Date {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Укажите корректные дату и время события" });
  }

  return date;
}

function ensureEventIsUpcoming(date: Date, message: string): void {
  if (date.getTime() <= Date.now()) {
    throw new TRPCError({ code: "BAD_REQUEST", message });
  }
}

function ensureTicketLimits(ticketCount: number, ticketLimitPerUser: number): void {
  if (ticketLimitPerUser > ticketCount) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Лимит билетов на пользователя не может быть больше общего количества билетов",
    });
  }
}

function ensureEventUpdateHasChanges(input: z.infer<typeof updateEventInputSchema>): void {
  if (
    input.title === undefined &&
    input.description === undefined &&
    input.pictureBase64 === undefined &&
    input.pictureContentType === undefined &&
    input.startsAt === undefined &&
    input.ticketPriceRub === undefined &&
    input.ticketCount === undefined &&
    input.ticketLimitPerUser === undefined &&
    input.reservedTickets === undefined
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Укажите хотя бы одно поле для изменения",
    });
  }
}

function decodePicture(pictureBase64: string): Uint8Array<ArrayBuffer> {
  const normalized = pictureBase64.trim();
  const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  if (!base64Pattern.test(normalized)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Изображение передано в неверном формате" });
  }

  const source = Buffer.from(normalized, "base64");
  const bytes = new Uint8Array(new ArrayBuffer(source.length));
  bytes.set(source);
  return bytes as Uint8Array<ArrayBuffer>;
}

function toEventOutput(event: EventRecord, totalUserReservedTickets: number, myReservedTickets: number) {
  const reservedTickets = event.manualReservedTickets + totalUserReservedTickets;

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    pictureBase64: event.pictureData ? Buffer.from(event.pictureData).toString("base64") : null,
    pictureContentType: event.pictureContentType,
    startsAt: event.startsAt.toISOString(),
    ticketPriceRub: event.ticketPriceRub,
    ticketCount: event.ticketCount,
    ticketLimitPerUser: event.ticketLimitPerUser,
    reservedTickets,
    remainingTickets: Math.max(event.ticketCount - reservedTickets, 0),
    myReservedTickets,
    createdByUserId: event.createdByUserId,
    createdByEmail: event.createdByEmail,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

async function getReservationTotals(tx: Prisma.TransactionClient, eventId: string) {
  const aggregate = await tx.eventReservation.aggregate({
    where: { eventId },
    _sum: { quantity: true },
  });

  return aggregate._sum.quantity ?? 0;
}

export const eventsRouter = t.router({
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
      role: userRoleSchema.nullable(),
    }))
    .query(async ({ ctx }) => {
      return {
        message: ctx.user ? ctx.user.userId : "Не авторизован",
        role: ctx.user?.role ?? null,
      };
    }),

  list: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/events",
        description: "Список событий",
        protect: false,
      },
    })
    .input(z.object({
      includePast: z.boolean().default(true),
      limit: z
        .number("Лимит заполнен некорректно")
        .int("Лимит должен быть целым числом")
        .min(1, "Лимит должен быть не меньше 1")
        .max(100, "Лимит должен быть не больше 100")
        .default(50),
    }).optional())
    .output(z.array(eventOutputSchema))
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 50;
      const events = await prisma.event.findMany({
        where: input?.includePast === false ? { startsAt: { gt: new Date() } } : undefined,
        orderBy: { startsAt: "asc" },
        take: limit,
        select: eventSelect,
      });

      if (events.length === 0) {
        return [];
      }

      const eventIds = events.map((event) => event.id);
      const [reservationTotals, userReservations] = await Promise.all([
        prisma.eventReservation.groupBy({
          by: ["eventId"],
          where: { eventId: { in: eventIds } },
          _sum: { quantity: true },
        }),
        ctx.user
          ? prisma.eventReservation.findMany({
              where: {
                eventId: { in: eventIds },
                userId: ctx.user.userId,
              },
              select: {
                eventId: true,
                quantity: true,
              },
            })
          : Promise.resolve([]),
      ]);

      const totalsByEventId = new Map(reservationTotals.map((entry) => [entry.eventId, entry._sum.quantity ?? 0]));
      const userReservationsByEventId = new Map(userReservations.map((entry) => [entry.eventId, entry.quantity]));

      return events.map((event) => {
        const totalUserReservedTickets = totalsByEventId.get(event.id) ?? 0;
        const myReservedTickets = userReservationsByEventId.get(event.id) ?? 0;
        return toEventOutput(event, totalUserReservedTickets, myReservedTickets);
      });
    }),

  getById: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/events/by-id",
        description: "Получить событие по идентификатору",
        protect: false,
      },
    })
    .input(z.object({
      eventId: eventIdSchema,
    }))
    .output(eventOutputSchema)
    .query(async ({ ctx, input }) => {
      const event = await prisma.event.findUnique({
        where: { id: input.eventId },
        select: eventSelect,
      });

      if (!event) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Событие не найдено" });
      }

      const [totalUserReservedTickets, currentUserReservation] = await Promise.all([
        prisma.eventReservation.aggregate({
          where: { eventId: event.id },
          _sum: { quantity: true },
        }),
        ctx.user
          ? prisma.eventReservation.findUnique({
              where: {
                eventId_userId: {
                  eventId: event.id,
                  userId: ctx.user.userId,
                },
              },
              select: { quantity: true },
            })
          : Promise.resolve(null),
      ]);

      return toEventOutput(
        event,
        totalUserReservedTickets._sum.quantity ?? 0,
        currentUserReservation?.quantity ?? 0,
      );
    }),

  create: adminProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/events",
        description: "Создать событие",
        protect: true,
      },
    })
    .input(createEventInputSchema)
    .output(eventOutputSchema)
    .mutation(async ({ ctx, input }) => {
      const startsAt = parseDate(input.startsAt);
      ensureEventIsUpcoming(startsAt, "Дата события должна быть в будущем");
      ensureTicketLimits(input.ticketCount, input.ticketLimitPerUser);

      const event = await prisma.event.create({
        data: {
          title: input.title,
          description: input.description,
          pictureData: decodePicture(input.pictureBase64),
          pictureContentType: input.pictureContentType,
          startsAt,
          ticketPriceRub: input.ticketPriceRub,
          ticketCount: input.ticketCount,
          ticketLimitPerUser: input.ticketLimitPerUser,
          createdByUserId: ctx.user.userId,
          createdByEmail: ctx.user.email,
        },
        select: eventSelect,
      });

      return toEventOutput(event, 0, 0);
    }),

  update: adminProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/events/update",
        description: "Изменить событие и статистику бронирования",
        protect: true,
      },
    })
    .input(updateEventInputSchema)
    .output(eventOutputSchema)
    .mutation(async ({ input, ctx }) => {
      ensureEventUpdateHasChanges(input);

      const updatedEvent = await runSerializableTransactionWithRetries(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: eventSelect,
        });

        if (!event) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Событие не найдено" });
        }

        ensureEventIsUpcoming(event.startsAt, "Нельзя редактировать событие после его начала");

        const [totalUserReservedTickets, currentUserReservation] = await Promise.all([
          getReservationTotals(tx, event.id),
          tx.eventReservation.findUnique({
            where: {
              eventId_userId: {
                eventId: event.id,
                userId: ctx.user.userId,
              },
            },
            select: { quantity: true },
          }),
        ]);
        const nextTicketCount = input.ticketCount ?? event.ticketCount;
        const nextTicketLimitPerUser = input.ticketLimitPerUser ?? event.ticketLimitPerUser;
        ensureTicketLimits(nextTicketCount, nextTicketLimitPerUser);

        const desiredReservedTickets = input.reservedTickets ?? (event.manualReservedTickets + totalUserReservedTickets);
        if (desiredReservedTickets < totalUserReservedTickets) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Нельзя указать занятых мест меньше, чем уже забронировано пользователями",
          });
        }

        if (desiredReservedTickets > nextTicketCount) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Количество занятых мест не может превышать общее количество билетов",
          });
        }

        const data: Prisma.EventUpdateInput = {
          manualReservedTickets: desiredReservedTickets - totalUserReservedTickets,
        };

        if (input.title !== undefined) {
          data.title = input.title;
        }

        if (input.description !== undefined) {
          data.description = input.description;
        }

        if (input.startsAt !== undefined) {
          const startsAt = parseDate(input.startsAt);
          ensureEventIsUpcoming(startsAt, "Дата события должна быть в будущем");
          data.startsAt = startsAt;
        }

        if (input.ticketPriceRub !== undefined) {
          data.ticketPriceRub = input.ticketPriceRub;
        }

        if (input.ticketCount !== undefined) {
          data.ticketCount = input.ticketCount;
        }

        if (input.ticketLimitPerUser !== undefined) {
          data.ticketLimitPerUser = input.ticketLimitPerUser;
        }

        if (input.pictureBase64 !== undefined) {
          if (input.pictureBase64 === null) {
            data.pictureData = null;
            data.pictureContentType = null;
          } else {
            data.pictureData = decodePicture(input.pictureBase64);
            data.pictureContentType = input.pictureContentType === undefined ? event.pictureContentType : input.pictureContentType;
          }
        } else if (input.pictureContentType !== undefined) {
          if (!event.pictureData) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Нельзя указать формат изображения без самой обложки" });
          }

          data.pictureContentType = input.pictureContentType;
        }

        const nextEvent = await tx.event.update({
          where: { id: event.id },
          data,
          select: eventSelect,
        });

        return {
          event: nextEvent,
          totalUserReservedTickets,
          myReservedTickets: currentUserReservation?.quantity ?? 0,
        };
      });

      return toEventOutput(updatedEvent.event, updatedEvent.totalUserReservedTickets, updatedEvent.myReservedTickets);
    }),

  reserveTickets: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/events/reserve",
        description: "Забронировать билеты",
        protect: true,
      },
    })
    .input(reserveTicketsInputSchema)
    .output(z.object({
      event: eventOutputSchema,
      reservedNow: z.number().int().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const reservationResult = await runSerializableTransactionWithRetries(async (tx) => {
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: eventSelect,
        });

        if (!event) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Событие не найдено" });
        }

        ensureEventIsUpcoming(event.startsAt, "После начала события бронирование недоступно");

        const [totalUserReservedTickets, existingReservation] = await Promise.all([
          getReservationTotals(tx, event.id),
          tx.eventReservation.findUnique({
            where: {
              eventId_userId: {
                eventId: event.id,
                userId: ctx.user.userId,
              },
            },
          }),
        ]);

        const currentUserReservedTickets = existingReservation?.quantity ?? 0;
        const nextUserReservedTickets = currentUserReservedTickets + input.ticketQuantity;
        if (nextUserReservedTickets > event.ticketLimitPerUser) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Превышен лимит билетов на одного пользователя",
          });
        }

        const currentReservedTickets = event.manualReservedTickets + totalUserReservedTickets;
        if (currentReservedTickets + input.ticketQuantity > event.ticketCount) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Недостаточно свободных билетов",
          });
        }

        await tx.eventReservation.upsert({
          where: {
            eventId_userId: {
              eventId: event.id,
              userId: ctx.user.userId,
            },
          },
          create: {
            eventId: event.id,
            userId: ctx.user.userId,
            userEmail: ctx.user.email,
            quantity: input.ticketQuantity,
          },
          update: {
            quantity: {
              increment: input.ticketQuantity,
            },
            userEmail: ctx.user.email,
          },
        });

        return {
          event,
          totalUserReservedTickets: totalUserReservedTickets + input.ticketQuantity,
          myReservedTickets: nextUserReservedTickets,
        };
      });

      return {
        event: toEventOutput(
          reservationResult.event,
          reservationResult.totalUserReservedTickets,
          reservationResult.myReservedTickets,
        ),
        reservedNow: input.ticketQuantity,
      };
    }),
});

export type EventsRouter = typeof eventsRouter;
