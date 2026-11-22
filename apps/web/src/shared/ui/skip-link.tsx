import { Link } from "@chakra-ui/react";

export function SkipLink({ label }: { label: string }) {
  return (
    <Link
      href="#main"
      position="absolute"
      left="4"
      top="-20"
      zIndex="skipLink"
      bg="accent.solid"
      color="accent.contrast"
      px="4"
      py="2"
      rounded="md"
      fontWeight="700"
      _focusVisible={{ top: "4" }}
    >
      {label}
    </Link>
  );
}
