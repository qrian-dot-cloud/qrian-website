(() => {
  if (!window.p5) {
    console.warn('p5.js is not available; QRIAN.world was not started.');
    return;
  }

  if (!window.WORKS && typeof WORKS === 'undefined') {
    console.warn('WORKS data is missing.');
    return;
  }

  if (window.QRIAN?.ensureGooFilter) {
    QRIAN.ensureGooFilter('goo-world', 1.5);
  }

  new p5((p) => {
    const BG = [10, 13, 18];
    const COLOR = [188, 228, 230];

    let nodes = [];
    let tooltip = null;
    let previousHoveredTitle = null;
    let selectedMobileNode = null;
    let lastTouchAt = 0;
    let wasHoveringEmptyBigTear = false;

    function isMobileMode() {
      return (
        window.innerWidth <= 640 ||
        window.matchMedia('(hover: none) and (pointer: coarse)').matches
      );
    }
    
    // iPad/tablet portrait layout only.
    // This does NOT include phones because phones already have their own layout.
    function isTabletPortrait() {
      return (
        window.innerWidth > 640 &&
        window.innerWidth <= 1024 &&
        window.matchMedia('(orientation: portrait)').matches &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches
      );
    }

    function isTabletLandscape() {
      return (
        window.innerWidth > 640 &&
        window.innerWidth <= 1366 &&
        window.matchMedia('(orientation: landscape)').matches &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches
      );
    }
    
    // Visual layout:
    // phone + portrait tablet = mobile-style layout
    // landscape tablet + desktop = desktop-style layout
    function isMobileLayout() {
      return window.innerWidth <= 640 || isTabletPortrait();
    }
    
    function sidebarOffsetX() {
      return isMobileLayout() ? 0 : 280;
    }
    
    function sidebarOffsetY() {
      return isMobileLayout() ? 70 : 0;
    }

    function nodeScale() {
      const raw =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--world-node-scale')
          .trim();

      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }

    function sharedTagCount(a, b) {
      return a.tags.filter((tag) => b.tags.includes(tag)).length;
    }

    function tagSimilarity(a, b) {
      const shared = sharedTagCount(a, b);
      if (shared === 0) return 0;

      const unionSize = new Set([...a.tags, ...b.tags]).size;
      return shared / unionSize;
    }

    function teardropPath(cx, cy, r) {
      const w = r * 1.3;
      const h = r * 1.5;
      const top = cy - h / 2;
      const bottom = cy + h / 2;

      p.drawingContext.beginPath();
      p.drawingContext.moveTo(cx, top);

      p.drawingContext.bezierCurveTo(
        cx + w / 2,
        cy - h * 0.08,
        cx + w / 2,
        cy + h * 0.32,
        cx,
        bottom
      );

      p.drawingContext.bezierCurveTo(
        cx - w / 2,
        cy + h * 0.32,
        cx - w / 2,
        cy - h * 0.08,
        cx,
        top
      );

      p.drawingContext.closePath();
    }

    function centerOfWorld() {
      // PHONE 
      if (window.innerWidth <= 640) {
        return {
          x: p.width * 0.5,
          y: p.height * 0.7
        };
      }
    
      // IPAD / TABLET PORTRAIT only
      if (isTabletPortrait()) {
        return {
          x: p.width * 0.5,
          y: p.height * 0.65
        };
      }

      // IPAD / TABLET LANDSCAPE
      if (isTabletLandscape()) {
        return {
          x:
            sidebarOffsetX() +
            (p.width - sidebarOffsetX()) * 0.34,
          y:
            sidebarOffsetY() +
            (p.height - sidebarOffsetY()) / 2
        };
      }
    
      // DESKTOP 
      return {
        x:
          sidebarOffsetX() +
          (p.width - sidebarOffsetX()) * 0.38,
        y:
          sidebarOffsetY() +
          (p.height - sidebarOffsetY()) / 2
      };
    }

    function nodeHitRadius(node) {
      /*
        Keep the visible tears delicate but make the touch target
        large enough for a finger.
      */
      return isMobileMode()
        ? Math.max(node.r + 6, 24)
        : node.r + 2;
    }

    function nodeAt(x, y) {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const node = nodes[i];

        if (
          p.dist(x, y, node.x, node.y) <
          nodeHitRadius(node)
        ) {
          return node;
        }
      }

      return null;
    }

    function positionCaption() {
      const photo = document.getElementById('hover-photo');
      const caption = document.getElementById('hover-caption');

      if (!photo || !caption) return;

      const rect = photo.getBoundingClientRect();
      const styles = getComputedStyle(document.documentElement);
      const gap =
        parseFloat(styles.getPropertyValue('--world-caption-gap')) || 12;

      caption.style.top = `${rect.bottom + gap}px`;

      if (isMobileLayout()) {
        caption.style.left = '50%';
        caption.style.right = 'auto';
        caption.style.transform = 'translateX(-50%)';
        caption.style.width = 'min(84vw, 360px)';
        caption.style.maxWidth = '360px';
        caption.style.textAlign = 'center';
      } else {
        caption.style.left = 'auto';
        caption.style.right =
          `${window.innerWidth - rect.right}px`;
        caption.style.transform = 'none';
        caption.style.width = 'auto';
        caption.style.maxWidth = `${rect.width * 1.9}px`;
        caption.style.textAlign = 'right';
      }
    }


    function setupEmptyBigTearSound() {
      const hoverPhoto = document.getElementById('hover-photo');
      const hoverImg = document.getElementById('hover-img');
    
      if (!hoverPhoto || !hoverImg) return;
    
      function isInsideBigTear(clientX, clientY) {
        const rect = hoverPhoto.getBoundingClientRect();
    
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
    
        const radiusX = rect.width / 2;
        const radiusY = rect.height / 2;
    
        const dx = (clientX - centerX) / radiusX;
        const dy = (clientY - centerY) / radiusY;
    
        return dx * dx + dy * dy <= 1;
      }
    
      // Desktop: cursor enters the big tear
      window.addEventListener('mousemove', (event) => {
        if (isMobileMode()) {
          wasHoveringEmptyBigTear = false;
          return;
        }
    
        // Network tear preview is already producing its own sound
        if (hoverImg.classList.contains('active')) {
          wasHoveringEmptyBigTear = false;
          return;
        }
    
        const isInside = isInsideBigTear(
          event.clientX,
          event.clientY
        );
    
        if (isInside && !wasHoveringEmptyBigTear) {
          if (typeof playSwoosh === 'function') {
            playSwoosh();
          }
    
          wasHoveringEmptyBigTear = true;
        }
    
        if (!isInside) {
          wasHoveringEmptyBigTear = false;
        }
      });
    
      // Mobile: touching the big tear
      window.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType === 'mouse') return;
          if (!isMobileMode()) return;
      
          if (!isInsideBigTear(event.clientX, event.clientY)) {
            return;
          }
      
          // A project is already previewed:
          // tapping the large tear enters that project.
          if (selectedMobileNode && selectedMobileNode.link) {
            window.location.href = selectedMobileNode.link;
            return;
          }
      
          // No preview:
          // the large tear simply resonates.
          if (typeof playSwoosh === 'function') {
            playSwoosh();
          }
        },
        { passive: true }
      );
    }

    function renderWorkDescription(element, text) {
      if (!element) return;
    
      /*
        Expected format:
        "Virtual Reality Experience (quest3, scene/sound design, spatial narrative)"
    
        Renders as:
        Virtual Reality Experience
        quest3 · scene/sound design · spatial narrative
    
        Each small detail is kept intact, so wrapping happens
        BETWEEN items rather than in the middle of a phrase.
      */
      const value = text || '';
    
      if (element.dataset.description === value) return;
      element.dataset.description = value;
    
      const match = value.match(/^(.+?)\s*\((.+)\)\s*$/);
    
      element.replaceChildren();
    
      // If a description has no "(...)" structure, keep it simple.
      if (!match) {
        element.textContent = value;
        return;
      }
    
      const type = match[1].trim();
      const details = match[2]
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    
      const typeEl = document.createElement('div');
      typeEl.className = 'work-type';
      typeEl.textContent = type;
    
      const detailsEl = document.createElement('div');
      detailsEl.className = 'work-details';
    
      details.forEach((detail, index) => {
        const item = document.createElement('span');
        item.className = 'work-detail';
    
        item.textContent =
          index < details.length - 1
            ? `${detail} ·`
            : detail;
    
        detailsEl.appendChild(item);
      });
    
      element.appendChild(typeEl);
      element.appendChild(detailsEl);
    }

    function updateHoverDOM(hovered) {
      const hoverImg = document.getElementById('hover-img');
      const hoverCaption = document.getElementById('hover-caption');
      const hoverSeries = document.getElementById('hover-series');
      const hoverTitle = document.getElementById('hover-title');
      const hoverKeywords = document.getElementById('hover-keywords');

      const currentTitle = hovered ? hovered.title : null;

      if (
        currentTitle &&
        currentTitle !== previousHoveredTitle &&
        typeof playSwoosh === 'function'
      ) {
        playSwoosh();
      }

      previousHoveredTitle = currentTitle;

      if (!hovered) {
        if (tooltip) tooltip.style.opacity = 0;
        hoverImg?.classList.remove('active');
        hoverCaption?.classList.remove('active');
        document.body.style.cursor = 'default';
        return;
      }

      if (tooltip) {
        if (isMobileMode()) {
          tooltip.style.opacity = 0;
        } else {
          tooltip.textContent = hovered.title;
          tooltip.style.left = `${hovered.x}px`;
          tooltip.style.top = `${hovered.y}px`;
          tooltip.style.opacity = 1;
        }
      }

      document.body.style.cursor =
        isMobileMode() ? 'default' : 'pointer';

      if (hoverImg) {
        if (!hovered.imgUrl) {
          hoverImg.classList.remove('active');
          hoverImg.removeAttribute('src');
          delete hoverImg.dataset.current;
        } else {
          if (hoverImg.dataset.current !== hovered.imgUrl) {
            hoverImg.src = hovered.imgUrl;
            hoverImg.dataset.current = hovered.imgUrl;
          }
          hoverImg.classList.add('active');
        }
      }

      if (hoverTitle) {
        hoverTitle.textContent = hovered.title;

        if (hovered.year) {
          const yearEl = document.createElement('span');
          yearEl.className = 'world-year';
          yearEl.textContent = ` (${hovered.year})`;
          hoverTitle.appendChild(yearEl); 
        }
      }

      if (hoverKeywords) {
        renderWorkDescription(hoverKeywords, hovered.desc);
      }

      if (hoverSeries) {
        hoverSeries.textContent = hovered.series
        ? `#${hovered.series.replace(/\s+/g, '')}`
        : '';

        hoverSeries.style.display =
        hovered.series ? 'block' : 'none';
    }

      hoverCaption?.classList.add('active');
    }

    p.setup = function () {
      const canvas = p.createCanvas(window.innerWidth, window.innerHeight);
      p.pixelDensity(2);
      canvas.parent(document.body);
      canvas.id('world-layer');
      canvas.style('filter', 'url(#goo-world)');

      tooltip = document.getElementById('tooltip');

      /* menu sound */
      if (typeof attachHoverChime === 'function') {
        attachHoverChime('.code-nav a, .logo', playMenuBlip);
      }
      
      setupEmptyBigTearSound();

      const center = centerOfWorld();

      nodes = WORKS.map((work, index) => {
        const angle = (index / WORKS.length) * p.TWO_PI;
        const startRadius = 120;

        return {
          title: work.title,
          year: work.year || null,
          tags: work.tags,
          series: work.series || null,
          zone: work.zone || null,
          link: work.link || null,
          pin: work.pin || null,
          desc: work.desc || '',
          imgUrl: work.img,

          x:
            center.x +
            p.cos(angle) * startRadius +
            p.random(-20, 20),

          y:
            center.y +
            p.sin(angle) * startRadius +
            p.random(-20, 20),

          vx: 0,
          vy: 0,
          r: (5 + work.tags.length * 0.6) * nodeScale(),
          breatheOffset: p.random(p.TWO_PI)
        };
      });

      positionCaption();
      p.frameRate(28);

      setTimeout(
        () => p.resizeCanvas(window.innerWidth, window.innerHeight),
        150
      );
    };

    p.draw = function () {
      p.blendMode(p.BLEND);
      p.background(BG[0], BG[1], BG[2]);
      p.noStroke();

      let hovered = null;
      const center = centerOfWorld();

      for (const node of nodes) {
        for (const other of nodes) {
          if (other === node) continue;

          const dx = other.x - node.x;
          const dy = other.y - node.y;
          const d = p.constrain(p.mag(dx, dy), 20, 2000);

          const repel = 9500 / (d * d);
          node.vx -= (dx / d) * repel;
          node.vy -= (dy / d) * repel;

          const similarity = tagSimilarity(node, other);

          if (similarity > 0) {
            const pull = similarity * d * 0.00035;
            node.vx += (dx / d) * pull;
            node.vy += (dy / d) * pull;
          }

          if (node.series && other.series === node.series) {
            const seriesPull = d * 0.0012;
            node.vx += (dx / d) * seriesPull;
            node.vy += (dy / d) * seriesPull;
          }
        }

        node.vx += (center.x - node.x) * 0.00012;
        node.vy += (center.y - node.y) * 0.00012;

        if (node.pin) {
          const mapLeft = sidebarOffsetX();
          const mapTop = sidebarOffsetY();
          const mapW = p.width - mapLeft;
          const mapH = p.height - mapTop;
          const pinX = mapLeft + mapW * node.pin.x;
          const pinY = mapTop + mapH * node.pin.y;

          node.vx += (pinX - node.x) * 0.0015;
          node.vy += (pinY - node.y) * 0.0015;
        }

        node.vx *= 0.88;
        node.vy *= 0.88;
        node.x += node.vx;
        node.y += node.vy;

        const rawMaxRadius =
          p.min(
            p.width - sidebarOffsetX(),
            p.height - sidebarOffsetY()
          ) / 2 - 40;
        
        const maxRadius =
          isTabletPortrait()
            ? p.min(rawMaxRadius, 300)
            : rawMaxRadius;

        const dx2 = node.x - center.x;
        const dy2 = node.y - center.y;
        const distFromCenter = p.mag(dx2, dy2);

        if (distFromCenter > maxRadius) {
          const scale = maxRadius / distFromCenter;
          node.x = center.x + dx2 * scale;
          node.y = center.y + dy2 * scale;
        }

        if (
          !isMobileMode() &&
          p.dist(p.mouseX, p.mouseY, node.x, node.y) <
            nodeHitRadius(node)
        ) {
          hovered = node;
        }
      }

      if (isMobileMode()) {
        hovered = selectedMobileNode;
      }

      // Main connection layer
      p.blendMode(p.ADD);

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const similarity = tagSimilarity(a, b);

          if (similarity <= 0) continue;

          const isSeriesMate =
            a.series && a.series === b.series;
          const boost = isSeriesMate ? 1.6 : 1;

          p.stroke(
            COLOR[0],
            COLOR[1],
            COLOR[2],
            p.constrain(
              similarity * 110 * boost,
              15,
              85
            )
          );

          p.strokeWeight(
            p.constrain(
              similarity * 2.6 * boost,
              0.8,
              2.3
            )
          );

          p.line(a.x, a.y, b.x, b.y);
        }
      }

      p.noStroke();

      // Tear nodes
      for (const node of nodes) {
        const breathe =
          p.sin(p.frameCount * 0.02 + node.breatheOffset) * 3;
        const displayR = node.r + breathe / 2;
        const isHover = node === hovered;

        p.blendMode(p.ADD);
        p.noStroke();

        teardropPath(node.x, node.y, displayR + 3);
        p.drawingContext.fillStyle =
          `rgba(${COLOR[0]}, ${COLOR[1]}, ${COLOR[2]}, ` +
          `${(isHover ? 90 : 50) / 255})`;
        p.drawingContext.fill();

        p.blendMode(p.BLEND);

        teardropPath(node.x, node.y, displayR);
        p.drawingContext.fillStyle =
          `rgba(${COLOR[0]}, ${COLOR[1]}, ${COLOR[2]}, ` +
          `${(isHover ? 210 : 140) / 255})`;
        p.drawingContext.fill();
      }

      // Fine connection layer
      p.blendMode(p.ADD);

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const similarity = tagSimilarity(a, b);

          if (similarity <= 0) continue;

          const isSeriesMate =
            a.series && a.series === b.series;
          const boost = isSeriesMate ? 1.6 : 1;

          p.stroke(
            COLOR[0],
            COLOR[1],
            COLOR[2],
            p.constrain(
              similarity * 65 * boost,
              10,
              55
            )
          );

          p.strokeWeight(
            p.constrain(
              similarity * 1.6 * boost,
              0.5,
              1.5
            )
          );

          p.line(a.x, a.y, b.x, b.y);
        }
      }

      p.noStroke();
      updateHoverDOM(hovered);
    };

    p.touchStarted = function (event) {
      /*
        IMPORTANT:
        taps on navigation / links must remain normal browser taps.
        The world interaction should only consume taps on the canvas area.
      */
      const target = event && event.target;

      if (
        target &&
        target.closest &&
        target.closest('a, .sidebar, button, input, textarea, select')
      ) {
        return true;
      }

      if (!isMobileMode()) return true;

      lastTouchAt = Date.now();

      const touch =
        p.touches && p.touches.length
          ? p.touches[0]
          : { x: p.mouseX, y: p.mouseY };

      const tapped = nodeAt(touch.x, touch.y);

      if (!tapped) {
        selectedMobileNode = null;
        return false;
      }

      if (selectedMobileNode === tapped) {
        if (tapped.link) {
          window.location.href = tapped.link;
        }

        return false;
      }

      /*
        First tap = preview.
        Second tap on the same tear = enter.
      */
      selectedMobileNode = tapped;
      
      /*
        Play immediately inside the real touch gesture.
        This is important for iPadOS Safari.
      */
      if (typeof playSwoosh === 'function') {
        playSwoosh();
      }
      
      /*
        Prevent updateHoverDOM() from playing the same sound
        again on the next animation frame.
      */
      previousHoveredTitle = tapped.title;
      
      return false;
      };

      p.mouseClicked = function (event) {
      const target = event && event.target;

      if (
        target &&
        target.closest &&
        target.closest('a, .sidebar, button, input, textarea, select')
      ) {
        return true;
      }

      /*
        Mobile Safari/Chrome may create a synthetic mouse click after touch.
        Ignore it, so one tap never previews AND enters at the same time.
      */
        
      if (
        isMobileMode() ||
        Date.now() - lastTouchAt < 650
      ) {
        return false;
      }

      const clicked = nodeAt(p.mouseX, p.mouseY);

      if (clicked && clicked.link) {
        window.location.href = clicked.link;
      }

      return false;
    };

    p.windowResized = function () {
      p.resizeCanvas(window.innerWidth, window.innerHeight);

      if (!isMobileMode()) {
        selectedMobileNode = null;
      }

      positionCaption();
    };

    window.addEventListener('resize', positionCaption);
    window.addEventListener('load', positionCaption);
  });
})();
