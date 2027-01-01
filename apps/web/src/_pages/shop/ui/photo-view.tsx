"use client";

/**
 * 사진 벽에서 누른 사진을 크게 보는 창. 가운데에 사진, 왼쪽 아래에 이름과 상세 링크, 오른쪽 아래에 꼬리표.
 * 꼬리표를 누르면 창을 닫고 그 기준으로 벽을 다시 늘어놓는다. 네이티브 <dialog>라 초점 가두기와 Escape를 브라우저가 맡는다.
 */
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { LuArrowLeft, LuArrowRight, LuX } from "react-icons/lu";
import { PriceTag, pick } from "@/entities/product";
import { type Criterion, type Photo, ROWS, wrap } from "../model/wall";
import styles from "./photo-wall.module.css";

interface Props {
  photo: Photo;
  ordered: readonly Photo[];
  tags: { key: Criterion; text: string }[];
  onShow: (photo: Photo) => void;
  onClose: () => void;
  onTag: (key: Criterion) => void;
}

const fileOf = ({ id }: Photo) => `/wall/shots/${id}.webp`;

export function PhotoView({ photo, ordered, tags, onShow, onClose, onTag }: Props) {
  const locale = useLocale();
  const t = useTranslations("shop.wall");
  const ref = useRef<HTMLDialogElement>(null);
  const at = ordered.findIndex(({ id }) => id === photo.id);
  // 벽에서 옆 칸에 있는 사진
  const beside = (step: number) => ordered[wrap(at + step * ROWS, ordered.length)];
  const before = beside(-1);
  const after = beside(1);
  const name = pick(photo.product.name, locale);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.view}
      aria-label={t("viewLabel", { name })}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" && before) onShow(before);
        if (event.key === "ArrowRight" && after) onShow(after);
      }}
    >
      <div
        className={styles.glow}
        style={{ backgroundImage: `url(${fileOf(photo)})` }}
        aria-hidden="true"
      />
      {before && after ? (
        <div className={styles.sides} aria-hidden="true">
          {[before, after].map((side) => (
            // biome-ignore lint/performance/noImgElement: 이 앱은 그림 최적화를 쓰지 않는다.
            <img key={side.id} src={fileOf(side)} alt="" />
          ))}
        </div>
      ) : null}
      {/* biome-ignore lint/performance/noImgElement: 이 앱은 그림 최적화를 쓰지 않는다. */}
      <img key={photo.id} className={styles.big} src={fileOf(photo)} alt={name} />
      <div className={styles.about} aria-live="polite">
        <h2>{name}</h2>
        <p>{pick(photo.product.summary, locale)}</p>
        <PriceTag product={photo.product} />
        <NextLink className={styles.go} href={`/shop/products/${photo.product.slug}`}>
          {t("goProduct")}
        </NextLink>
      </div>
      <fieldset className={styles.tags}>
        <legend className={styles.hidden}>{t("tags")}</legend>
        {tags.map(({ key, text }) => (
          <button key={key} type="button" className={styles.tag} onClick={() => onTag(key)}>
            {text}
          </button>
        ))}
      </fieldset>
      <div className={styles.viewTop}>
        <button
          type="button"
          className={styles.chip}
          aria-label={t("previous")}
          onClick={() => before && onShow(before)}
        >
          <LuArrowLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.chip}
          aria-label={t("next")}
          onClick={() => after && onShow(after)}
        >
          <LuArrowRight aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.chip}
          aria-label={t("close")}
          onClick={() => ref.current?.close()}
        >
          <LuX aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
