import axios from 'axios';

export async function setup() {
  // Configure axios for tests to use.
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ?? '3333'; // Changed to 3333 for Task API
  axios.defaults.baseURL = `http://${host}:${port}`;
}

module.exports = setup;
