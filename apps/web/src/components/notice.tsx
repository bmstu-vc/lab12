import { Box, Text } from "@chakra-ui/react";
import type { PropsWithChildren } from "react";

type NoticeTone = "error" | "success" | "info";

const toneStyles: Record<NoticeTone, { bg: string; border: string; color: string }> = {
  error: {
    bg: "rgba(170, 46, 37, 0.08)",
    border: "rgba(170, 46, 37, 0.28)",
    color: "#7a221d",
  },
  success: {
    bg: "rgba(17, 99, 89, 0.08)",
    border: "rgba(17, 99, 89, 0.24)",
    color: "#0e4f48",
  },
  info: {
    bg: "rgba(196, 106, 61, 0.08)",
    border: "rgba(196, 106, 61, 0.22)",
    color: "#7e351f",
  },
};

type NoticeProps = PropsWithChildren<{
  title: string;
  tone?: NoticeTone;
}>;

export function Notice({ children, title, tone = "info" }: NoticeProps) {
  return (
    <Box
      borderWidth="1px"
      borderColor={toneStyles[tone].border}
      bg={toneStyles[tone].bg}
      color={toneStyles[tone].color}
      rounded="24px"
      px={{ base: 4, md: 5 }}
      py={4}
    >
      <Text fontWeight="700" mb={children ? 1 : 0}>
        {title}
      </Text>
      {children ? (
        <Text fontSize="sm" lineHeight="1.6">
          {children}
        </Text>
      ) : null}
    </Box>
  );
}
