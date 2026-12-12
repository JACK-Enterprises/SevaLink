// Asks a question in the terminal. With hidden, what is typed never appears on screen.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

export async function ask(question, hidden = false) {
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const input = createInterface({ input: process.stdin, output: hidden ? silent : process.stdout, terminal: Boolean(process.stdin.isTTY) });
  if (hidden) process.stdout.write(question);
  const answer = await new Promise((resolve) => input.question(hidden ? "" : question, resolve));
  input.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}
