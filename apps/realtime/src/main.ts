import { z } from "zod";
import { startRealtimeServer } from "./server";

const env = z
  .object({
    SOCKET_PORT: z.coerce.number().int().default(4001),
    MQTT_WS_PORT: z.coerce.number().int().default(4002),
    MQTT_TCP_PORT: z.coerce.number().int().default(1883),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
  })
  .parse(process.env);

const server = await startRealtimeServer({
  socketPort: env.SOCKET_PORT,
  mqttWsPort: env.MQTT_WS_PORT,
  mqttTcpPort: env.MQTT_TCP_PORT,
  corsOrigins: env.CORS_ORIGINS.split(",").map((origin) => origin.trim()),
});

console.log(
  `[realtime] Socket.IO :${server.ports.socket} · MQTT(ws) :${server.ports.mqttWs} · MQTT(tcp) :${server.ports.mqttTcp}`,
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void server.close().then(() => process.exit(0));
  });
}
