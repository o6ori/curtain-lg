// A small Nostr relay for the tests: it passes events on to whoever subscribed, and keeps invites (kind 4711) for later.
import crypto from "node:crypto";
import http from "node:http";

export async function openRelay() {
  const clients = new Set();
  const texts = [];
  const kept = [];
  const tell = (client, message) => {
    const body = Buffer.from(JSON.stringify(message));
    const head = body.length < 126 ? Buffer.from([0x81, body.length]) : Buffer.from([0x81, 126, body.length >> 8, body.length & 255]);
    if (!client.socket.destroyed) client.socket.write(Buffer.concat([head, body]));
  };
  const fits = (filter, event) =>
    (!filter.kinds || filter.kinds.includes(event.kind)) &&
    Object.keys(filter).filter((key) => key[0] === "#").every((key) => event.tags.some(([name, value]) => name === key[1] && filter[key].includes(value)));
  const hear = (client, text) => {
    texts.push(text);
    const [what, ...rest] = JSON.parse(text);
    if (what === "REQ") {
      client.wants.set(rest[0], rest.slice(1));
      for (const event of kept) if (rest.slice(1).some((filter) => fits(filter, event))) tell(client, ["EVENT", rest[0], event]);
      tell(client, ["EOSE", rest[0]]);
    } else if (what === "CLOSE") client.wants.delete(rest[0]);
    else if (what === "EVENT") {
      tell(client, ["OK", rest[0].id, true, ""]);
      if (rest[0].kind === 4711) kept.push(rest[0]);
      for (const other of clients) for (const [id, filters] of other.wants) if (filters.some((filter) => fits(filter, rest[0]))) tell(other, ["EVENT", id, rest[0]]);
    }
  };
  const server = http.createServer();
  server.on("upgrade", (request, socket) => {
    const accept = crypto.createHash("sha1").update(`${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const client = { socket, wants: new Map() };
    clients.add(client);
    let data = Buffer.alloc(0);
    socket.on("error", () => {});
    socket.on("close", () => clients.delete(client));
    socket.on("data", (part) => {
      data = Buffer.concat([data, part]);
      while (data.length >= 6) {
        let size = data[1] & 127;
        let at = 2;
        if (size === 126) {
          size = data.readUInt16BE(2);
          at = 4;
        }
        if (data.length < at + 4 + size) return;
        const mask = data.subarray(at, at + 4);
        const body = Buffer.from(data.subarray(at + 4, at + 4 + size)).map((byte, i) => byte ^ mask[i % 4]);
        const kind = data[0] & 15;
        data = data.subarray(at + 4 + size);
        if (kind === 1) hear(client, body.toString());
        if (kind === 8) socket.end();
      }
    });
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  return {
    url: `ws://127.0.0.1:${server.address().port}`,
    texts,
    /** Every TV loses its line; they may come back. */
    drop: () => clients.forEach(({ socket }) => socket.destroy()),
    close() {
      clients.forEach(({ socket }) => socket.destroy());
      server.close();
    }
  };
}
