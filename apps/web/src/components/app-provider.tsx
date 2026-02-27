import { ChakraProvider, Theme } from "@chakra-ui/react";
import type { PropsWithChildren } from "react";
import { system } from "../theme";

export function AppProvider({ children }: PropsWithChildren) {
  return (
    <ChakraProvider value={system}>
      <Theme appearance="light" hasBackground>
        {children}
      </Theme>
    </ChakraProvider>
  );
}
