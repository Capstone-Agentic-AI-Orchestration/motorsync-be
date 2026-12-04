import type { ErrorRequestHandler } from 'express';

import { app, SERVICE_NAME } from './app.js';

const port = Number(process.env.PORT) || 3000;

// Added after every route in app.ts. Express 5 sends errors from async routes here, so a
// failure answers JSON the website can read instead of an HTML error page.
const jsonErrors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
};
app.use(jsonErrors);

app.listen(port, () => {
  console.log(`${SERVICE_NAME} listening on port ${port}`);
});
