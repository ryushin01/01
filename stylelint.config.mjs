/** @type {import('stylelint').Config} */
// Stylelint(CSS 린트) 설정. 표준 규칙 묶음을 쓰되, CSS 모듈의 카멜케이스 클래스 이름과 :global만 허용하도록 조정했다.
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
