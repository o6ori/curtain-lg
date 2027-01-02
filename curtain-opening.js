/**
 * The start of the app: two spotlights find Curtain's name on a dark stage, then the light widens onto the first page,
 * be it the profiles or Home. boot-guard.js starts it and says when a page stands behind it.
 *
 * It is drawn on a thread of its own where the engine can (Chromium 69), so reading the app does not hold it up. An
 * older one keeps the stage dark until the app has been read: drawn during that, the lights would jump. All it
 * needs is in this one file: the build puts the picture and the two sounds in as text (a page out of a file may not
 * fetch another one). The Fire TV app draws the same in SpotlightScene.kt: change both.
 */
(function installCurtainOpening(window, document) {
  "use strict";

  var LOGO = "__OPENING_LOGO__";
  var ARRIVE_SOUND = "__OPENING_ARRIVE__";
  var OPEN_SOUND = "__OPENING_OPEN__";

  // Seconds. The lights have met by HOLD and wait there until a page stands behind them.
  var HOLD = 1.9;
  var OPENING = 0.85;
  var SKIP_MS = 200;
  /** So much longer than it should take, and the page no longer waits for the show. */
  var SPARE_MS = 2500;

  /** Draws on [canvas]; self-contained, because its text is also the thread's. Times are seconds since the start. */
  function stage(canvas, logo, HOLD, OPENING) {
    var W = 1920;
    var H = 1080;
    var SOURCES = [
      [260, -120],
      [1660, -120]
    ];
    var COLOURS = [
      [
        [255, 226, 190],
        [240, 70, 90]
      ],
      [
        [255, 205, 120],
        [255, 150, 60]
      ]
    ];
    var FLAT = 0.68;
    var LOGO_WIDTH = 882;
    // The graphics chip draws it: in 2D every picture of the show costs an older TV more time than it has for one. 2D is
    // for an engine without WebGL. Alpha is premultiplied in both, so that the page shows through the hole.
    var chip = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false });
    var context = chip ? null : canvas.getContext("2d");

    function clamp(value) {
      return value < 0 ? 0 : value > 1 ? 1 : value;
    }
    function part(t, from, to) {
      return clamp((t - from) / (to - from));
    }
    function mix(a, b, p) {
      return a + (b - a) * p;
    }
    function smooth(p) {
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    }
    function soon(p) {
      return 1 - Math.pow(1 - p, 3);
    }
    function surface(width, height) {
      // Nothing from outside this function: a packager gives the page's names other ones, and the thread has none of them.
      if (!canvas.ownerDocument) return new OffscreenCanvas(width, height);
      var made = canvas.ownerDocument.createElement("canvas");
      made.width = width;
      made.height = height;
      return made;
    }
    /**
     * A picture made line by line: [fill](points, line) puts red, green, blue and alpha of a line into [points]. Plain
     * loops, as these pictures have 200,000 points and the first light waits for them.
     */
    function picture(width, height, fill) {
      var made = chip ? null : surface(width, height);
      var inside = chip ? null : made.getContext("2d");
      var data = chip ? { data: new Uint8Array(width * height * 4) } : inside.createImageData(width, height);
      for (var y = 0; y < height; y += 1) fill(data.data, y);
      if (chip) return texture(width, height, data.data);
      inside.putImageData(data, 0, 0);
      return made;
    }
    /** What the chip draws from: [points], or the picture [width] when there are none. */
    function texture(width, height, points) {
      var made = chip.createTexture();
      chip.bindTexture(chip.TEXTURE_2D, made);
      chip.pixelStorei(chip.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      chip.texParameteri(chip.TEXTURE_2D, chip.TEXTURE_MIN_FILTER, chip.LINEAR);
      chip.texParameteri(chip.TEXTURE_2D, chip.TEXTURE_MAG_FILTER, chip.LINEAR);
      chip.texParameteri(chip.TEXTURE_2D, chip.TEXTURE_WRAP_S, chip.CLAMP_TO_EDGE);
      chip.texParameteri(chip.TEXTURE_2D, chip.TEXTURE_WRAP_T, chip.CLAMP_TO_EDGE);
      if (points) chip.texImage2D(chip.TEXTURE_2D, 0, chip.RGBA, width, height, 0, chip.RGBA, chip.UNSIGNED_BYTE, points);
      else chip.texImage2D(chip.TEXTURE_2D, 0, chip.RGBA, chip.RGBA, chip.UNSIGNED_BYTE, width);
      return made;
    }
    /** A round picture: [alpha](r) from the middle, 0, to the edge, 1, and further into the corners. */
    function round(colour, alpha) {
      var SIZE = 192;
      var STEPS = 512;
      var strong = [];
      for (var i = 0; i <= STEPS * 1.5; i += 1) strong.push(Math.round(clamp(alpha(i / STEPS)) * 255));
      return picture(SIZE, SIZE, function line(points, y) {
        var down = ((y + 0.5) * 2) / SIZE - 1;
        for (var x = 0; x < SIZE; x += 1) {
          var across = ((x + 0.5) * 2) / SIZE - 1;
          var at = (y * SIZE + x) * 4;
          points[at] = colour[0];
          points[at + 1] = colour[1];
          points[at + 2] = colour[2];
          points[at + 3] = strong[Math.round(Math.sqrt(across * across + down * down) * STEPS)];
        }
      });
    }

    var beams = COLOURS.map(function beam(colours) {
      var WIDE = 96;
      var HIGH = 192;
      return picture(WIDE, HIGH, function line(points, row) {
        var y = (row + 0.5) / HIGH;
        var half = 0.05 + 0.88 * y;
        var soft = 0.04 + 0.16 * y;
        var strong = 255 * mix(0.42, 0.07, y) * (1 - part(y, 0.93, 1));
        var red = mix(colours[0][0], colours[1][0], y);
        var green = mix(colours[0][1], colours[1][1], y);
        var blue = mix(colours[0][2], colours[1][2], y);
        for (var x = 0; x < WIDE; x += 1) {
          var edge = clamp((half - Math.abs(((x + 0.5) * 2) / WIDE - 1)) / soft);
          var at = (row * WIDE + x) * 4;
          points[at] = red;
          points[at + 1] = green;
          points[at + 2] = blue;
          points[at + 3] = Math.round(strong * edge * edge * (3 - 2 * edge));
        }
      });
    });
    var pools = COLOURS.map(function pool(colours) {
      return round(colours[1], function alpha(r) {
        return r < 0.72 ? mix(0.42, 0.26, r / 0.72) : mix(0.26, 0, part(r, 0.72, 1));
      });
    });
    var light = chip
      ? null
      : round([0, 0, 0], function alpha(r) {
          return r < 0.8 ? 1 : 1 - part(r, 0.8, 1);
        });
    var hole = round([0, 0, 0], function alpha(r) {
      return 1 - part(r, 0.72, 1);
    });
    var ring = round([255, 200, 130], function alpha(r) {
      return r < 0.88 ? part(r, 0.57, 0.88) : 1 - part(r, 0.88, 1);
    });
    var middle = H / 2;
    var logoHeight = (LOGO_WIDTH * logo.height) / logo.width;
    // Room for the name to grow a little while it is lit.
    var lit = chip ? null : surface(720, 200);
    var litWidth = 1080;
    var litHeight = 300;
    var name = chip ? null : lit.getContext("2d");
    var dust = [];
    var seed = 7;
    function chance() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (var i = 0; i < 48; i += 1) {
      dust.push([chance() * W, chance() * H, chance() * 2 + 1, chance() * 6.28, chance() * 0.7 + 0.3]);
    }

    /** Where everything is [since] the start and [opened] since the light began to widen. */
    function moment(since, opened) {
      var t = opened > 0 ? HOLD + opened : Math.min(since, HOLD);
      var on = [0.1, 0.32].map(function lamp(at) {
        return t > at ? Math.min(1, 0.35 + part(t, at, at + 0.1)) : 0;
      });
      var p = smooth(part(t, 0.45, 1.35));
      var merge = smooth(part(t, 1.3, 1.65));
      var off = 1 - part(t, 1.95, 2.3);
      var centres = [
        [
          mix(mix(430, 1180, Math.sin((p * Math.PI) / 2)), W / 2, merge) + Math.sin(p * 3.14) * 120 * (1 - merge),
          mix(middle - 70 + 90 * Math.sin(p * 3.1), middle, merge)
        ],
        [
          mix(mix(1500, 740, p), W / 2, merge) - Math.sin(p * 3.14) * 150 * (1 - merge),
          mix(middle + 60 - 80 * Math.sin(p * 2.6), middle, merge)
        ]
      ];
      var size = mix(250, 640, merge);
      return { t: t, on: on, off: off, centres: centres, size: size };
    }

    /** How bright the dust at [x], [y] is in the beams. */
    function reached(now, x, y) {
      var bright = 0;
      now.centres.forEach(function reach(centre, i) {
        var from = SOURCES[i];
        var along = clamp((y - from[1]) / (centre[1] - from[1]));
        if (y < centre[1] + now.size * 0.6) {
          bright += now.on[i] * Math.max(0, 1 - Math.abs(x - mix(from[0], centre[0], along)) / mix(16, now.size * 0.9, along));
        }
      });
      return Math.min(0.55, bright * 0.42) * now.off;
    }
    function dusted(now, since, paint) {
      dust.forEach(function float(mote) {
        var x = (mote[0] + since * 22 * mote[4]) % W;
        var y = mote[1] + Math.sin(since * 1.3 + mote[3]) * 14;
        var bright = reached(now, x, y);
        if (bright > 0) paint(x - mote[2], y - mote[2], mote[2] * 2, bright);
      });
    }

    function program(vertex, fragment, names) {
      var made = chip.createProgram();
      [
        [chip.VERTEX_SHADER, vertex],
        [chip.FRAGMENT_SHADER, "precision mediump float;" + fragment]
      ].forEach(function add(one) {
        var shader = chip.createShader(one[0]);
        chip.shaderSource(shader, one[1]);
        chip.compileShader(shader);
        chip.attachShader(made, shader);
      });
      chip.bindAttribLocation(made, 0, "at");
      chip.linkProgram(made);
      if (!chip.getProgramParameter(made, chip.LINK_STATUS)) throw new Error("not linked: " + chip.getProgramInfoLog(made));
      var found = { it: made };
      names.forEach(function find(name) {
        found[name] = chip.getUniformLocation(made, name);
      });
      return found;
    }

    /** The same with WebGL. SpotlightScene.kt of the Fire TV app has these shaders too. */
    function chipPainter() {
      var k = chip;
      var sprite = program(
        "attribute vec2 at; uniform vec3 across; uniform vec3 down; varying vec2 place;" +
          "void main(){ place = at; gl_Position = vec4(dot(across, vec3(at, 1.0)), dot(down, vec3(at, 1.0)), 0.0, 1.0); }",
        "uniform sampler2D picture; uniform vec4 tint; varying vec2 place;" +
          "void main(){ gl_FragColor = texture2D(picture, place) * tint; }",
        ["across", "down", "tint"]
      );
      // The name is there only where light falls on it. [spots] holds both middles, [lamps] how bright each light is.
      var sign = program(
        "attribute vec2 at; uniform vec4 box; uniform vec4 spots; uniform vec2 size; varying vec2 place; varying vec2 one; varying vec2 two;" +
          "void main(){ place = at; vec2 on = box.xy + at * box.zw; one = (on - spots.xy) / size; two = (on - spots.zw) / size;" +
          "gl_Position = vec4(on.x / 960.0 - 1.0, 1.0 - on.y / 540.0, 0.0, 1.0); }",
        "uniform sampler2D picture; uniform vec2 lamps; uniform float strong; varying vec2 place; varying vec2 one; varying vec2 two;" +
          "float dark(vec2 spot, float lamp){ return 1.0 - lamp * clamp((1.0 - length(spot)) * 5.0, 0.0, 1.0); }" +
          "void main(){ gl_FragColor = texture2D(picture, place) * ((1.0 - dark(one, lamps.x) * dark(two, lamps.y)) * strong); }",
        ["box", "spots", "size", "lamps", "strong"]
      );
      var white = texture(1, 1, new Uint8Array([255, 255, 255, 255]));
      var written = texture(logo);
      k.bindBuffer(k.ARRAY_BUFFER, k.createBuffer());
      k.bufferData(k.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), k.STATIC_DRAW);
      k.enableVertexAttribArray(0);
      k.vertexAttribPointer(0, 2, k.FLOAT, false, 0, 0);
      k.enable(k.BLEND);
      k.clearColor(8 / 255, 6 / 255, 10 / 255, 1);

      /** A picture from its top left corner, with where its right and its bottom go, on the 1920 x 1080 stage. */
      function quad(picture, x, y, rightX, rightY, downX, downY, r, g, b, a) {
        k.bindTexture(k.TEXTURE_2D, picture);
        k.uniform3f(sprite.across, (rightX * 2) / W, (downX * 2) / W, (x * 2) / W - 1);
        k.uniform3f(sprite.down, (-rightY * 2) / H, (-downY * 2) / H, 1 - (y * 2) / H);
        k.uniform4f(sprite.tint, r, g, b, a);
        k.drawArrays(k.TRIANGLE_STRIP, 0, 4);
      }
      function box(picture, x, y, halfWidth, halfHeight, strong) {
        quad(picture, x - halfWidth, y - halfHeight, halfWidth * 2, 0, 0, halfHeight * 2, strong, strong, strong, strong);
      }

      return function paint(now, since) {
        var t = now.t;
        var size = now.size;
        k.viewport(0, 0, canvas.width, canvas.height);
        k.clear(k.COLOR_BUFFER_BIT);
        k.useProgram(sprite.it);
        k.blendFunc(k.ONE, k.ONE);
        if (now.off > 0) {
          now.centres.forEach(function shine(centre, i) {
            var strong = now.on[i] * now.off;
            if (strong <= 0) return;
            var from = SOURCES[i];
            var dx = centre[0] - from[0];
            var dy = centre[1] - from[1];
            var long = Math.sqrt(dx * dx + dy * dy);
            // The picture's right goes across the beam, its bottom along it.
            var rx = (dy / long) * size * 1.64;
            var ry = (-dx / long) * size * 1.64;
            quad(beams[i], from[0] - rx / 2, from[1] - ry / 2, rx, ry, dx, dy, strong, strong, strong, strong);
            box(pools[i], centre[0], centre[1], size, size * FLAT, strong);
          });
          dusted(now, since, function speck(x, y, wide, a) {
            quad(white, x, y, wide, 0, 0, wide, a, a * 0.92, a * 0.82, a);
          });
        }
        var shown = 1 - part(t, 1.92, 2.12);
        if (shown > 0) {
          var grown = 1 + 0.03 * Math.min(since, 4);
          var wide = LOGO_WIDTH * grown;
          var high = logoHeight * grown;
          k.useProgram(sign.it);
          k.blendFunc(k.ONE, k.ONE_MINUS_SRC_ALPHA);
          k.bindTexture(k.TEXTURE_2D, written);
          k.uniform4f(sign.box, (W - wide) / 2, (H - high) / 2, wide, high);
          k.uniform4f(sign.spots, now.centres[0][0], now.centres[0][1], now.centres[1][0], now.centres[1][1]);
          k.uniform2f(sign.size, size, size * FLAT);
          k.uniform2f(sign.lamps, now.on[0], now.on[1]);
          k.uniform1f(sign.strong, shown);
          k.drawArrays(k.TRIANGLE_STRIP, 0, 4);
        }
        // The light opens: a hole in the stage, with the page behind it.
        var open = part(t, 1.98, 2.7);
        if (open > 0) {
          var r = mix(330, 1600, open * open * (1.6 - 0.6 * open));
          k.useProgram(sprite.it);
          k.blendFunc(k.ZERO, k.ONE_MINUS_SRC_ALPHA);
          box(hole, W / 2, middle, r, r, soon(part(t, 1.98, 2.25)));
          k.blendFunc(k.ONE, k.ONE);
          box(ring, W / 2, middle, r * 1.05, r * 1.05, (1 - open) * 0.5 * part(t, 1.98, 2.1));
        }
      };
    }

    function flatPainter(now, since) {
      var t = now.t;
      var on = now.on;
      var off = now.off;
      var centres = now.centres;
      var size = now.size;
      var scale = canvas.width / W;
      var k = context;
      k.setTransform(scale, 0, 0, scale, 0, 0);
      k.globalAlpha = 1;
      k.globalCompositeOperation = "copy";
      k.fillStyle = "#08060a";
      k.fillRect(0, 0, W, H);
      k.globalCompositeOperation = "lighter";
      centres.forEach(function shine(centre, i) {
        if (!on[i] || off <= 0) return;
        var from = SOURCES[i];
        var dx = centre[0] - from[0];
        var dy = centre[1] - from[1];
        var long = Math.sqrt(dx * dx + dy * dy);
        k.globalAlpha = on[i] * off;
        k.save();
        k.translate(from[0], from[1]);
        k.rotate(Math.atan2(dy, dx) - Math.PI / 2);
        k.drawImage(beams[i], -size * 0.82, 0, size * 1.64, long);
        k.restore();
        k.drawImage(pools[i], centre[0] - size, centre[1] - size * FLAT, size * 2, size * 2 * FLAT);
      });
      if (off > 0) {
        k.fillStyle = "#ffebd2";
        dusted(now, since, function speck(x, y, wide, bright) {
          k.globalAlpha = bright;
          k.fillRect(x, y, wide, wide);
        });
      }

      // The name is there only where light falls on it.
      var shown = 1 - part(t, 1.92, 2.12);
      if (shown > 0) {
        var left = (W - litWidth) / 2;
        var top = middle - litHeight / 2;
        var small = lit.width / litWidth;
        var grown = 1 + 0.03 * Math.min(since, 4);
        name.setTransform(small, 0, 0, small, 0, 0);
        name.globalCompositeOperation = "copy";
        name.globalAlpha = 0;
        name.fillRect(0, 0, litWidth, litHeight);
        name.globalCompositeOperation = "source-over";
        centres.forEach(function fall(centre, i) {
          if (!on[i]) return;
          name.globalAlpha = on[i];
          name.drawImage(light, centre[0] - left - size, centre[1] - top - size * FLAT, size * 2, size * 2 * FLAT);
        });
        name.globalAlpha = 1;
        name.globalCompositeOperation = "source-in";
        name.drawImage(
          logo,
          (litWidth - LOGO_WIDTH * grown) / 2,
          (litHeight - logoHeight * grown) / 2,
          LOGO_WIDTH * grown,
          logoHeight * grown
        );
        k.globalCompositeOperation = "source-over";
        k.globalAlpha = shown;
        k.drawImage(lit, left, top, litWidth, litHeight);
      }

      // The light opens: a hole in the stage, with the page behind it.
      var open = part(t, 1.98, 2.7);
      if (open > 0) {
        var r = mix(330, 1600, open * open * (1.6 - 0.6 * open));
        k.globalCompositeOperation = "destination-out";
        k.globalAlpha = soon(part(t, 1.98, 2.25));
        k.drawImage(hole, W / 2 - r, middle - r, r * 2, r * 2);
        k.globalCompositeOperation = "lighter";
        k.globalAlpha = (1 - open) * 0.5 * part(t, 1.98, 2.1);
        k.drawImage(ring, W / 2 - r * 1.05, middle - r * 1.05, r * 2.1, r * 2.1);
      }
    }

    var paint = chip ? chipPainter() : flatPainter;
    return function draw(since, opened) {
      paint(moment(since, opened), since);
      return opened < OPENING;
    };
  }

  /**
   * The show's own clock, which starts with its first picture: neither the time until the drawing could start nor a
   * moment in which the TV draws nothing is missing from it. Self-contained as well.
   */
  function showClock(HOLD) {
    var LONGEST_STEP = 0.1;
    var at = 0;
    var last = 0;
    var openFrom = -1;
    var clock = {
      wanted: false,
      /** Seconds until the light opens, if nothing holds it up. */
      untilOpen: function untilOpen() {
        return Math.max(0, HOLD - at);
      },
      /** [now] in milliseconds. Gives how long the show has run and how long the light has been opening. */
      step: function step(now) {
        if (last) at += Math.min(LONGEST_STEP, Math.max(0, now - last) / 1000);
        last = now;
        if (clock.wanted && openFrom < 0 && at >= HOLD) openFrom = at;
        return { since: at, opened: openFrom < 0 ? 0 : at - openFrom };
      }
    };
    return clock;
  }

  /** The thread: gets the canvas and the picture, draws until the page stands free. */
  function thread(scope, stage, showClock) {
    var clock = null;
    var wanted = false;
    var sayWhen = function sayWhen() {
      clock.wanted = true;
      scope.postMessage({ openAt: Date.now() + clock.untilOpen() * 1000 });
    };
    scope.onmessage = function hear(event) {
      var data = event.data;
      if (data === "open") {
        wanted = true;
        if (clock) sayWhen();
        return;
      }
      createImageBitmap(data.logo)
        .then(function begin(logo) {
          var draw = stage(data.canvas, logo, data.hold, data.opening);
          var next = scope.requestAnimationFrame
            ? scope.requestAnimationFrame.bind(scope)
            : function later(call) {
                setTimeout(call, 16);
              };
          clock = showClock(data.hold);
          scope.postMessage({ begun: Date.now() });
          if (wanted) sayWhen();
          (function frame() {
            var time = clock.step(Date.now());
            if (draw(time.since, time.opened)) next(frame);
            else scope.postMessage("over");
          })();
        })
        // A stage nobody can draw on would only stand in front of the page.
        .catch(function failed() {
          scope.postMessage("over");
        });
    };
  }

  function bytes(text) {
    var raw = window.atob(text);
    var made = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i += 1) made[i] = raw.charCodeAt(i);
    return made.buffer;
  }

  /** Both sounds through one quiet mixer. Without sound on the TV the picture plays all the same. */
  function openSound(wanted) {
    var Context = window.AudioContext || window.webkitAudioContext;
    var silent = { begin: function begin() {}, open: function open() {}, stop: function stop() {}, end: function end() {} };
    if (!wanted || !Context) return silent;
    try {
      var mixer = new Context();
      var volume = mixer.createGain();
      volume.connect(mixer.destination);
      var stopped = false;
      var arriving = null;
      var begun = 0;
      var opening = null;
      var openAt = 0;
      var place = function place(buffer, at) {
        var source = mixer.createBufferSource();
        source.buffer = buffer;
        source.connect(volume);
        var wait = (at - Date.now()) / 1000;
        if (wait >= 0) source.start(mixer.currentTime + wait);
        else if (-wait < buffer.duration) source.start(0, -wait);
      };
      var playArriving = function playArriving() {
        if (stopped || !arriving || !begun) return;
        place(arriving, begun);
        arriving = null;
      };
      var playOpening = function playOpening() {
        if (stopped || !opening || !openAt) return;
        place(opening, openAt);
        opening = null;
      };
      var nothing = function nothing() {};
      mixer.decodeAudioData(
        bytes(ARRIVE_SOUND),
        function ready(buffer) {
          arriving = buffer;
          playArriving();
        },
        nothing
      );
      mixer.decodeAudioData(
        bytes(OPEN_SOUND),
        function ready(buffer) {
          opening = buffer;
          playOpening();
        },
        nothing
      );
      var close = function close() {
        if (mixer.state !== "closed") mixer.close();
      };
      return {
        /** The show's first picture came at [at]. */
        begin: function begin(at) {
          begun = at;
          playArriving();
        },
        open: function open(at) {
          openAt = at;
          playOpening();
        },
        /** Fades out at once. */
        stop: function stop() {
          if (stopped) return;
          stopped = true;
          volume.gain.setValueAtTime(1, mixer.currentTime);
          volume.gain.linearRampToValueAtTime(0, mixer.currentTime + SKIP_MS / 1000);
          window.setTimeout(close, SKIP_MS + 100);
        },
        /** Lets the last of it ring out. */
        end: function end() {
          if (!stopped) window.setTimeout(close, 2500);
        }
      };
    } catch (error) {
      return silent;
    }
  }

  function startThread(canvas) {
    if (!canvas.transferControlToOffscreen || !window.Worker || !window.createImageBitmap) return null;
    var address = "";
    try {
      address = window.URL.createObjectURL(
        new window.Blob(["(" + thread + ")(self," + stage + "," + showClock + ")"], { type: "text/javascript" })
      );
      var worker = new window.Worker(address);
      var offscreen = canvas.transferControlToOffscreen();
      worker.postMessage(
        {
          canvas: offscreen,
          logo: new window.Blob([bytes(LOGO)], { type: "image/webp" }),
          hold: HOLD,
          opening: OPENING
        },
        [offscreen]
      );
      return worker;
    } catch (error) {
      return null;
    }
  }

  /**
   * Starts it over everything else. The answer has open(), for when a page stands behind it, remove(), and
   * ownThread: whether it stays smooth while the app is still being read.
   */
  function start(options) {
    var openAt = 0;
    var clock = null;
    var stands = false;
    var gone = false;
    var swallowed = 0;
    var box = document.createElement("div");
    box.id = "curtain-opening";
    box.setAttribute("aria-hidden", "true");
    // The dark stage covers the page until the first frame is drawn, then goes behind the canvas without any script.
    box.innerHTML = '<div class="curtain-opening-dark"></div><canvas width="1280" height="720"></canvas>';
    document.body.appendChild(box);
    var canvas = box.querySelector("canvas");
    var worker = startThread(canvas);
    var sound = openSound(options.sound);

    function remove() {
      if (gone) return;
      gone = true;
      window.removeEventListener("keydown", hear, true);
      window.removeEventListener("keyup", hear, true);
      document.removeEventListener("visibilitychange", hidden);
      if (worker) worker.terminate();
      if (box.parentNode) box.parentNode.removeChild(box);
    }

    function skip() {
      openAt = openAt || Date.now();
      sound.stop();
      box.style.opacity = "0";
      window.setTimeout(remove, SKIP_MS);
    }

    /** A press before the light opens only ends the show; from then on the remote belongs to the page. */
    function hear(event) {
      if (event.type === "keyup") {
        if (swallowed !== event.keyCode) return;
        swallowed = 0;
      } else if (swallowed !== event.keyCode) {
        var opening = openAt && Date.now() >= openAt;
        if (opening) {
          if (box.style.opacity !== "0") skip();
          return;
        }
        swallowed = event.keyCode;
        skip();
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    function hidden() {
      if (!document.hidden) return;
      sound.stop();
      remove();
    }

    function over() {
      if (!gone) sound.end();
      remove();
    }

    /** The light opens at [at]. Whatever happens to the drawing, the page comes free. */
    function opensAt(at) {
      openAt = at;
      sound.open(at);
      window.setTimeout(over, at - Date.now() + OPENING * 1000 + SPARE_MS);
    }

    if (worker) {
      worker.onmessage = function told(event) {
        var data = event.data;
        if (gone) return;
        if (data.begun) sound.begin(data.begun);
        else if (data.openAt) {
          if (!openAt) opensAt(data.openAt);
        } else over();
      };
      // A thread that never came leaves nothing behind.
      worker.onerror = over;
    } else {
      var picture = new window.Image();
      var waiting = 2;
      var play = function play() {
        waiting -= 1;
        if (waiting || gone) return;
        // An engine that gave its canvas away before the thread failed has none left to draw on.
        var draw;
        try {
          draw = stage(canvas, picture, HOLD, OPENING);
        } catch (error) {
          remove();
          return;
        }
        clock = showClock(HOLD);
        sound.begin(Date.now());
        if (stands) open();
        (function frame() {
          if (gone) return;
          var time = clock.step(Date.now());
          if (draw(time.since, time.opened)) window.requestAnimationFrame(frame);
          else over();
        })();
      };
      picture.onload = play;
      picture.onerror = remove;
      // The app's scripts are deferred: they have run by then.
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", play);
      else play();
      picture.src = "data:image/webp;base64," + LOGO;
    }
    window.addEventListener("keydown", hear, true);
    window.addEventListener("keyup", hear, true);
    document.addEventListener("visibilitychange", hidden);

    function open() {
      if (gone || openAt) return;
      if (worker) {
        if (stands) return;
        worker.postMessage("open");
        window.setTimeout(function never() {
          if (!openAt) over();
        }, HOLD * 1000 + SPARE_MS);
      } else if (clock) {
        clock.wanted = true;
        opensAt(Date.now() + clock.untilOpen() * 1000);
      }
      stands = true;
    }

    return {
      ownThread: Boolean(worker),
      remove: function stop() {
        sound.stop();
        remove();
      },
      open: open
    };
  }

  window.CurtainOpening = { start: start };
})(window, document);
