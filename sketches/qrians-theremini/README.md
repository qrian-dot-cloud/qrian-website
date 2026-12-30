# QRIAN’s Theremini  

Kyuri Kim (Q-Ri)
(2026)

## Description  

QRIAN’ s Theremini is a gesture-controlled sound instrument built using p5.js and MediaPipe hand tracking. Inspired by the electronic hardware instrument Theremin and the Moog Theremini, the system allows users to control pitch and sound parameters through hand movements captured by a webcam, translating physical gestures into digital sound interaction.

## How to Run  

1. Open the project folder  
2. Open the project using the p5.js editor or a local server  
3. Ensure webcam access is enabled in your browser  
4. Run the sketch  

## Interaction  

- Use both hands in front of the webcam  
- Pinch with your fingers to activate sound  

### System behaviour  

- Right-hand pinch → controls pitch (vertical position mapped to frequency)  
- Left-hand pinch → controls amplitude (vertical position mapped to volume)  
- Sound only plays when both hands are pinching  
- Smooth interpolation is applied to avoid abrupt changes in sound  

## Acknowledgements  

- Two-hand pinch template introduced during the lab session  
- p5.js and p5.sound documentation (Oscillator, amplitude and frequency mapping)
- Inspired by the Theremin and the Moog Theremini  
- OpenAI (2026) ChatGPT (for debugging and sound interaction code) 
