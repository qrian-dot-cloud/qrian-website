
/*
Don’t Ring, As I Can See You
Kyuri Kim (Q-Ri)
(2026)

Web presentation: original CSV-based Markov narrative logic and templates.
The doorbell typography and accessible browser interaction are an adaptation.
*/

let displayText = "Don't Ring, As I Can See You";

let events = [];
let identityTokens = [];
let markovChain = {};

let timeline = [];
let weeklyNarrative = [];

let loadFailed = false;

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const EVENTS_PER_DAY = 12;

const W = 300, H = 656, CX = 150;
const CAMERA_Y = 184, CAMERA_R = 70;
const RING_Y = 430, RING_R = 65;

const templates = {
  "Q": [
    "Q returned home.",
    "Q exited the flat.",
    "Q lingered at the doorway.",
    "Q is dancing in the hallway."
  ],
  "Delivery": [
    "a package arrived.",
    "a courier paused briefly.",
    "a delivery came to the hallway."
  ],
  "Neighbour(s)": [
    "the neighbour passed by.",
    "the neighbour is exiting.",
    "the neighbour is coming home."
  ],
  "Cleaner(s)": [
    "the cleaner entered with routine.",
    "maintenance activity occurred."
  ],
  "Others": [
    "unidentified motion was detected.",
    "an unknown person appeared briefly."
  ],
  "Reassembling After Charging": [
    "the unit completed charging in the living room.",
    "energy levels restored. reassembly initiated.",
    "the system prepares to return to operational state."
  ]
};


// LOAD RECORDS

async function loadRecords() {
  const url = name => new URL(name, document.baseURI);

  try {
    const response = await fetch(url("Ring2.csv"));

    if (!response.ok) {
      throw new Error("CSV: HTTP " + response.status);
    }

    const lines = (await response.text())
      .replace(/^\uFEFF/, "")
      .trim()
      .split(/\r?\n/);

    const headers = lines.shift().split(",")
      .map(s => s.trim().toLowerCase());

    if (!["filename", "identity", "day"]
      .every(h => headers.includes(h))) {
      throw new Error("Invalid CSV headers");
    }

    return lines.filter(line => line.trim()).map(line => {
      const fields = line.split(",").map(s => s.trim());

      return Object.fromEntries(
        headers.map((key, i) => [key, fields[i]])
      );
    });

  } catch (error) {
    console.warn("CSV failed. Trying JSON.", error);

    const response = await fetch(url("Ring2.json"));

    if (!response.ok) {
      throw new Error("JSON: HTTP " + response.status);
    }

    return await response.json();
  }
}


// SETUP

function setup() {
  pixelDensity(3);

  const canvas = createCanvas(W, H);

  canvas.parent("artwork");
  canvas.elt.setAttribute("aria-hidden", "true");

  noLoop();

  loadRecords().then(records => {

    events = records.map(row => ({
      filename: row.filename,
      identity: row.identity,
      day: row.day,
      time: extractTimeFromFilename(row.filename)
    }));

    identityTokens = events.map(e => e.identity);

    generateMarkovModelFromTokens(identityTokens);

    // The timeline is selected only once.
    // Ring changes the interpretation, not the timestamps.
    timeline = createTimeline();

    if (!timeline.length ||
        !Object.keys(markovChain).length) {
      throw new Error("No usable records");
    }

    const ring = document.querySelector("#ring");

    ring.addEventListener("click", () => {
      generateNarrative();
      redraw();
    });

    generateNarrative();

    ring.disabled = false;

    document.querySelector("#status").hidden = true;

    redraw();

  }).catch(error => {
    loadFailed = true;

    console.error(error);

    document.querySelector("#status").textContent =
      "Unable to load records. " + error.message;
  });
}


// TIME EXTRACTION

function extractTimeFromFilename(filename) {
  const match = filename.match(/_(\d{4})\.mp4$/);

  if (!match) return "??:??";

  const t = match[1];

  return `${t.substring(0, 2)}:${t.substring(2, 4)}`;
}


// FIXED WEEKLY TIMELINE

function createTimeline() {

  const result = [];

  for (const day of DAYS) {

    const dayEvents = events
      .filter(e => (e.day || "").trim() === day)
      .filter(e => /^\d{2}:\d{2}$/.test(e.time))
      .sort((a, b) => a.time.localeCompare(b.time));

    if (!dayEvents.length) continue;

    const count = Math.min(
      EVENTS_PER_DAY,
      dayEvents.length
    );

    // Sample evenly across the entire day,
    // including the earliest and latest records.

    for (let i = 0; i < count; i++) {

      const index = count === 1
        ? 0
        : Math.round(
            i * (dayEvents.length - 1) / (count - 1)
          );

      result.push(dayEvents[index]);
    }
  }

  return result;
}


// MARKOV CHAIN

function generateMarkovModelFromTokens(tokens) {

  markovChain = {};

  for (let i = 0; i < tokens.length - 1; i++) {

    const current = tokens[i];
    const next = tokens[i + 1];

    if (!markovChain[current]) {
      markovChain[current] = [];
    }

    markovChain[current].push(next);
  }
}

function generateMarkovTokens(startToken, numSteps) {

  let current = startToken;

  const output = [current];

  for (let i = 0; i < numSteps; i++) {

    const possibleNexts = markovChain[current];

    if (!possibleNexts || possibleNexts.length === 0) {

      current = random(Object.keys(markovChain));

      output.push(current);

      continue;
    }

    current = random(possibleNexts);

    output.push(current);
  }

  return output;
}


// GENERATIVE NARRATIVE

function generateNarrative() {

  const keys = Object.keys(markovChain);

  const start = random(keys);

  const tokens = generateMarkovTokens(
    start,
    timeline.length - 1
  );

  weeklyNarrative = [];

  let previousDay = null;

  for (let i = 0; i < timeline.length; i++) {

    const record = timeline[i];

    const identity = tokens[i];

    const options =
      templates[identity] || templates["Others"];

    // The weekday appears only when the day changes.

    if (record.day !== previousDay) {

      weeklyNarrative.push({
        type: "day",
        text: record.day.toUpperCase()
      });

      previousDay = record.day;
    }

    weeklyNarrative.push({
      type: "event",
      time: record.time,
      text: random(options)
    });
  }

  displayText = weeklyNarrative.map(item => {

    if (item.type === "day") {
      return `\n${item.text}\n`;
    }

    return `${item.time} ${item.text}`;

  }).join(" ");

  document.querySelector("#narrative").textContent =
    displayText;
}


// TYPOGRAPHIC UNITS

function bodyUnits() {

  const units = [];

  for (const item of weeklyNarrative) {

    if (item.type === "day") {

      units.push({
        s: item.text,
        b: true
      });

      units.push({
        s: " · ",
        b: false
      });

    } else {

      units.push({
        s: item.time,
        b: true
      });

      for (const s of " " + item.text + " ") {

        units.push({
          s: s,
          b: false
        });
      }
    }
  }

  return units;
}


// BODY TEXT LAYOUT

function layoutBody(ctx, units, size, render = false) {

  const normal = `${size}px monospace`;
  const bold = `bold ${size}px monospace`;

  const lineHeight = size;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const measured = units.map(t => {

    ctx.font = t.b ? bold : normal;

    return {
      ...t,
      advance: t.s === " "
        ? size * .27
        : ctx.measureText(t.s).width - .16
    };
  });

  let index = 0;

  for (let y = lineHeight; y < H; y += lineHeight) {

    const center = y < 350 ? CAMERA_Y : RING_Y;
    const r = y < 350 ? CAMERA_R : RING_R;

    const d = Math.max(
      0,
      Math.abs(y - size * .36 - center) - size * .39
    );

    const w = d < r
      ? Math.sqrt(r * r - d * d) + 1.1
      : 0;

    const segments = w
      ? [[0, CX - w], [CX + w, W]]
      : [[0, W]];

    for (const [a, b] of segments) {

      const line = [];

      let used = 0;

      while (index < measured.length) {

        const t = measured[index];

        if (used + t.advance > b - a - .5) break;

        line.push(t);

        used += t.advance;

        index++;
      }

      if (render) {

        let x = w && a === 0 ? b - used : a;

        for (const t of line) {

          ctx.font = t.b ? bold : normal;

          ctx.fillStyle = t.b
            ? "#ffffff"
            : "#bcbcbc";

          ctx.fillText(t.s, x, y);

          x += t.advance;
        }
      }
    }
  }

  return index >= measured.length;
}


// ADAPTIVE TYPOGRAPHY

function fitTextSize(ctx, units) {

  // Keep all selected records visible, without
  // repeating sentences or cutting off Sunday.

  for (let size = 11; size >= 5; size -= .1) {

    if (layoutBody(ctx, units, size)) {
      return size;
    }
  }

  return 5;
}


// DRAW

function draw() {

  background("#080808");

  if (loadFailed || !weeklyNarrative.length) return;

  const ctx = drawingContext;

  ctx.save();

  const units = bodyUnits();

  const size = fitTextSize(ctx, units);

  layoutBody(ctx, units, size, true);


  // CAMERA

  circleText(
    ctx,
    "ASICANSEEYOU",
    CAMERA_Y,
    CAMERA_R,
    21,
    15
  );


  // DOORBELL

  circleText(
    ctx,
    "DONTRING",
    RING_Y,
    RING_R,
    20,
    15
  );

  ctx.restore();
}


// CIRCULAR TYPOGRAPHY

function circleText(ctx, text, center, r, size, spacing) {

  ctx.save();

  ctx.font = `900 ${size}px monospace`;

  ctx.fillStyle = "#fff";

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const advance = ctx.measureText("A").width * .92;

  let index = 0;

  const n = Math.floor(
    (r - size * .43) / spacing
  );

  for (let i = -n; i <= n; i++) {

    const dy = i * spacing;

    const width = 2 * Math.sqrt(
      Math.max(
        0,
        (r - 1) ** 2 -
        (Math.abs(dy) + size * .43) ** 2
      )
    );

    const count = Math.floor(
      (width - 1) / advance
    );

    if (count <= 0) continue;

    let x = CX - count * advance / 2;

    for (let j = 0; j < count; j++) {

      ctx.fillText(
        text[index++ % text.length],
        x,
        center + dy
      );

      x += advance;
    }
  }

  ctx.restore();
}
