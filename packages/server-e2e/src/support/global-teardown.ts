import { killPort } from '@nx/node/utils';

export async function teardown() {
  // Put clean up logic here (e.g. stopping services, docker-compose, etc.).
  // Hint: `globalThis` is shared between setup and teardown.
  const port = process.env.PORT ? Number(process.env.PORT) : 3333; // Changed to 3333 for Task API
  await killPort(port);
  console.log(globalThis.__TEARDOWN_MESSAGE__);
}

module.exports = teardown;
