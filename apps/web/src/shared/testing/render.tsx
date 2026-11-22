import { ChakraProvider } from "@chakra-ui/react";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { messages } from "../i18n";
import { system } from "../ui/theme";

/** Chakra와 한국어 메시지를 감싸서 그린다. */
export function renderWithProviders(ui: ReactElement, locale: "ko" | "en" = "ko") {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="Asia/Seoul">
      <ChakraProvider value={system}>{ui}</ChakraProvider>
    </NextIntlClientProvider>,
  );
}
