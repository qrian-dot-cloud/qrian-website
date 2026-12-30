/*
QRIAN’s Theremini
(2026)
*/

let handPose;
let video;
let hands = [];

let osc;
let reverb;
let audioStarted = false;

// Line connecting the two pinch points
let pinchLine = [];

// Smoothed sound values
let targetFreq = 440;
let currentFreq = 440;
let targetAmp = 0;
let currentAmp = 0;

// Pinch states
let leftPinching = false;
let rightPinching = false;
let leftPinchPos = null;
let rightPinchPos = null;

// Visual/audio constants
const CANVAS_W = 640;
const CANVAS_H = 480;
const OSC_TYPE = "sine";
const MIN_FREQ = 120;
const MAX_FREQ = 1200;
const PITCH_STEPS = 8;
const FREQ_SMOOTH = 0.35;
const AMP_SMOOTH = 0.15;
const REVERB_TIME = 0.8;
const REVERB_DECAY = 0.5;

function preload() {
  const options = {
    maxHands: 2,
    flipped: true
  };

  handPose = ml5.handPose(options);
}

function setup() {
  createCanvas(CANVAS_W, CANVAS_H);

  video = createCapture(VIDEO, { flipped: true });
  video.size(CANVAS_W, CANVAS_H);
  video.hide();

  handPose.detectStart(video, gotHands);

  // Default line positions before pinch is detected
  pinchLine.push(createVector(width * 0.3, height * 0.5));
  pinchLine.push(createVector(width * 0.7, height * 0.5));

  setupAudio();
}

function setupAudio() {
  osc = new p5.Oscillator(OSC_TYPE);
  osc.freq(currentFreq);
  osc.amp(0);
  osc.start();

  reverb = new p5.Reverb();
  reverb.process(osc, REVERB_TIME, REVERB_DECAY);
}

function draw() {
  image(video, 0, 0, width, height);

  processHands();
  updateSound();

  drawKeypoints();
  drawPinchLine();
  drawUI();
}

function gotHands(results) {
  hands = results;
}

// Detect pinch gestures, assign handedness, and map each hand to a sound parameter
function processHands() {
  resetHandState();

  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];
    const keypoints = hand.keypoints;

    const wrist = keypoints[0];
    const thumb = keypoints[4];
    const indexFinger = keypoints[8];
    const middleBase = keypoints[9];

    const pinchDistance = dist(thumb.x, thumb.y, indexFinger.x, indexFinger.y);
    const handSize = dist(wrist.x, wrist.y, middleBase.x, middleBase.y);
    const pinchThreshold = map(handSize, 50, 200, 20, 80);

    const isPinching = pinchDistance < pinchThreshold;
    const handedness = getHandedness(hand, thumb.x);

    drawPinchMarkers(thumb, indexFinger, isPinching);

    if (!isPinching) continue;

    if (handedness === "Left") {
      updateLeftHand(thumb);
    } else if (handedness === "Right") {
      updateRightHand(thumb);
    }
  }

  // Only play when both hands are pinching
  if (!(leftPinching && rightPinching)) {
    targetAmp = 0;
  }
}

function resetHandState() {
  leftPinching = false;
  rightPinching = false;
  leftPinchPos = null;
  rightPinchPos = null;
}

function getHandedness(hand, thumbX) {
  if (hand.handedness) return hand.handedness;
  return thumbX < width / 2 ? "Left" : "Right";
}

function updateLeftHand(thumb) {
  leftPinching = true;
  leftPinchPos = createVector(thumb.x, thumb.y);

  pinchLine[0].x = thumb.x;
  pinchLine[0].y = thumb.y;

  // Top = louder, bottom = quieter
  targetAmp = map(thumb.y, height, 0, 0, 1, true);
}

// Map the right-hand pinch position to stepped pitch values
function updateRightHand(thumb) {
  rightPinching = true;
  rightPinchPos = createVector(thumb.x, thumb.y);

  pinchLine[1].x = thumb.x;
  pinchLine[1].y = thumb.y;

  const stepIndex = constrain(
    floor(map(thumb.y, height, 0, 0, PITCH_STEPS, true)),
    0,
    PITCH_STEPS - 1
  );

  targetFreq = map(stepIndex, 0, PITCH_STEPS - 1, MIN_FREQ, MAX_FREQ);
}

// Smooth frequency and amplitude changes to avoid abrupt jumps in sound
function updateSound() {
  currentFreq = lerp(currentFreq, targetFreq, FREQ_SMOOTH);
  currentAmp = lerp(currentAmp, targetAmp, AMP_SMOOTH);

  osc.freq(currentFreq);
  osc.amp(currentAmp, 0.05);
}

function drawPinchMarkers(thumb, indexFinger, isPinching) {
  fill(255, 255, 0);
  noStroke();
  ellipse(indexFinger.x, indexFinger.y, 10, 10);

  fill(255, 0, 0);
  ellipse(thumb.x, thumb.y, 10, 10);

  if (isPinching) {
    fill(0, 0, 255);
    ellipse(thumb.x, thumb.y, 20, 20);
  }
}

function drawPinchLine() {
  if (!leftPinching || !rightPinching) return;

  stroke(255, 0, 0);
  strokeWeight(8);
  line(pinchLine[0].x, pinchLine[0].y, pinchLine[1].x, pinchLine[1].y);
}

function drawKeypoints() {
  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];

    for (let j = 0; j < hand.keypoints.length; j++) {
      const keypoint = hand.keypoints[j];
      fill(0, 255, 0, 120);
      noStroke();
      circle(keypoint.x, keypoint.y, 8);
    }
  }
}

function drawUI() {
  fill(0, 150);
  noStroke();
  rect(10, 10, 190, 95, 10);

  fill(255);
  textSize(14);
  text("QRIAN's Theremini <3", 20, 30);
  text("Amp: " + nf(currentAmp, 1, 2), 20, 70);
  text("Freq: " + nf(currentFreq, 1, 1) + " Hz", 20, 90);
}

function mousePressed() {
  if (!audioStarted) {
    userStartAudio();
    audioStarted = true;
  }
}