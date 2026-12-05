/** @type {import('stylelint').Config} */
export default {
  extends: ["stylelint-config-standard"],
  rules: {
    // CSS 모듈 클래스 이름은 카멜케이스(styles.heroTitle)로 쓴다.
    "selector-class-pattern": null,
    "keyframes-name-pattern": null,
    // CSS 모듈의 :global()은 표준 의사 클래스가 아니다.
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global", "local"] }],
  },
};
