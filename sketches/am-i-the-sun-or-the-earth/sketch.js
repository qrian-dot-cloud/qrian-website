/*
Title: Orbit: Am I the Sun or the Earth?
Name: Kyuri Kim (Q-Ri)

Description:
This mini-hackathon prototype responds to the theme “orbit” through a real-time audiovisual system. 
A glowing sun sits at the centre while the Earth orbits on an elliptical path. 
Webcam brightness at the centre of the screen controls the direction and acceleration of the orbit,
while microphone volume controls the pulsation of the sun. 
Sound input also triggers polyphonic sine-wave harmonies based on a D Dorian scale.

This piece questions identity, influence, and gravity by inviting the audience to speak the question:
“Am I the Sun, or the Earth?” aloud into the system.

Instructions:
- Allow webcam and microphone access when prompted.
- Click once on the screen to activate the audio.
- Move light or dark objects in front of the webcam:
    • Bright = orbit accelerates forward  
    • Dark   = orbit accelerates backward  
- Read aloud: “Am I the Sun, or the Earth?” into the microphone to:
    • Pulse the sun’s size
    • Trigger polyphonic harmony

Acknowledgements:
- p5.js Reference (p5.js Contributors)
- p5.Sound Library (microphone input, oscillators, envelopes)
- The Nature of Code – Daniel Shiffman (orbital motion, angular velocity & acceleration)
- OpenAI (2025) ChatGPT (GPT-4), used for:
  • Understanding arc() for front/back orbital depth illusion
  • Debugging webcam brightness → motion mapping
  • Conceptual support for sound interaction and D Dorian scale logic
*/

// Sine modulation for background animation
let waveAngle = 0;   
let waveSpeed = 0.05;

// Orbital motion variables
let angle = 0;        
let angVel = 0;       
let angAcc = 0;      

// Webcam & Sun
let cam;              
let sun;             

// Audio system
let audioContextOn = false;
let mic;

// Smoothed volume for responsive pulsing
let curVol = 0;
let averagingAmount = 0.9;

// Background animation phase
let bandAngle = 0;    

// Polyphonic sound system
let activeVoices = [];
let noteTriggered = false; 

// D Dorian scale (frequency set)
let scale = [
  220.00, 246.94, 261.63, 293.66, 329.63, 369.99, 392.00,
  440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 784.00
];


// SETUP

function setup() {
  createCanvas(1280, 720);
  noStroke();
  textAlign(CENTER);

  // Audio must be activated by user interaction
  getAudioContext().suspend();
  mic = new p5.AudioIn();

  // Webcam setup
  cam = createCapture(VIDEO);
  cam.size(160, 120);
  cam.hide();

  // Create Sun object at centre
  sun = new Sun(0, 0, 50);
}


// DRAW LOOP

function draw() {
  background(15, 20, 50);
  translate(width / 2, height / 2);

  // Orbit ellipse radii
  let rx = 540;
  let ry = 14;

  // Earth position on ellipse
  let x = rx * cos(angle);
  let y = ry * sin(angle);

  // Determines front / back illusion
  let isFront = y > 0;

  // Animate background bands
  bandAngle += 0.02;
  drawBands(40);

  // WEBCAM → MOTION CONTROL

  cam.loadPixels();
  let grey = 0;
  let bin = 0;

  if (cam.pixels.length > 0) {
    let cx = int(cam.width / 2);
    let cy = int(cam.height / 2);
    let idx = (cy * cam.width + cx) * 4;

    let r = cam.pixels[idx + 0];
    let g = cam.pixels[idx + 1];
    let b = cam.pixels[idx + 2];

    // Convert centre pixel to brightness
    grey = (r + g + b) / 3;
    bin = grey > 150 ? 255 : 0;
  }

  // Bright/light controls orbital acceleration direction
  angAcc = bin === 255 ? 0.0008 : -0.0008;

  // Apply physics-style damping
  angVel += angAcc;
  angVel *= 0.99;
  angVel = constrain(angVel, -0.02, 0.02);
  angle += angVel;


  // MICROPHONE → SUN + SOUND 

  if (audioContextOn) {
    let newVol = mic.getLevel() * averagingAmount;
    curVol = curVol * (1 - averagingAmount) + newVol;

    // Sound controls sun radius
    let pulse = map(curVol, 0, 0.3, 0, 15);
    sun.r = 40 + pulse;

    // Trigger polyphonic harmony when loud enough
    if (pulse > 3 && !noteTriggered) {
      triggerRandomHarmony();
      noteTriggered = true;
    } else if (pulse <= 5) {
      noteTriggered = false;
    }

    waveAngle += waveSpeed + curVol * 0.5;
  } else {
    sun.r = 40;
  }


  // Slight orbit tilt illusion
  rotate(y * 0.0375);

  // Draw Sun (back layer)
  sun.update();
  sun.display();

  // Back half of orbit arc
  push();
  stroke(100); 
  noFill();
  arc(0, 0, 1200, 60, PI, 0);
  pop();

  // Draw Earth when behind
  if (!isFront) Earth(x, y, 140);

  // Redraw Sun for depth dominance
  sun.update();
  sun.display();

  // Front half of orbit arc
  push();
  stroke(200);
  noFill();
  arc(0, 0, 1200, 69, 0, PI);
  pop();

  // Draw Earth when in front
  if (isFront) Earth(x, y, 146);

  // Update polyphonic voices
  activeVoices = activeVoices.filter(v => v.update());
}


// AUDIO ACTIVATION 

function mousePressed() {
  if (!audioContextOn) {
    audioContextOn = true;
    userStartAudio();
    mic.start();
  }
}


// BACKGROUND BANDS 

function drawBands(radius) {
  push();
  rotate(-0.375);

  let bandCount = 15;

  for (let i = 0; i < bandCount; i++) {
    let lat = map(i, 0, bandCount - 1, -PI / 2, PI / 2);
    let y = sin(lat) * radius * 3;
    let bandR = cos(lat) * radius * 2;
    let offset = sin(bandAngle + lat * 6) * 20;

    fill(255, 20, 20, 80);
    ellipse(offset * radius, y, bandR * 3, radius * 6);
  }
  pop();
}


// SUN CLASS

class Sun {
  constructor(x, y, r) {
    this.x = x;
    this.y = y;
    this.r = r;
    this.angle = 0;
    this.rotationSpeed = 0.02;
  }

  update() {
    this.angle += this.rotationSpeed;
  }

  display() {
    push();
    translate(this.x, this.y);

    for (let i = this.r; i > 0; i--) {
      let inter = map(i, 0, this.r, 0, 1);
      let col = lerpColor(
        color(255, 220, 80, 70),
        color(255, curVol * 500, 0, 60),
        inter
      );
      fill(col);
      circle(0, 0, i * 10);
    }

    pop();
  }
}


// EARTH DRAWING

function Earth(x, y, size) {
  push();
  translate(x, y);
  for (let i = size / 2; i > 0; i--) {
    let inter = map(i, 0, size / 2, 0, 1);
    let col = lerpColor(color(50, 100, 200, 90), color(150, 200, 255, 90), inter);
    fill(col);
    noStroke();
    circle(0, 0, i * 2);
  }
  pop();
}


// POLYPHONIC VOICE CLASS

class Voice {
  constructor(frequency, duration) {
    this.osc = new p5.Oscillator('sine');
    this.osc.freq(frequency);
    this.osc.start();
    
    this.env = new p5.Envelope();
    this.env.setADSR(0.1, 0.25, 0.3, 0.7);
    this.env.setRange(0.5, 0);
    this.env.play(this.osc);
    
    this.startTime = millis();
    this.duration = duration;
  }

  update() {
    if (millis() - this.startTime > this.duration + this.env.releaseTime * 1000) {
      this.osc.stop();
      return false;
    }
    return true;
  }
}


// HARMONY TRIGGER

function triggerRandomHarmony() {
  let numNotes = int(random(1, 4));
  for (let i = 0; i < numNotes; i++) {
    let freq = random(scale);
    activeVoices.push(new Voice(freq, 400));
  }
}


// function windowResized() {
//   resizeCanvas(windowWidth, windowHeight);
// }
