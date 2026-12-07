/**
 * shared/demo의 공개 API: 공개 데모(서버 없는 정적 사이트)에서 계정·세션·주문을 맡는 브라우저 데모 DB
 */
export {
  type DemoDb,
  type DemoOrder,
  type DemoOrderItem,
  type DemoPayment,
  type DemoUser,
  demoDbSchema,
  parseDemoDb,
} from "./schema";
export { buildDemoSeed, seededRandom } from "./seed";
export {
  DEMO_DB_KEY,
  DEMO_SESSION_KEY,
  type DemoDbView,
  demoActions,
  demoSessionUser,
  readDemoDb,
  startDemoSync,
  useDemoDb,
} from "./store";
