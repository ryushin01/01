# 보안 정책

## 취약점 제보

- 저장소 **Security 탭 → Report a vulnerability**로 비공개 제보해 주세요.
- **공개 이슈나 PR에 취약점 내용을 쓰지 마세요.**
- 제보에는 취약점이 생기는 화면 주소(또는 Server Action 이름), 재현 단계, 예상되는 영향을 적어 주세요.

이 프로젝트는 상품·주문·계정이 모두 가상인 공개 데모(포트폴리오)입니다. 실제 개인정보·결제 정보를 받지 않습니다.

## 지키는 기준(코드에서 확인한 것)

- **보안 헤더**: 값은 `apps/web/src/shared/config/security-headers.ts` 한 곳에서 정합니다. 공개 데모(정적 사이트)는 빌드가 만든 `out/_headers`를 Cloudflare Pages가, 서버 모드는 `apps/web/next.config.ts`의 `headers()`가 모든 경로에 붙입니다. `Content-Security-Policy`(`default-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`(카메라는 선글라스 가상 착용 때문에 이 사이트만 허용, 마이크·위치는 끔), `Strict-Transport-Security: max-age=31536000; includeSubDomains`(운영만, 개발 서버에는 붙이지 않음. `preload`는 되돌리기 어려워 넣지 않음). `X-Powered-By`는 끕니다. 스크립트·스타일의 `'unsafe-inline'`은 인트로 판별 스크립트, three.js 셰이더, Chakra(Emotion) 인라인 스타일 때문입니다.
- **비밀값**: `.env*`(`.env.example` 제외)는 커밋하지 않고, 비밀값을 `NEXT_PUBLIC_*`에 넣지 않습니다. 운영에는 `BETTER_AUTH_SECRET`이 꼭 있어야 하며 없으면 서버가 오류로 멈춥니다. 데모 계정 비밀번호와 데모 세션 서명 키는 코드에 공개되어 있으므로 데모 모드에서만 씁니다.
- **입력 검증**: Server Action과 외부 입력(폼·URL·저장소·소켓 메시지)은 zod로 서버에서 다시 검증합니다. 결제 금액은 브라우저 값을 쓰지 않고 서버가 상품 목록으로 다시 계산합니다.
- **인증·인가**: 서버 모드는 Better Auth 이메일·비밀번호 로그인, 세션은 쿠키입니다. 관리 화면과 주문 상태 변경은 서버에서 `role === "admin"`을 매번 확인합니다. 공개 데모는 서버가 없어 계정·세션이 이 브라우저(localStorage)에만 있고, 가입한 비밀번호는 SHA-256 해시로만 둡니다(데모용이며 실제 서비스의 비밀번호 저장 방식이 아님).
- **카메라**: 선글라스 가상 착용은 버튼을 누를 때만 카메라 권한을 묻습니다. 영상은 브라우저 안에서만 처리하고 어디에도 보내거나 저장하지 않으며, 얼굴 인식 모델도 저장소 안의 파일을 씁니다.
- **실시간 상담**: 손님 MQTT 클라이언트는 자기 세션의 `01/consult/<세션>/in`에만 보내고 `…/out`만 구독할 수 있으며 와일드카드 구독은 거부합니다(`apps/realtime/src/policy.ts`).
- **HTML 삽입**: `dangerouslySetInnerHTML`은 Biome 규칙(`noDangerouslySetInnerHtml`)으로 막고, Emotion CSS(`emotion-registry.tsx`)와 이스케이프한 JSON-LD(`shared/seo/json-ld-script.tsx`)만 예외입니다.
- **의존성**: Dependabot이 주마다 여는 PR(`.github/dependabot.yml`)과 경고를 확인하고, 같은 변경을 직접 커밋해 병합합니다(Dependabot PR을 그대로 병합하지 않음).
