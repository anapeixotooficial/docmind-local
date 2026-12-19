import { buildServer } from "./server.js";

const port = Number(process.env.PORT ?? 3080);
const host = process.env.HOST ?? "127.0.0.1";

const app = buildServer({ logger: true });

app
  .listen({ port, host })
  .then((address) => {
    app.log.info(`DocMind Local listening at ${address}`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
