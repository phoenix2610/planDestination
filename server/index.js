import app from './app.js';

const port = process.env.PORT || 4000;
const server = app.listen(port, () => console.log(`PlanDestination running on http://localhost:${port}`));
const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
