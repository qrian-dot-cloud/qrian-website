# Don’t Ring, as I Can See You  

Kyuri Kim (Q-Ri)
(2026)

## Description  

Don’t Ring, as I Can See You is a data-driven textified artwork developed using my own self-surveillance data captured through a Ring camera system. Using a CSV file of recorded events,including filename, identity, and day, the machine processes and reinterprets everyday domestic monitoring data as a generative story.

## How to Run  

1. Open the project folder  
2. Open the project using the p5.js editor or a local server  
3. Ensure the file `Ring2.csv` is in the same directory  
4. Run the sketch  

## Interaction  

- Click anywhere on the canvas to generate a new story  

### System behaviour  

- A random day is selected from the dataset  
- Events from that day are sorted chronologically  
- A Markov chain generates a sequence of identity labels  
- These are combined with real timestamps  
- Text templates generate a speculative narrative  

## Data  

The dataset is derived from personal Ring CCTV recordings and includes:

- Filename  
- Identity label (e.g. Q, Delivery, Neighbour(s))  
- Day  

Time information is extracted from the filename and used to structure the narrative timeline.

## Acknowledgements  

- Markov chain model introduced during the lab session  
- p5.js reference (loadTable() and data processing functions) 
- Ring website (data source)  
- OpenAI (2026) ChatGPT (for debugging and converting JSON from CSV)  

## Web presentation (2026)

The web presentation retains the original CSV data, JSON conversion artefact,
identity categories, Markov chain, real timestamps and sentence templates.
The browser sketch still reads Ring2.csv directly; Ring2.json and convert.js
are retained as documentation of the data-processing stage. The original
converter writes Ring.json, not Ring2.json.

The doorbell is made from continuous text, with the repeated strings
ASICANSEEYOU and DONTRING forming two circular regions. Select the lower
circle to generate a new narrative. Shorter narratives repeat typographically
to fill the body; this does not create additional records.

Run index.html using a local web server. The original presentation source
(index.html, style.css, sketch.js) is preserved in original/. The original
HTML there references the shared assets at its original location; copy those
source files back to the project root in a separate copy to run that version.

The CSV and JSON contain actual domestic monitoring metadata. Review the
disclosure of filenames, dates, times and identity labels before publishing.
