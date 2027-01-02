"use client";

/**
 * 인트로에서 내려갈 지역 고르기. 행성 지도에서 지점을 고르고 저장한다.
 */
import { Button, HStack, Stack, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { INTRO_REGIONS, type IntroRegion, isDemo } from "@/shared/config";
import { HudFrame } from "@/shared/ui";
import { updateRegion } from "../api/update-region";
import { PlanetMap } from "./planet-scenes";

// 지도 위의 자리. 지역이 늘면 여기에 자리를 더한다.
const PLACES: Record<IntroRegion["id"], { x: number; z: number }> = {
  gwanghwamun: { x: 3, z: 3 },
};

export function RegionView({ region }: { region: IntroRegion }) {
  const t = useTranslations("admin.region");
  const ti = useTranslations("intro.regions");
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(region.id);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const chosen = INTRO_REGIONS.find((item) => item.id === picked);

  const save = () =>
    startTransition(async () => {
      if (!chosen) return;
      const result = await updateRegion(chosen.id);
      setMessage({
        ok: result.ok,
        text: result.ok ? t("saved", { name: ti(chosen.id) }) : t("failed"),
      });
      if (result.ok && !isDemo) router.refresh();
    });

  return (
    <>
      <PlanetMap
        title={t("title")}
        help={t("help")}
        sites={INTRO_REGIONS.map(({ id }) => ({ id, name: ti(id), ...PLACES[id] }))}
        selected={picked}
        onSelect={(id) => {
          setPicked(id);
          setMessage(null);
        }}
      />
      <HudFrame color="fg" bg="bg.panel" px="6" py="6">
        <HStack justify="space-between" gap="6" wrap="wrap">
          <Stack gap="1">
            <Text color="fg.muted">{t("current", { name: ti(region.id) })}</Text>
            <Text fontSize="xl" fontWeight="600">
              {chosen ? ti(chosen.id) : t("none")}
            </Text>
          </Stack>
          <HStack gap="4" wrap="wrap">
            <Text
              role={message?.ok === false ? "alert" : "status"}
              color={message?.ok === false ? "danger" : "success"}
            >
              {message?.text}
            </Text>
            <Button
              rounded="full"
              bg="accent.solid"
              color="accent.contrast"
              disabled={pending || !chosen}
              onClick={save}
            >
              {t("save")}
            </Button>
          </HStack>
        </HStack>
      </HudFrame>
    </>
  );
}
