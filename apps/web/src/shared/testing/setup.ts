// bun test 시작 전에 브라우저 전역(happy-dom)을 올린다(컴포넌트 테스트용).
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost:3000/" });
