"use client";

/**
 * 스토어 첫 화면의 사진 벽. 상품 사진 384장이 빈틈없이 깔리고, 아래 반원 다이얼이 지금 보는 사진의 값을 가리킨다.
 * 굴리면 가까워지고 멀어지며, 끌면 움직이고, 누르면 크게 열린다. 기준(가격·카테고리·색·스타일)을 바꾸면 보던 사진을 가운데 둔 채 다시 늘어선다.
 * 그리기와 손 움직임은 lib/wall-engine이 맡는다. 키보드와 화면 낭독기는 가운데의 "크게 보기" 버튼과 화살표 키로 쓴다.
 */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { LuArrowDown, LuLayoutGrid, LuMinus, LuPlus, LuVolume2, LuVolumeX } from "react-icons/lu";
import { formatKrw, pick, useCatalog } from "@/entities/product";
import { createTick } from "../lib/tick";
import { createWall, type Wall } from "../lib/wall-engine";
import { arrange, CRITERIA, type Criterion, dialMarks, type Photo, photosOf } from "../model/wall";
import { PhotoView } from "./photo-view";
import styles from "./photo-wall.module.css";

// 시작 안내를 이 탭에서 이미 닫았는지
const BEGUN_KEY = "zero1-wall";
// 가까이 보는 크기(px)
const CLOSE_TILE = 150;

const isCriterion = (value: string): value is Criterion =>
  CRITERIA.some((criterion) => criterion === value);

export function PhotoWall() {
  const locale = useLocale();
  const t = useTranslations("shop.wall");
  const tCategory = useTranslations("categories");
  const tStyle = useTranslations("styles");
  const catalog = useCatalog();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const centerRef = useRef<HTMLButtonElement>(null);
  const wallRef = useRef<Wall | null>(null);
  const tickRef = useRef<ReturnType<typeof createTick> | null>(null);
  const [criterion, setCriterion] = useState<Criterion>("price");
  const [picked, setPicked] = useState<Photo | null>(null);
  const [open, setOpen] = useState<Photo | null>(null);
  const [begun, setBegun] = useState(false);
  const [sound, setSound] = useState(false);

  const photos = photosOf(catalog);
  const ordered = arrange(photos, criterion);

  const won = (value: number) => formatKrw(value, locale === "en" ? "en" : "ko");
  const nameOf = (photo: Photo) => pick(photo.product.name, locale);
  // 다이얼 가운데에 크게 적을 값
  const valueText = (photo: Photo, by: Criterion) => {
    switch (by) {
      case "price":
        return won(photo.price);
      case "category":
        return tCategory(`${photo.product.category}.name`);
      case "tone":
        return t(`tones.${photo.tone}`);
      case "style":
        return tStyle(photo.product.styles[0] ?? "minimal");
    }
  };

  const setHash = (hash: string) =>
    window.history.replaceState(window.history.state, "", hash || window.location.pathname);

  const show = (photo: Photo) => {
    setOpen(photo);
    setPicked(photo);
    setHash(`#${photo.id}`);
  };
  const sortBy = (next: Criterion) => {
    setCriterion(next);
    setHash(next === "price" ? "" : `#${next}`);
  };
  const closeView = () => {
    setOpen(null);
    setHash(criterion === "price" ? "" : `#${criterion}`);
    centerRef.current?.focus({ preventScroll: true });
  };
  const begin = () => {
    setBegun(true);
    try {
      sessionStorage.setItem(BEGUN_KEY, "1");
    } catch {
      // 저장소를 못 쓰면 다음에도 시작 안내가 나온다.
    }
    wallRef.current?.zoom(3.2);
    centerRef.current?.focus({ preventScroll: true });
  };
  // 뜻밖의 상품: 지금 사진이 아닌 아무 사진으로 다가간다.
  const surprise = () => {
    const others = ordered.filter((photo) => photo.product.slug !== picked?.product.slug);
    const photo = others[Math.floor(Math.random() * others.length)];
    if (!photo) return;
    setBegun(true);
    setPicked(photo);
    wallRef.current?.goTo(photo, CLOSE_TILE);
  };
  const toggleSound = () => {
    if (!sound) tickRef.current ??= createTick();
    setSound(!sound);
  };

  const onPick = useEffectEvent((photo: Photo) => setPicked(photo));
  const onOpen = useEffectEvent((photo: Photo) => {
    if (begun) show(photo);
  });
  const onTick = useEffectEvent(() => {
    if (sound) tickRef.current?.play();
  });
  // 주소에 적힌 기준이나 사진으로 시작한다.
  const fromHash = useEffectEvent(() => {
    const hash = window.location.hash.slice(1);
    const photo = photos.find(({ id }) => id === hash);
    if (isCriterion(hash)) setCriterion(hash);
    if (photo) {
      setPicked(photo);
      setOpen(photo);
      wallRef.current?.goTo(photo);
    }
    if (hash || sessionStorage.getItem(BEGUN_KEY)) {
      setBegun(true);
      wallRef.current?.zoom(3.2);
    }
  });
  const place = useEffectEvent(() => {
    const marks = dialMarks(ordered, criterion).map(({ column, photo }) => ({
      column,
      text: valueText(photo, criterion),
    }));
    wallRef.current?.arrange(ordered, marks, picked);
    if (!picked) setPicked(ordered[16 * 12 + 6] ?? null);
  });
  const paint = useEffectEvent(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const style = getComputedStyle(canvas);
    const color = (name: string) => style.getPropertyValue(name).trim();
    wallRef.current?.paint(
      {
        paper: color("--paper"),
        ink: color("--ink"),
        soft: color("--soft"),
        needle: color("--needle"),
      },
      style.fontFamily,
    );
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const wall = createWall({
      canvas,
      calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onPick: (photo) => onPick(photo),
      onOpen: (photo) => onOpen(photo),
      onTick: () => onTick(),
    });
    wallRef.current = wall;
    place();
    paint();
    fromHash();
    // 밝은 화면·어두운 화면이 바뀌면 캔버스 색도 다시 읽는다.
    const theme = new MutationObserver(() => paint());
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => {
      theme.disconnect();
      wall?.dispose();
      wallRef.current = null;
      tickRef.current?.close();
      tickRef.current = null;
    };
  }, []);

  // 기준이나 관리자가 고친 가격이 바뀌면 다시 늘어놓는다.
  // biome-ignore lint/correctness/useExhaustiveDependencies: place는 늘 최신 값을 읽고, 여기 적은 값이 바뀔 때만 돌아야 한다.
  useEffect(() => {
    place();
  }, [criterion, catalog, locale]);

  useEffect(() => {
    wallRef.current?.pause(open !== null);
  }, [open]);

  // 화살표는 사진 옮기기, +·−는 크기, E는 뜻밖의 상품. 벽에 초점이 있을 때만 받는다.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || open) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (step) wallRef.current?.move(step[0] ?? 0, step[1] ?? 0);
    else if (event.key === "+" || event.key === "=") wallRef.current?.zoom(1.35);
    else if (event.key === "-") wallRef.current?.zoom(1 / 1.35);
    else if (event.key.toLowerCase() === "e") surprise();
    else return;
    event.preventDefault();
  };

  return (
    <section
      className={`${styles.wall} ${begun ? "" : styles.waiting}`}
      aria-label={t("label")}
      id="photo-wall"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 안의 버튼에서 올라온 키만 받는다. */}
      <div className={styles.stage} onKeyDown={onKeyDown}>
        <div aria-hidden="true">
          <canvas ref={canvasRef} className={styles.canvas} data-testid="photo-wall" />
        </div>
        {/* 키보드로 고르는 버튼. 평소에는 보이지 않고, 초점이 오면 고른 사진에 테두리가 생긴다. */}
        <button
          ref={centerRef}
          type="button"
          className={styles.center}
          aria-describedby="photo-wall-help"
          onFocus={(event) => wallRef.current?.frame(event.currentTarget.matches(":focus-visible"))}
          onBlur={() => wallRef.current?.frame(false)}
          onClick={() => picked && show(picked)}
        >
          {picked ? t("openPhoto", { name: nameOf(picked), price: won(picked.price) }) : t("label")}
        </button>
        <p id="photo-wall-help" className={styles.hidden}>
          {t("help")}
        </p>
        <div className={styles.dial}>
          <p className={styles.value} aria-hidden="true">
            {picked ? valueText(picked, criterion) : " "}
          </p>
          <p className={styles.name} aria-hidden="true">
            {picked ? nameOf(picked) : " "}
          </p>
          <fieldset className={styles.criteria}>
            <legend className={styles.hidden}>{t("sortBy")}</legend>
            {CRITERIA.map((key) => (
              <button
                key={key}
                type="button"
                className={styles.criterion}
                aria-pressed={key === criterion}
                onClick={() => sortBy(key)}
              >
                {t(`criteria.${key}`)}
              </button>
            ))}
          </fieldset>
        </div>
        <div className={styles.left}>
          <a className={styles.chip} href="#shop-list">
            <LuArrowDown aria-hidden="true" />
            {t("list")}
          </a>
        </div>
        <div className={styles.right}>
          <button
            type="button"
            className={styles.chip}
            aria-label={t("zoomOut")}
            onClick={() => wallRef.current?.zoom(1 / 1.5)}
          >
            <LuMinus aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.chip}
            aria-label={t("zoomIn")}
            onClick={() => wallRef.current?.zoom(1.5)}
          >
            <LuPlus aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.chip}
            aria-label={t("overview")}
            onClick={() => wallRef.current?.overview()}
          >
            <LuLayoutGrid aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={sound}
            aria-label={t("sound")}
            onClick={toggleSound}
          >
            {sound ? <LuVolume2 aria-hidden="true" /> : <LuVolumeX aria-hidden="true" />}
          </button>
          <button type="button" className={`${styles.chip} ${styles.wide}`} onClick={surprise}>
            {t("surprise")}
            <span className={styles.key} aria-hidden="true">
              E
            </span>
          </button>
        </div>
        {begun ? null : (
          <div className={styles.start}>
            <h1>{t("title")}</h1>
            <p>{t("subtitle")}</p>
            <button type="button" className={styles.begin} onClick={begin}>
              {t("begin")}
            </button>
          </div>
        )}
        {begun ? <h1 className={styles.hidden}>{t("title")}</h1> : null}
      </div>
      {open ? (
        <PhotoView
          photo={open}
          ordered={ordered}
          tags={CRITERIA.map((key) => ({ key, text: valueText(open, key) }))}
          onShow={show}
          onClose={closeView}
          onTag={(key) => {
            wallRef.current?.goTo(open);
            setOpen(null);
            sortBy(key);
          }}
        />
      ) : null}
    </section>
  );
}
