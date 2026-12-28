"use strict";
// Android *ConfigServer: a phone page for TV settings. The TV app supplies the page; the page's
// /api/* calls wait here until the TV app answers them, so the app keeps every rule and store.
// ES5 only: Tizen 5 runs this on Node 4.
var http = require("http");
var MAX_BODY = 1024 * 1024;
var ANSWER_TIMEOUT_MS = 20000;
var PORTS = 20;
// The phone as a remote sends short commands, no more in a second than a thumb can press.
var MAX_COMMAND = 4096;
var MAX_COMMANDS_PER_SECOND = 20;
/** How long the TV app may wait for the next command in one call. */
var MAX_WAIT_MS = 20000;

function headers(type, token) {
  return {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; img-src 'self' data: https:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'nonce-" +
      token +
      "'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'"
  };
}
/** The page's fetch('/api/...') calls are rewritten to this session's prefix. */
function page(current) {
  var shim =
    '<script nonce="' +
    current.token +
    '">(function(){var f=window.fetch.bind(window);window.fetch=function(u,o){if(typeof u==="string"&&u.charAt(0)==="/")u="/' +
    current.token +
    '"+u;return f(u,o)}})();</script>';
  return current.html
    .replace(/<script(?![^>]*nonce=)/g, '<script nonce="' + current.token + '"')
    .replace(/<head>/i, "<head>" + shim);
}
/** Whether [address] is on a home network: the ranges no router passes on to the internet. */
function fromHome(address) {
  var plain = String(address || "")
    .split("%")[0]
    .replace(/^::ffff:/i, "");
  if (/^\d+(\.\d+){3}$/.test(plain))
    return /^(127|10|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(plain);
  return plain === "::1" || /^(f[cd]|fe[89ab])[0-9a-f]/i.test(plain);
}
/** One place where a page can be served, from [firstPort] on: a page there takes the place of the one before. */
function createPlace(firstPort) {
  var session = null;
  var listener = null;
  var expiry = null;

  function stop(token) {
    if (!session || token !== session.token) return false;
    var ended = session;
    clearTimeout(expiry);
    expiry = null;
    session = null;
    Object.keys(ended.waiting).forEach(function (id) {
      ended.waiting[id](503, JSON.stringify({ error: "Expired" }));
    });
    wake(ended);
    if (listener) listener.close();
    listener = null;
    return true;
  }
  /** The TV app's waiting call gets what there is now. */
  function wake(current) {
    var waits = current.waits;
    current.waits = [];
    waits.forEach(function (give) {
      give();
    });
  }
  function renew() {
    clearTimeout(expiry);
    var token = session.token;
    // The TV polls about once a second; a silent TV (app closed) ends the session.
    expiry = setTimeout(function () {
      stop(token);
    }, 30000);
    if (expiry.unref) expiry.unref();
  }
  function handle(request, response) {
    var current = session;
    if (!current) {
      response.writeHead(404, headers("application/json; charset=utf-8", ""));
      return response.end('{"error":"Expired"}');
    }
    if (current.remote && !fromHome(request.socket.remoteAddress)) {
      response.writeHead(403, headers("application/json; charset=utf-8", ""));
      return response.end('{"error":"Only from the same network"}');
    }
    var prefix = "/" + current.token;
    var route = String(request.url || "").split("?")[0];
    if (route !== prefix && route.indexOf(prefix + "/") !== 0) {
      response.writeHead(404, headers("application/json; charset=utf-8", current.token));
      return response.end('{"error":"Not found"}');
    }
    if (request.headers.origin && request.headers.origin !== "http://" + request.headers.host) {
      response.writeHead(403, headers("application/json; charset=utf-8", current.token));
      return response.end('{"error":"Origin"}');
    }
    route = route.slice(prefix.length) || "/";
    if (request.method === "GET" && route === "/") {
      response.writeHead(200, headers("text/html; charset=utf-8", current.token));
      return response.end(page(current));
    }
    if (request.method === "GET" && route === "/logo.png" && current.logo) {
      response.writeHead(200, headers("image/png", current.token));
      return response.end(new Buffer(current.logo, "base64"));
    }
    if (route.indexOf("/api/") !== 0) {
      response.writeHead(404, headers("application/json; charset=utf-8", current.token));
      return response.end('{"error":"Not found"}');
    }
    var limit = current.remote ? MAX_COMMAND : MAX_BODY;
    var size = 0;
    var chunks = [];
    request.on("data", function (chunk) {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
    });
    request.on("end", function () {
      if (session !== current) {
        response.writeHead(410, headers("application/json; charset=utf-8", current.token));
        return response.end('{"error":"Expired"}');
      }
      if (size > limit) {
        response.writeHead(413, headers("application/json; charset=utf-8", current.token));
        return response.end('{"error":"Too large"}');
      }
      if (current.remote && request.method === "POST") {
        var now = Date.now();
        current.lately = current.lately.filter(function (time) {
          return now - time < 1000;
        });
        if (current.lately.length >= MAX_COMMANDS_PER_SECOND) {
          response.writeHead(200, headers("application/json; charset=utf-8", current.token));
          return response.end('{"done":false}');
        }
        current.lately.push(now);
      }
      current.nextId += 1;
      var id = String(current.nextId);
      var answered = false;
      var timer = setTimeout(function () {
        answer(504, JSON.stringify({ error: "The TV did not answer" }));
      }, ANSWER_TIMEOUT_MS);
      function answer(status, body, type) {
        if (answered) return;
        answered = true;
        clearTimeout(timer);
        delete current.waiting[id];
        response.writeHead(
          status,
          headers(type || "application/json; charset=utf-8", current.token)
        );
        response.end(body);
      }
      current.waiting[id] = answer;
      current.pending.push({
        id: id,
        method: request.method,
        path: route,
        body: Buffer.concat(chunks).toString("utf8")
      });
      wake(current);
    });
    request.on("error", function () {});
  }
  function start(payload) {
    if (!/^[a-f0-9]{10,64}$/.test(payload.token || ""))
      return Promise.reject(new Error("Invalid token"));
    if (typeof payload.html !== "string" || payload.html.length > 2 * MAX_BODY) {
      return Promise.reject(new Error("Invalid page"));
    }
    if (session) stop(session.token);
    var current = {
      token: payload.token,
      html: payload.html,
      logo: typeof payload.logo === "string" ? payload.logo : "",
      pending: [],
      waiting: {},
      waits: [],
      lately: [],
      remote: payload.kind === "remote",
      nextId: 0
    };
    session = current;
    return new Promise(function (resolve, reject) {
      // A page that is already open on a phone keeps working where the port is still free.
      var preferred =
        current.remote && payload.port >= firstPort && payload.port < firstPort + PORTS
          ? Number(payload.port)
          : 0;
      function bind(port) {
        var server = http.createServer(handle);
        server.maxConnections = 16;
        server.setTimeout(ANSWER_TIMEOUT_MS + 10000);
        server.once("error", function (error) {
          if (session !== current) return reject(new Error("Superseded"));
          if (error.code === "EADDRINUSE") {
            if (preferred) {
              preferred = 0;
              return bind(firstPort);
            }
            if (port < firstPort + PORTS - 1) return bind(port + 1);
          }
          stop(current.token);
          reject(error);
        });
        server.listen(port, "0.0.0.0", function () {
          if (session !== current) {
            server.close();
            return reject(new Error("Superseded"));
          }
          listener = server;
          renew();
          var address = "";
          try {
            var interfaces = require("os").networkInterfaces();
            Object.keys(interfaces).some(function (name) {
              return interfaces[name].some(function (entry) {
                if (!entry.internal && (entry.family === "IPv4" || entry.family === 4)) {
                  address = entry.address;
                  return true;
                }
                return false;
              });
            });
          } catch (_) {}
          resolve({ port: port, address: address });
        });
      }
      bind(preferred || firstPort);
    });
  }
  return {
    start: start,
    stop: stop,
    stopAll: function () {
      return session ? stop(session.token) : false;
    },
    /** As read, but where nothing waits it answers with the next call, or after [ms] with none. */
    next: function (token, ms) {
      var current = session;
      var read = this.read;
      if (!current || current.token !== token) return Promise.resolve(null);
      renew();
      if (current.pending.length || !(ms > 0)) return Promise.resolve(read(token));
      return new Promise(function (resolve) {
        var timer = setTimeout(give, Math.min(ms, MAX_WAIT_MS));
        var given = false;
        function give() {
          if (given) return;
          given = true;
          clearTimeout(timer);
          resolve(read(token));
        }
        current.waits.push(give);
      });
    },
    /** Phone calls waiting for the TV app; each is handed out once. */
    read: function (token) {
      if (!session || session.token !== token) return null;
      renew();
      var requests = session.pending;
      session.pending = [];
      return { requests: requests };
    },
    respond: function (token, id, status, body, type) {
      if (!session || session.token !== token || !session.waiting[id]) return false;
      session.waiting[String(id)](Number(status) || 200, String(body == null ? "" : body), type);
      return true;
    }
  };
}

module.exports = createPlace(8122);
/** The phone as a remote, beside the pages for setting up. */
module.exports.remote = createPlace(8142);
