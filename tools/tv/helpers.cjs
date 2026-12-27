// Stands in for the TV's bus: runs the helpers that are in the packaged app (.cache/webos-package), and only those.
// node helpers.cjs <port>, best with the Node version of webOS 5 (8.12). POST /<helper>/<method> is a call on the bus.
var http = require("http");
var path = require("path");
var Module = require("module");
var STAGE = path.join(__dirname, "..", "..", ".cache", "webos-package");
var packaged = require(path.join(STAGE, "app", "appinfo.json")).services;
var methods = {};

function Service(id) {
  methods[id] = {};
  this.register = function (name, handler) {
    var method = {
      on: function (event, listener) {
        if (event === "request") methods[id][name] = listener;
      }
    };
    if (handler) methods[id][name] = handler;
    return method;
  };
  this.activityManager = {
    create: function (name, callback) {
      callback({ activityId: 1 });
    },
    complete: function () {}
  };
}
var load = Module._load;
Module._load = function (name) {
  return name === "webos-service" ? Service : load.apply(this, arguments);
};

http
  .createServer(function (request, response) {
    var parts = request.url.split("/");
    var id = parts[1];
    var body = "";
    function answer(payload) {
      response.writeHead(200, { "Access-Control-Allow-Origin": "*" });
      response.end(JSON.stringify(payload));
    }
    request.on("data", function (part) {
      body += part;
    });
    request.on("end", function () {
      if (packaged.indexOf(id) < 0) return answer({ returnValue: false, errorCode: -1, errorText: "Service does not exist: " + id + "." });
      if (!methods[id]) require(path.join(STAGE, id, require(path.join(STAGE, id, "package.json")).main));
      var method = methods[id][parts[2]];
      if (!method) return answer({ returnValue: false, errorCode: -1, errorText: "Unknown method" });
      method({ payload: JSON.parse(body || "{}"), isSubscription: false, respond: answer });
    });
  })
  .listen(Number(process.argv[2]), "127.0.0.1", function () {
    console.log("ready " + process.version);
  });
