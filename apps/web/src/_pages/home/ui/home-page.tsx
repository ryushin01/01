import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import {
  CATEGORIES,
  findProduct,
  formatKrw,
  pick,
  productImagePath,
  productsIn,
  salePrice,
} from "@/entities/product";
import { siteUrl } from "@/shared/config/index.server";
import { JsonLdScript, pageMetadata, websiteJsonLd } from "@/shared/seo";
import { SkipLink } from "@/shared/ui";
import { CourtZeroIntro, INTRO_BOOT_SCRIPT } from "./court-zero-intro";
import { GridHover } from "./grid-hover";
import { HeroChat } from "./hero-chat";
import styles from "./home.module.css";
import { HomeCursor } from "./home-cursor";
import { HomeLang } from "./home-lang";
import { HomeMotion } from "./home-motion";

/** 메인 "이번 주 추천" 세 점(가운데가 강조). 바뀐 이름·삭제는 건너뛴다. */
const PICK_SLUGS = ["orbit-01-black", "meridian-navy-suit", "graduated-link-necklace"] as const;
/** 가로 스크롤 장식(LokAI element-9·4·5·6·7) */
const HSCROLL_IMAGES = [
  { element: 9, width: 484, height: 493 },
  { element: 4, width: 425, height: 356 },
  { element: 5, width: 160, height: 369 },
  { element: 6, width: 150, height: 150 },
  { element: 7, width: 146, height: 143 },
] as const;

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

const SPECS = [1, 2, 3] as const;

/**
 * 메인 `/`: 첫 방문에는 COURT ZERO 인트로가 위에 덮여 약 4초 뒤 사라지고(건너뛰기·동작 줄이기·재방문은 바로),
 * 그 아래에 LokAI 구성을 옮긴 메인이 있다. 메인은 서버가 전부 그려 두어 인트로 없이도 내용이 그대로 있다.
 */
export async function HomePage() {
  const locale = await getLocale();
  const t = await getTranslations("home");
  const ti = await getTranslations("intro");
  const tc = await getTranslations("common");
  const tCat = await getTranslations("categories");
  const tStyles = await getTranslations("styles");
  const tNav = await getTranslations("common.nav");
  const scenarios = scenariosSchema.parse(t.raw("hero.scenarios"));
  const phases = phasesSchema.parse(t.raw("hscroll.phases"));

  const picks = PICK_SLUGS.map((slug) => findProduct(slug)).filter(
    (product) => product !== undefined,
  );
  const cards = CATEGORIES.flatMap((category) => {
    const first = productsIn(category)[0];
    return first ? [{ category, slug: first.slug }] : [];
  });
  const footerLinks = [
    { href: "/shop", label: tNav("shop") },
    { href: "/event", label: tNav("event") },
    { href: "/consult", label: tNav("consult") },
    { href: "/recommend", label: tNav("recommend") },
    { href: "/admin", label: tNav("admin") },
  ];

  return (
    <>
      {/* 인트로를 보여 줄지(첫 방문) 숨길지(재방문·동작 줄이기)를 첫 그림 전에 정한다 */}
      <script>{INTRO_BOOT_SCRIPT}</script>
      <noscript>
        <style>{"[data-intro-overlay]{display:none!important}"}</style>
      </noscript>
      <JsonLdScript
        data={websiteJsonLd({
          baseUrl: siteUrl(),
          name: tc("brandLong"),
          description: tc("tagline"),
        })}
      />
      <CourtZeroIntro
        label={ti("label")}
        start={ti("start")}
        skip={ti("skip")}
        about={ti("about")}
      />
      <SkipLink label={tc("skipToContent")} />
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

      <main id="main" tabIndex={-1} className={styles.page} data-home-page>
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
        <div className={styles.hscrollSpacer} data-hscroll-spacer />

        <div className={styles.afterScroll}>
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
                  <h3 className={styles.cardHeader} data-card-header>
                    <Link href={`/shop/category/${category}`}>{tCat(`${category}.name`)}</Link>
                  </h3>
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
            <div className={styles.picksGrid} data-picks-grid>
              {picks.map((product, index) => {
                const sale = salePrice(product);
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
                    <p className={styles.pickUsecase}>{pick(product.name, locale)}</p>
                    <div className={styles.pickBox}>
                      <p className={styles.pickLabel}>{t("picks.price")}</p>
                      <p className={styles.pickValue}>
                        {formatKrw(sale, locale === "en" ? "en" : "ko")}
                      </p>
                    </div>
                    <div className={styles.pickRow}>
                      <div className={styles.pickCell}>
                        <p className={styles.pickLabel}>{t("picks.original")}</p>
                        <p className={styles.pickCellValue}>
                          {formatKrw(product.price, locale === "en" ? "en" : "ko")}
                        </p>
                      </div>
                      <div className={styles.pickCell}>
                        <p className={styles.pickLabel}>{t("picks.discount")}</p>
                        <p className={styles.pickCellValue}>
                          {product.discountRate > 0 ? `${product.discountRate}%` : t("picks.none")}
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
                        <span className={styles.specValue}>{tCat(`${product.category}.name`)}</span>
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
                    <Link href={`/shop/products/${product.slug}`} className={styles.btn}>
                      {t("picks.cta")}
                      <span className={styles.srOnly}> · {pick(product.name, locale)}</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>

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
      <HomeCursor />
      <HomeMotion />
    </>
  );
}
