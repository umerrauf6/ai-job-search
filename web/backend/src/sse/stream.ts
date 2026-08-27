import type { FastifyReply } from "fastify";

// Minimal Server-Sent Events helper shared by every "autonomous, streamed"
// route (scrape/rank today; interview roleplay and propose/commit progress
// views in later phases). Fastify's raw Node response is used directly since
// SSE is just a long-lived chunked HTTP response, not a Fastify-native concept.
export class SseChannel {
  private readonly reply: FastifyReply;
  private closed = false;

  constructor(reply: FastifyReply) {
    this.reply = reply;
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Nginx/Fly-style proxies buffer by default, which defeats SSE.
      "X-Accel-Buffering": "no",
    });
    reply.raw.on("close", () => {
      this.closed = true;
    });
  }

  get isClosed(): boolean {
    return this.closed;
  }

  send(event: string, data: unknown): void {
    if (this.closed) return;
    this.reply.raw.write(`event: ${event}\n`);
    this.reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  end(): void {
    if (this.closed) return;
    this.closed = true;
    this.reply.raw.end();
  }
}
