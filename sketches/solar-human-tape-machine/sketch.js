/*
Title: Solar Human Tape
Name: Kyuri Kim (Q-Ri)

Description:
This audio-visual sketch is based on a sound piece from my original music track,
where I recorded my own voice and mixed it with a Minilogue synthesiser.
The track begins with the phrase “This is human QRIAN.”
Another version of this piece, which was previously performed together as a chopped sample,
was composed using an AI-generated voice cloned from my own voice, which speaks the same sentence. 
In this sketch, however, only the human voice is used,
emphasising the idea of solar existence and human presence.

The concept of the sun is central to this work and 
is influenced by my Four Pillars of Destiny fortune reading, which identifies me as a “sun” type.
This symbolism shaped the bright, revolving solar form at the centre of the visual system. 
Inspired by both this track and my preceding lunar work, 
as well as the timing of the voice recording during my departure from my former company,
I developed the idea of a digital “tape machine” mechanism, 
where sound, time, and motion are continuously looped and transformed.

Instructions:
- Click to start playback.
- Move the mouse left/right to control rotation direction and sound speed.
- Click again to trigger the secondary sound layer.

Acknowledgements:
- p5.Sound Library (FFT, Amplitude)
- p5.js Reference (p5.js Contributors)
- OpenAI (2025) ChatGPT (GPT-4), used for assistance with sound mapping logic.
*/



let sound;
let sound2;

let amplitude;
let amplitude2;
let fft;
let fft2;

let playbackChange = 0;
let baseAngle = 1;

function preload() {
  soundFormats('wav');
  sound = loadSound('minilogue_ai-company.wav'); // main loop
  sound2 = loadSound('QCUMBER.wav'); // secondary layer
}

function setup() {
  createCanvas(1280, 720);
  angleMode(DEGREES);

  sound.setLoop(true);

  // Amplitude analyzers
  amplitude = new p5.Amplitude();
  amplitude.setInput(sound);

  amplitude2 = new p5.Amplitude();
  amplitude2.setInput(sound2);

  // FFT analyzers
  fft2 = new p5.FFT(0.8, 256);
  fft2.setInput(sound2);

  fft = new p5.FFT(0.8, 256);
  fft.setInput(sound);

  document.getElementById('tape-status').textContent = 'Click to start';
}

function draw() {
  background(0);
  noStroke();

  // Get loudness levels
  let level = amplitude.getLevel();
  let level2 = amplitude2.getLevel();

  // Frequency analysis
  let spectrum = fft.analyze();
  let spectrum2 = fft2.analyze();
  let spectralCentroid = fft.getCentroid();

  // Map spectral information to colour / size
  let spectralColor = map(spectralCentroid, 200, 2000, 0, 255);
  let energyColor = fft.getEnergy('mid');
  let energySize = fft.getEnergy('highMid');
  let energyColor2 = fft2.getEnergy('mid');
  let energySize2 = fft2.getEnergy('highMid');

  // Mouse controls direction + speed
  let direction = 0;
  let rotationSpeed = 1;

  if (mouseX < width * 0.35) {
    direction = -1; // left side: reverse
    rotationSpeed = map(mouseX, 0, width * 0.35, 5, 1);
  } else if (mouseX > width * 0.65) {
    direction = 1; // right side: forward
    rotationSpeed = map(mouseX, width, width * 0.65, 5, 1);
  }

  baseAngle += rotationSpeed * direction;
  playbackChange = direction * rotationSpeed;

  // Map rotationSpeed to playback rate
  let playback = map(playbackChange, -5, 5, 0.5, 1.5);
  sound.rate(constrain(playback, 0.5, 1.5));

  // OUTER RING
  let numCircles = 8;
  fill(energyColor * spectralColor, spectralColor, energyColor);

  for (let i = 0; i < numCircles; i++) {
    let angle = map(i, 0, numCircles, 0, 360) + baseAngle;
    let radius = 200 + sin(frameCount + i * 20) * 10;

    let x = width / 2 + radius * sin(angle);
    let y = height / 2 + radius * cos(angle);

    ellipse(x, y, energySize + level * 200);
  }

  // CENTRAL FORM 
  fill(energyColor2 * energySize2, energyColor2, energyColor2);
  ellipse(width / 2, height / 2, energySize2 + level2 * 300);
}

function mousePressed() {
  // First click starts main track; subsequent clicks layer the second sound
  document.getElementById('tape-status').style.display = 'none';
  if (!sound.isPlaying()) {
    sound.play();
  } else {
    // Play second sound once on click
    sound2.play();
  }
}

// function windowResized() {
//   resizeCanvas(windowWidth, windowHeight);
// }
