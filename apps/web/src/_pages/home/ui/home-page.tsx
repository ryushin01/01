/**
 * 메인 화면(`/`). 서버 컴포넌트가 내용을 전부 그려 두고(HTML만으로 읽을 수 있다),
 * 움직임은 맨 아래의 클라이언트 컴포넌트들(HomeMotion 등)이 나중에 붙인다. 자바스크립트가 꺼져도 내용은 그대로 있다.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ViewTransition } from "react";
import * as z from "zod/mini";
import {
  CATEGORIES,
  categoryTitleTransitionName,
  findProduct,
  ProductEditsProvider,
  ProductName,
  ProductPrice,
  pick,
  productImagePath,
  productsIn,
} from "@/entities/product";
import { productEdits } from "@/entities/product/index.server";
import { introRegion, isDemo } from "@/shared/config";
import { siteUrl } from "@/shared/config/index.server";
import { INTRO_REGION_KEY, readSetting } from "@/shared/db";
import { JsonLdScript, pageMetadata, websiteJsonLd } from "@/shared/seo";
import { SkipLink } from "@/shared/ui";
import { DescentIntro, INTRO_BOOT_SCRIPT } from "./descent-intro";
import { GridHover } from "./grid-hover";
import { HeroChat } from "./hero-chat";
import styles from "./home.module.css";
import { HomeCursor } from "./home-cursor";
import { HomeLang } from "./home-lang";
import { HomeMotion } from "./home-motion";

// "이번 주 추천" 세 점(가운데가 강조). 목록에서 이름이 바뀌었거나 지워진 상품은 건너뛴다.
const PICK_SLUGS = ["orbit-01-black", "meridian-navy-suit", "graduated-link-necklace"] as const;
// 가로 스크롤 장식 다섯 장(LokAI의 element-9·4·5·6·7)과 원본 크기
const HSCROLL_IMAGES = [
  { element: 9, width: 484, height: 493 },
  { element: 4, width: 425, height: 356 },
  { element: 5, width: 160, height: 369 },
  { element: 6, width: 150, height: 150 },
  { element: 7, width: 146, height: 143 },
] as const;

// 탭 제목·설명·공유 카드
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("intro");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: tc("brandLong"),
    description: t("subtitle"),
    path: "/",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

// 번역 파일에서 꺼낸 대화 장면·단계 목록의 모양. t.raw()는 타입을 모르는 값을 주므로 zod로 확인하고 쓴다.
const scenariosSchema = z.array(
  z.object({
    user1: z.string(),
    ai1: z.string(),
    user2: z.string(),
    ai2: z.string(),
    artifactName: z.string(),
    artifactDetail: z.string(),
  }),
);

const phasesSchema = z.array(z.object({ title: z.string(), items: z.array(z.string()) }));

// 소개 구역의 수치 세 칸(번역 키 spec1~spec3)
const SPECS = [1, 2, 3] as const;

/**
 * 주소로 오면 달에서 매장까지 내려오는 인트로가 위에 덮이고(끝까지 내려가면 스토어로, 건너뛰면 메인으로),
 * 그 아래에 LokAI 구성을 옮긴 메인이 있다. 메인은 서버가 전부 그려 두어 인트로 없이도 내용이 그대로 있다.
 */
export async function HomePage() {
  const region = introRegion(isDemo ? null : await readSetting(INTRO_REGION_KEY));
  // 묶음별 번역 함수
  const locale = await getLocale();
  const t = await getTranslations("home");
  const ti = await getTranslations("intro");
  const tc = await getTranslations("common");
  const tCat = await getTranslations("categories");
  const tStyles = await getTranslations("styles");
  const tNav = await getTranslations("common.nav");
  // 배열·객체 모양의 문구는 t.raw로 꺼내 zod로 검사한다.
  const scenarios = scenariosSchema.parse(t.raw("hero.scenarios"));
  const phases = phasesSchema.parse(t.raw("hscroll.phases"));

  // 관리자가 고친 이름·정가(서버 모드). 정적 데모는 브라우저 데모 DB에서 읽으므로 빈 값을 넘긴다.
  const edits = isDemo ? {} : await productEdits();
  // 추천 상품 셋(없는 것은 걸러 낸다)과 카테고리 카드 여섯 장(카테고리의 첫 상품 그림을 쓴다)
  const picks = PICK_SLUGS.map((slug) => findProduct(slug)).filter(
    (product) => product !== undefined,
  );
  const cards = CATEGORIES.flatMap((category) => {
    const first = productsIn(category)[0];
    return first ? [{ category, slug: first.slug }] : [];
  });
  // 바닥 메뉴: 모든 화면 축으로 가는 링크
  const footerLinks = [
    { href: "/shop", label: tNav("shop") },
    { href: "/event", label: tNav("event") },
    { href: "/consult", label: tNav("consult") },
    { href: "/recommend", label: tNav("recommend") },
    { href: "/admin", label: tNav("admin") },
  ];

  return (
    <>
      {/* 인트로를 보여 줄지(주소로 옴·새로 고침) 숨길지(사이트 안에서 돌아옴·동작 줄이기)를 첫 그림 전에 정하는 작은 스크립트 */}
      <script>{INTRO_BOOT_SCRIPT}</script>
      {/* 자바스크립트가 꺼진 브라우저에서는 인트로를 아예 숨긴다(닫을 방법이 없으므로). */}
      <noscript>
        <style>{"[data-intro-overlay]{display:none!important}"}</style>
      </noscript>
      {/* 검색 엔진용 구조화 데이터 */}
      <JsonLdScript
        data={websiteJsonLd({
          baseUrl: siteUrl(),
          name: tc("brandLong"),
          description: tc("tagline"),
        })}
      />
      <DescentIntro
        label={ti("label")}
        region={region}
        title={ti("title")}
        line={ti("line")}
        hint={ti("hint")}
        skip={ti("skip")}
        place={ti(`regions.${region.id}`)}
        route={ti("route")}
        source={ti("source")}
        enter={ti("enter")}
      />
      {/* 본문 바로가기 */}
      <SkipLink label={tc("skipToContent")} />
      {/* 메인 전용 메뉴(쇼핑몰 틀의 머리글과 다른 디자인) */}
      <header className={styles.nav}>
        <Link href="/" className={styles.navLogo} aria-label={tNav("home")}>
          01
        </Link>
        <nav className={styles.navLinks} aria-label={t("nav.label")}>
          <Link href="/shop" className={styles.navLink}>
            {tNav("shop")}
          </Link>
          <Link href="/event" className={styles.navLink}>
            {tNav("event")}
          </Link>
          <Link href="/consult" className={styles.navLink}>
            {tNav("consult")}
          </Link>
          <HomeLang />
        </nav>
      </header>

      {/* 본문. data-home-page: 인트로가 inert를 걸고 메인 연출이 요소를 찾는 기준 */}
      <main id="main" tabIndex={-1} className={styles.page} data-home-page>
        {/* ── 히어로: 큰 제목 "01", 태그 셋, 상담 창, 한 줄 소개와 버튼 ── */}
        <section className={styles.hero} data-hero-section>
          <GridHover />
          <div className={styles.heroGrid} data-hero-grid>
            <div className={styles.heroTitle}>
              <h1 data-hero="title">01</h1>
              <div className={styles.heroIcon} aria-hidden="true" data-hero="icon" />
            </div>
            <div className={styles.heroTags}>
              {[t("hero.tag1"), t("hero.tag2"), t("hero.tag3")].map((tag) => (
                <p key={tag} className="sub label" data-hero="tag">
                  {tag}
                </p>
              ))}
            </div>
            <HeroChat
              scenarios={scenarios}
              tab={t("hero.chatTab")}
              hints={[t("hero.hintDrag"), t("hero.hintSize")]}
              placeholder={t("hero.chatPlaceholder")}
              label={t("hero.chatLabel")}
            />
            <div className={styles.heroBottom}>
              <p className={styles.heroSub} data-hero="sub">
                {t("hero.subtitleLine1")}
                <br />
                {t("hero.subtitleLine2")}
              </p>
              <Link href="/shop" className={`${styles.btn} ${styles.heroCta}`} data-hero="cta">
                {t("hero.cta")}
              </Link>
            </div>
          </div>
        </section>

        {/* ── 가로 스크롤 장면: 화면에 고정되고, 아래 스페이서의 높이만큼 스크롤하는 동안 옆으로 지나간다 ── */}
        <section className={styles.hscroll} data-hscroll>
          <div className={styles.hscrollContainer}>
            <div className={styles.hscrollScroll} data-hscroll-scroll>
              <div className={styles.hscrollIntro}>
                <h2 className={styles.hscrollHeadline} data-hscroll-headline>
                  {t("hscroll.headline")}
                </h2>
              </div>
              <div className={styles.hscrollHeader}>
                <ol className={styles.roadmap} style={{ listStyle: "none", margin: "0 0 1.5rem" }}>
                  {phases.map((phase, index) => (
                    <li key={phase.title} className={styles.roadmapPhase}>
                      <span className={styles.roadmapNum}>{index + 1}</span>
                      <span className={styles.roadmapTitle}>{phase.title}</span>
                      {phase.items.map((item) => (
                        <span key={item} className={styles.roadmapItem}>
                          {item}
                        </span>
                      ))}
                    </li>
                  ))}
                </ol>
                <h2 data-hscroll-title>{t("hscroll.title")}</h2>
              </div>
              {HSCROLL_IMAGES.map(({ element, width, height }, index) => (
                <div
                  key={element}
                  className={`${styles.hscrollImg} ${styles[`hscrollImg${index + 1}`] ?? ""}`}
                  aria-hidden="true"
                  data-hscroll-img
                >
                  <Image
                    src={`/images/elements/element-${element}.svg`}
                    alt=""
                    width={width}
                    height={height}
                    unoptimized
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* 스페이서: 내용은 없고 스크롤할 거리만 만든다. */}
        <div className={styles.hscrollSpacer} data-hscroll-spacer />

        <div className={styles.afterScroll}>
          {/* ── 소개 ── */}
          <section className={styles.section} id="about">
            <div className={styles.sectionColSm} />
            <div className={styles.sectionColLg}>
              <div className={styles.sectionCopy}>
                <div className={styles.revealStack} data-reveal-copy="children">
                  <h2>
                    {t("mission.headlineLine1")}
                    <br />
                    {t("mission.headlineLine2")}
                  </h2>
                  <p>
                    {t("mission.bodyLine1")}
                    <br />
                    {t("mission.bodyLine2")}
                  </p>
                </div>
                <div className={styles.specs}>
                  {SPECS.map((n) => (
                    <div key={n} className={styles.spec}>
                      <h3>{t(`mission.spec${n}Title`)}</h3>
                      <p className="sub label">{t(`mission.spec${n}Label`)}</p>
                    </div>
                  ))}
                </div>
                <div className={styles.sectionLink}>
                  <Link
                    href="/shop"
                    className={`${styles.btn} ${styles.inlineCta}`}
                    data-section-link
                  >
                    {t("mission.cta")}
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* ── 카테고리 카드 여섯 장(스크롤하면 겹쳐 쌓인다). 카드 제목이 카테고리로 가는 링크다. ── */}
          <div className={styles.cards}>
            {cards.map(({ category, slug }) => (
              <article key={category} className={styles.card} data-card>
                <div className={styles.cardLeft}>
                  <div className={styles.cardMeta}>
                    <p className={`${styles.cardSub} label sub`}>{tCat(`${category}.planet`)}</p>
                    <div className={styles.cardCopy} data-card-copy>
                      <p>{tCat(`${category}.blurb`)}</p>
                      <span className={`${styles.cardView} label sub`}>{t("cards.view")} →</span>
                    </div>
                  </div>
                  {/* 화면 전환: 이 제목이 카테고리 화면의 제목(h1)으로 이어진다(같은 전환 이름). */}
                  <ViewTransition
                    name={categoryTitleTransitionName(category)}
                    share="category-title"
                    default="none"
                  >
                    <h3 className={styles.cardHeader} data-card-header>
                      <Link href={`/shop/category/${category}`}>{tCat(`${category}.name`)}</Link>
                    </h3>
                  </ViewTransition>
                </div>
                <div className={styles.cardImg} data-card-img>
                  <Image
                    src={productImagePath(slug)}
                    alt=""
                    fill
                    sizes="(max-width: 1000px) 100vw, 50vw"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              </article>
            ))}
          </div>

          {/* ── 한 문장 강조 ── */}
          <section className={styles.highlight} data-highlight>
            <div className={styles.highlightCopy}>
              <div data-reveal-copy>
                <h2>
                  {t("highlight.line1")}
                  <br />
                  {t("highlight.line2")}
                </h2>
              </div>
            </div>
          </section>

          {/* ── 이번 주 추천 세 점 ── */}
          <section className={styles.picks} id="picks">
            <div className={styles.picksHeader}>
              <div className={styles.revealStack} data-reveal-copy="children">
                <p className="sub label">{t("picks.label")}</p>
                <h2>{t("picks.headline")}</h2>
              </div>
              <div className={styles.picksBadges}>
                <span className={styles.picksBadge}>{t("picks.badge1")}</span>
                <span className={styles.picksBadge}>{t("picks.badge2")}</span>
              </div>
            </div>
            <ProductEditsProvider edits={edits}>
              <div className={styles.picksGrid} data-picks-grid>
                {picks.map((product, index) => {
                  const pro = index === 1;
                  const style = product.styles[0];
                  return (
                    <div
                      key={product.slug}
                      className={`${styles.pick} ${pro ? styles.pickPro : ""}`}
                      data-pick
                    >
                      {pro ? <span className={styles.pickBadge}>{t("picks.popular")}</span> : null}
                      <h3>{tCat(`${product.category}.name`)}</h3>
                      <p className={styles.pickUsecase}>
                        <ProductName product={product} />
                      </p>
                      <div className={styles.pickBox}>
                        <p className={styles.pickLabel}>{t("picks.price")}</p>
                        <p className={styles.pickValue}>
                          <ProductPrice product={product} kind="sale" />
                        </p>
                      </div>
                      <div className={styles.pickRow}>
                        <div className={styles.pickCell}>
                          <p className={styles.pickLabel}>{t("picks.original")}</p>
                          <p className={styles.pickCellValue}>
                            <ProductPrice product={product} kind="original" />
                          </p>
                        </div>
                        <div className={styles.pickCell}>
                          <p className={styles.pickLabel}>{t("picks.discount")}</p>
                          <p className={styles.pickCellValue}>
                            {product.discountRate > 0
                              ? `${product.discountRate}%`
                              : t("picks.none")}
                          </p>
                        </div>
                      </div>
                      <div className={styles.pickBox}>
                        <p className={styles.pickLabel}>{t("picks.style")}</p>
                        <p className={styles.pickCellValue}>{style ? tStyles(style) : "—"}</p>
                        <p className={styles.pickNote}>{pick(product.material, locale)}</p>
                      </div>
                      <ul className={styles.pickSpecs}>
                        <li>
                          <span className={styles.specLabel}>{t("picks.category")}</span>
                          <span className={styles.specValue}>
                            {tCat(`${product.category}.name`)}
                          </span>
                        </li>
                        <li>
                          <span className={styles.specLabel}>{t("picks.stock")}</span>
                          <span className={styles.specValue}>
                            {t("picks.stockCount", { count: product.stock })}
                          </span>
                        </li>
                        <li>
                          <span className={styles.specLabel}>{t("picks.shipping")}</span>
                          <span className={styles.specValue}>{t("picks.shippingValue")}</span>
                        </li>
                      </ul>
                      {/* 버튼 글자는 셋 다 "자세히 보기"라서, 스크린 리더용으로 상품 이름을 덧붙인다. */}
                      <Link href={`/shop/products/${product.slug}`} className={styles.btn}>
                        {t("picks.cta")}
                        <span className={styles.srOnly}>
                          {" · "}
                          <ProductName product={product} />
                        </span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </ProductEditsProvider>
          </section>

          {/* ── 상담·추천으로 가는 링크 ── */}
          <section className={styles.contact} id="contact">
            <div className={styles.contactInner}>
              <div className={styles.contactInfo}>
                <div className={styles.revealStack} data-reveal-copy="children">
                  <p className="sub label">{t("contact.label")}</p>
                  <h2>{t("contact.headline")}</h2>
                  <p>{t("contact.body")}</p>
                </div>
              </div>
              <div className={styles.contactLinks} data-fade-in>
                <Link href="/consult" className={styles.contactLink}>
                  {t("contact.consult")}
                  <span aria-hidden="true">→</span>
                </Link>
                <Link href="/recommend" className={styles.contactLink}>
                  {t("contact.recommend")}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* ── 바닥 메뉴와 출처 ── */}
      <footer className={styles.footer} data-footer>
        <nav aria-label={t("footer.menu")}>
          <ul className={styles.footerList}>
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={styles.footerLink}>
                  <div className={styles.footerText} data-footer-text>
                    <div className={styles.footerTextContent}>
                      <h2 className={styles.footerHeading}>{link.label}</h2>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.footerCopy}>
          <div className={styles.footerLeft}>
            <div className={styles.footerText} data-footer-text>
              <div className={styles.footerTextContent}>
                <p className={styles.footerNote}>{t("footer.copyright")}</p>
              </div>
            </div>
            <div className={styles.footerLegal}>
              <a
                href="https://github.com/ryushin01/01"
                rel="noreferrer"
                className={styles.footerLegalLink}
              >
                {t("footer.github")}
              </a>
            </div>
            <p className={`${styles.footerNote} ${styles.footerCredits}`}>{t("credits")}</p>
          </div>
          <div className={styles.footerRight}>
            <div className={styles.footerText} data-footer-text>
              <div className={styles.footerTextContent}>
                <p className={styles.footerNote}>{t("footer.location")}</p>
              </div>
            </div>
          </div>
        </div>
      </footer>
      {/* 연출 담당(화면에 내용을 그리지 않는다) */}
      <HomeCursor />
      <HomeMotion />
    </>
  );
}
