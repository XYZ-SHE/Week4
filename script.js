// --- Global Variables ---
let languageData;
let languageParticles = [];
let yearSlider;
let yearValueDisplay;


// --- Constants (Settings for my project) ---
const PARTICLE_SIZE_MIN = 16;
const PARTICLE_SIZE_MID = 22;
const PARTICLE_SIZE_MAX = 28;
const PADDING = 20; // Keep particles from touching the absolute edge.

// Storing colors in an object to keep them organized.
const COLORS = {
  CRITICALLY: [255, 0, 255],   // Fluorescent Magenta
  ENDANGERED: [255, 255, 0],   // Fluorescent Yellow
  VULNERABLE: [0, 255, 255],   // Fluorescent Cyan
  EXTINCT: [106, 13, 173],     // Dark Purple (for extinct languages, no glow)
  DEFAULT: [52, 152, 219]
};


// --- p5.js Core Functions ---

// preload() runs first, used for loading assets like my JSON file.
function preload() {
  languageData = loadJSON('languages.json');
}

// setup() runs once at the beginning to set up the canvas and initial objects.
function setup() {
  let canvasContainer = select('#canvasContainer');
  let canvas = createCanvas(canvasContainer.width, canvasContainer.height);
  canvas.parent('canvasContainer');
  
  yearSlider = select('#yearSlider');
  yearValueDisplay = select('#yearValue');

  initializeParticles();
}

// draw() is the main animation loop. It runs about 60 times per second.
function draw() {
  background(18, 18, 18);

  let currentYear = yearSlider.value();
  yearValueDisplay.html(currentYear);

  // Loop through all particles and run their methods.
  languageParticles.forEach(particle => {
    particle.update(currentYear);
    particle.display();
    particle.checkBoundary();
  });
}


// --- Event Handlers ---

// This function makes the canvas responsive when the browser window changes.
function windowResized() {
    let canvasContainer = select('#canvasContainer');
    resizeCanvas(canvasContainer.width, canvasContainer.height);
}

function mousePressed() {
  // Loop backwards so I click the particle on top.
  for (let i = languageParticles.length - 1; i >= 0; i--) {
    if (languageParticles[i].isClicked(mouseX, mouseY)) {
      updateInfoPanel(languageParticles[i].data);
      languageParticles[i].highlight();
      break; // Stop after finding the first one.
    }
  }
}


// --- Helper Functions ---

function initializeParticles() {
  for (let lang of Object.values(languageData)) {
    languageParticles.push(new LanguageParticle(lang));
  }
}

// This function builds the HTML for the info panel.
function updateInfoPanel(data) {
  let detailDiv = select('#detail');
  detailDiv.html(''); // Clear old info first.

  const infoItems = [
    { label: 'Name', value: data.name },
    { label: 'Status', value: data.status },
    { label: 'Country/Region', value: data.country.join(', ') },
    { label: 'ISO 639-3', value: data.iso_639_3 || 'N/A' },
    { label: 'Predicted Extinction Year', value: data.Time || 'No long-term prediction' }
  ];

  // Create HTML elements for each piece of info.
  infoItems.forEach(item => {
    let itemDiv = createDiv('');
    itemDiv.addClass('info-item');
    itemDiv.parent(detailDiv);

    let labelSpan = createSpan(item.label + ':');
    labelSpan.addClass('info-label');
    labelSpan.parent(itemDiv);

    let valueSpan = createSpan(item.value);
    valueSpan.addClass('info-value');
    valueSpan.parent(itemDiv);
  });
}


// --- LanguageParticle Class ---
// This is the blueprint for all my language circle objects.
class LanguageParticle {
  constructor(data) {
    this.data = data;
    this.pos = createVector(random(PADDING, width - PADDING), random(PADDING, height - PADDING));
    this.vel = p5.Vector.random2D().mult(random(0.5, 1.2)); // Give it a random speed and direction.
    this.size = this.getSizeByStatus(data.status);
    this.baseColor = this.getColorByStatus(data.status);
    this.currentColor = this.baseColor;
    this.isExtinct = false;
    this.currentSize = this.size;
    this.highlightFrames = 0;
  }
  
  getSizeByStatus(status) {
    if (!status) return PARTICLE_SIZE_MID;
    status = status.toLowerCase();
    if (status.includes("critically")) return PARTICLE_SIZE_MIN;
    if (status.includes("severely") || status.includes("definitely") || status.includes("endangered")) return PARTICLE_SIZE_MID;
    if (status.includes("vulnerable")) return PARTICLE_SIZE_MAX;
    return PARTICLE_SIZE_MID;
  }

  getColorByStatus(status) {
    if (!status) return color(...COLORS.DEFAULT);
    status = status.toLowerCase();
    if (status.includes("critically")) return color(...COLORS.CRITICALLY);
    if (status.includes("severely") || status.includes("definitely") || status.includes("endangered")) return color(...COLORS.ENDANGERED);
    if (status.includes("vulnerable")) return color(...COLORS.VULNERABLE);
    return color(...COLORS.DEFAULT);
  }

  // Update logic runs every frame.
  update(currentYear) {
    this.pos.add(this.vel);

    this.isExtinct = this.data.Time && currentYear >= this.data.Time;

    if (this.isExtinct) {
      // If extinct, smoothly shrink to nothing.
      this.currentColor = color(...COLORS.EXTINCT);
      this.currentSize = lerp(this.currentSize, 0, 0.05); // lerp() is great for smooth animations.
    } else {
      // Otherwise, stay at normal size.
      this.currentColor = this.baseColor;
      this.currentSize = lerp(this.currentSize, this.size, 0.1);
    }
    
    if (this.highlightFrames > 0) {
        this.highlightFrames--;
    }
  }

  // Display handles all the drawing.
  display() {
    if (this.currentSize < 1) return; // Don't draw if it's invisible.

    // This is the key part for the glow effect.
    // It's not a standard p5 function, it uses the browser's 2D canvas context directly.
    if (!this.isExtinct) {
        drawingContext.shadowBlur = 8;
        drawingContext.shadowColor = this.currentColor;
    }

    noStroke();
    fill(this.currentColor);
    ellipse(this.pos.x, this.pos.y, this.currentSize, this.currentSize);

    // Important to reset the shadow so it doesn't affect other elements.
    drawingContext.shadowBlur = 0;

    // Draw the highlight ring if active.
    if (this.highlightFrames > 0) {
        noFill();
        strokeWeight(3);
        stroke(255, 255, 255, 150);
        ellipse(this.pos.x, this.pos.y, this.currentSize + 10, this.currentSize + 10);
    }
  }

  // Makes the particles bounce off the inner walls (defined by PADDING).
  checkBoundary() {
    let radius = this.currentSize / 2;
    if (this.pos.x < PADDING + radius || this.pos.x > width - PADDING - radius) {
      this.vel.x *= -1;
    }
    if (this.pos.y < PADDING + radius || this.pos.y > height - PADDING - radius) {
      this.vel.y *= -1;
    }
  }

  // Check if the mouse click is inside the circle.
  isClicked(mx, my) {
    let d = dist(mx, my, this.pos.x, this.pos.y);
    return d < this.currentSize / 2 && !this.isExtinct;
  }
  
  highlight() {
      this.highlightFrames = 30; // highlight for 30 frames (about half a second).
  }
}

