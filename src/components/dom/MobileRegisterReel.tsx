import { useEffect, useRef } from 'react';
import type { SyncEventId } from '../../competition-hub/components/EventCardsGrid';

export interface MobileReelEvent {
  id: SyncEventId;
  title: string;
  desc: string;
  bgStops: [string, string, string];
  accentBright: string;
  accentMid: string;
  borderColor: string;
  glowColor: string;
  btnHoverStops: [string, string];
  btnHoverText: string;
}

export const MOBILE_REEL_EVENTS: MobileReelEvent[] = [
  {
    id: 'graphic-design',
    title: 'GRAPHIC DESIGN',
    desc: 'Turn Imagination into Visual Masterpieces That Speak Beyond Words.',
    bgStops: ['#3c1708', '#8b2e07', '#d14809'],
    accentBright: '#ff6214',
    accentMid: '#a63708',
    borderColor: 'rgba(255, 118, 48, 0.78)',
    glowColor: 'rgba(255, 105, 30, 0.85)',
    btnHoverStops: ['#ff7a33', '#e04806'],
    btnHoverText: '#000000',
  },
  {
    id: 'logo-design',
    title: 'LOGO DESIGN',
    desc: 'Create Iconic Identities That Leave a Lasting Impression.',
    bgStops: ['#1b174a', '#342eb8', '#5048f5'],
    accentBright: '#675eff',
    accentMid: '#3831c7',
    borderColor: 'rgba(114, 106, 255, 0.78)',
    glowColor: 'rgba(115, 108, 255, 0.85)',
    btnHoverStops: ['#4b43e8', '#2b24a8'],
    btnHoverText: '#ffffff',
  },
  {
    id: 'video-editing',
    title: 'VIDEO EDITING',
    desc: 'The Timeline Is Set. Let Your Motion Magic Come Alive.',
    bgStops: ['#2d124a', '#631db5', '#8e2de2'],
    accentBright: '#a63dff',
    accentMid: '#691ec2',
    borderColor: 'rgba(178, 92, 255, 0.78)',
    glowColor: 'rgba(178, 82, 255, 0.85)',
    btnHoverStops: ['#7e24cf', '#4d1287'],
    btnHoverText: '#ffffff',
  },
  {
    id: 'game-design',
    title: 'GAME DESIGN',
    desc: 'Build Game Worlds. Battle Legendary Bosses. Rewrite Reality.',
    bgStops: ['#092638', '#095b8a', '#0988cc'],
    accentBright: '#10a5f5',
    accentMid: '#08679c',
    borderColor: 'rgba(34, 178, 255, 0.78)',
    glowColor: 'rgba(36, 182, 255, 0.85)',
    btnHoverStops: ['#38baff', '#0884c7'],
    btnHoverText: '#000000',
  },
  {
    id: 'aspect',
    title: 'ASPECT',
    desc: 'Enter the Gaming Arena. Lock In. Take Down Valorant.',
    bgStops: ['#423319', '#8a5e14', '#c9830c'],
    accentBright: '#f09e0e',
    accentMid: '#966511',
    borderColor: 'rgba(242, 185, 65, 0.82)',
    glowColor: 'rgba(250, 188, 36, 0.85)',
    btnHoverStops: ['#fae03c', '#eab915'],
    btnHoverText: '#000000',
  },
  {
    id: 'odyssey',
    title: 'ODYSSEY',
    desc: 'Test Your ICT Intelligence. Outsmart Rivals. Conquer the Unknown.',
    bgStops: ['#0a2e16', '#0f6e2d', '#139e3f'],
    accentBright: '#19c951',
    accentMid: '#107d33',
    borderColor: 'rgba(45, 214, 98, 0.78)',
    glowColor: 'rgba(42, 224, 99, 0.85)',
    btnHoverStops: ['#36e36d', '#129c3e'],
    btnHoverText: '#000000',
  },
  {
    id: 'web-design',
    title: 'WEB DESIGN',
    desc: 'Transform Lines of Code into Extraordinary Digital Experiences.',
    bgStops: ['#0e1c47', '#173ca8', '#2258f2'],
    accentBright: '#336eff',
    accentMid: '#1943bd',
    borderColor: 'rgba(74, 128, 255, 0.78)',
    glowColor: 'rgba(72, 127, 255, 0.85)',
    btnHoverStops: ['#2b60e6', '#143699'],
    btnHoverText: '#ffffff',
  },
  {
    id: 'algorithm',
    title: 'ALGORITHM',
    desc: 'Decode the Logic. Outsmart the System. Conquer Every Challenge.',
    bgStops: ['#082b33', '#096a7d', '#0aa2bf'],
    accentBright: '#0dc7eb',
    accentMid: '#097a91',
    borderColor: 'rgba(34, 211, 242, 0.78)',
    glowColor: 'rgba(38, 218, 250, 0.85)',
    btnHoverStops: ['#33e0ff', '#099eb8'],
    btnHoverText: '#000000',
  },
  {
    id: 'iot-innovation',
    title: 'IOT INNOVATION',
    desc: 'Connect Your Ideas. Engineer Intelligent Solutions. Shape Tomorrow’s World.',
    bgStops: ['#082e29', '#0a6e61', '#0da38f'],
    accentBright: '#12c9b1',
    accentMid: '#0a7d6e',
    borderColor: 'rgba(36, 217, 193, 0.78)',
    glowColor: 'rgba(40, 224, 200, 0.85)',
    btnHoverStops: ['#36e8d0', '#0ca18d'],
    btnHoverText: '#000000',
  },
];

interface MobileRegisterReelProps {
  paused?: boolean;
  onSelectCompetition: (id: SyncEventId) => void;
}

interface RenderedCardHitbox {
  index: number;
  cardRect: { x: number; y: number; w: number; h: number };
  btnRect: { x: number; y: number; w: number; h: number };
}

interface RippleWave {
  cardIndex: number;
  x: number;
  y: number;
  progress: number;
}

export function MobileRegisterReel({ paused = false, onSelectCompetition }: MobileRegisterReelProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onSelectRef = useRef(onSelectCompetition);
  onSelectRef.current = onSelectCompetition;

  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const totalCards = MOBILE_REEL_EVENTS.length;
    let width = 412;
    let height = 732;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let autoClock = 0;
    let scrollPos = 0;
    let velocity = 0;
    let isDragging = false;
    let dragMoved = false;
    let lastPointerX = 0;
    let lastMoveTime = 0;
    let lastFrameTime = performance.now();
    let pointerX = -999;
    let pointerY = -999;
    let manualOverride = false;
    let userPauseTimer: number | null = null;

    let renderedCards: RenderedCardHitbox[] = [];
    let hoveredBtnIndex = -1;
    let pressedBtnIndex = -1;
    const ripples: RippleWave[] = [];

    const resizeCanvas = () => {
      const rect = viewport.getBoundingClientRect();
      width = rect.width || 412;
      height = rect.height || 732;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getBaseCardDimensions = () => {
      const baseW = Math.min(width * 0.62, height * 0.44);
      const baseH = baseW * (4 / 3);
      return { baseW, baseH };
    };

    const getCardSpacingX = () => {
      const { baseW } = getBaseCardDimensions();
      return baseW * 1.06;
    };

    const resumeAutoScroll = () => {
      if (userPauseTimer !== null) window.clearTimeout(userPauseTimer);
      userPauseTimer = window.setTimeout(() => {
        const nearestIdx = Math.round(scrollPos);
        scrollPos = nearestIdx;
        autoClock = nearestIdx;
        velocity = 0;
        manualOverride = false;
      }, 1100);
    };

    const getLocalCoords = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const touch = 'touches' in e && e.touches.length ? e.touches[0] : null;
      const clientX = touch ? touch.clientX : (e as MouseEvent).clientX;
      const clientY = touch ? touch.clientY : (e as MouseEvent).clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const updateHoverState = (x: number, y: number) => {
      hoveredBtnIndex = -1;
      for (let i = renderedCards.length - 1; i >= 0; i--) {
        const item = renderedCards[i];
        if (
          x >= item.btnRect.x &&
          x <= item.btnRect.x + item.btnRect.w &&
          y >= item.btnRect.y &&
          y <= item.btnRect.y + item.btnRect.h
        ) {
          hoveredBtnIndex = item.index;
          break;
        }
      }
      canvas.style.cursor = hoveredBtnIndex !== -1 ? 'pointer' : isDragging ? 'grabbing' : 'grab';
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const pos = getLocalCoords(e);
      pointerX = pos.x;
      pointerY = pos.y;
      updateHoverState(pos.x, pos.y);

      if (hoveredBtnIndex !== -1) {
        pressedBtnIndex = hoveredBtnIndex;
        return;
      }

      isDragging = true;
      manualOverride = true;
      dragMoved = false;
      lastPointerX = pos.x;
      lastMoveTime = performance.now();
      velocity = 0;
      if (userPauseTimer !== null) window.clearTimeout(userPauseTimer);
    };

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      const pos = getLocalCoords(e);
      pointerX = pos.x;
      pointerY = pos.y;
      updateHoverState(pos.x, pos.y);

      if (!isDragging) return;

      const now = performance.now();
      const deltaX = pos.x - lastPointerX;
      const dt = Math.max(now - lastMoveTime, 1);

      if (Math.abs(deltaX) > 3) dragMoved = true;

      const spacingX = getCardSpacingX();
      const step = -deltaX / spacingX;
      scrollPos += step;
      velocity = (step / dt) * 16.6;

      lastPointerX = pos.x;
      lastMoveTime = now;
    };

    const handlePointerUp = (e: MouseEvent | TouchEvent) => {
      if (pressedBtnIndex !== -1) {
        const clickedIndex = pressedBtnIndex;
        pressedBtnIndex = -1;
        ripples.push({ cardIndex: clickedIndex, x: pointerX, y: pointerY, progress: 0 });
        const ev = MOBILE_REEL_EVENTS[clickedIndex];
        if (ev) onSelectRef.current(ev.id);
        return;
      }

      if (!isDragging) return;
      isDragging = false;
      resumeAutoScroll();

      if (!dragMoved && e.type !== 'mouseleave') {
        for (let i = renderedCards.length - 1; i >= 0; i--) {
          const item = renderedCards[i];
          if (
            pointerX >= item.cardRect.x &&
            pointerX <= item.cardRect.x + item.cardRect.w &&
            pointerY >= item.cardRect.y &&
            pointerY <= item.cardRect.y + item.cardRect.h
          ) {
            let diff = (item.index - scrollPos) % totalCards;
            if (diff > totalCards / 2) diff -= totalCards;
            if (diff < -totalCards / 2) diff += totalCards;

            if (Math.abs(diff) > 0.15) {
              manualOverride = true;
              velocity = diff * 0.095;
              resumeAutoScroll();
            } else {
              const ev = MOBILE_REEL_EVENTS[item.index];
              if (ev) onSelectRef.current(ev.id);
            }
            return;
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      manualOverride = true;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      velocity = delta * 0.00045;
      scrollPos += delta * 0.0018;
      resumeAutoScroll();
    };

    const handleMouseLeave = () => {
      pointerX = -999;
      pointerY = -999;
      hoveredBtnIndex = -1;
      pressedBtnIndex = -1;
      if (isDragging) {
        isDragging = false;
        resumeAutoScroll();
      }
    };

    canvas.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    canvas.addEventListener('touchstart', handlePointerDown, { passive: true });
    canvas.addEventListener('touchmove', handlePointerMove, { passive: true });
    canvas.addEventListener('touchend', handlePointerUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('resize', resizeCanvas);

    resizeCanvas();

    const drawRoundedRectPath = (x: number, y: number, w: number, h: number, r: number) => {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    };

    const getWrappedLines = (text: string, maxWidth: number) => {
      const words = text.split(' ');
      const lines: string[] = [];
      let line = '';
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        if (ctx.measureText(testLine).width > maxWidth && n > 0) {
          lines.push(line.trim());
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      if (line.trim()) lines.push(line.trim());
      return lines;
    };

    const drawCard = (event: MobileReelEvent, index: number, offset: number, timeSec: number) => {
      const absOffset = Math.abs(offset);
      const spacingX = getCardSpacingX();
      const { baseW, baseH } = getBaseCardDimensions();

      const centerX = width / 2 + offset * spacingX;
      const centerY = height / 2;
      const scale = Math.max(0.82, 1 - absOffset * 0.11);

      const cardW = baseW * scale;
      const cardH = baseH * scale;
      const x = centerX - cardW / 2;
      const y = centerY - cardH / 2;
      const radius = 18 * scale;

      const isCentered = absOffset < 0.28;
      const isBtnHovered = hoveredBtnIndex === index;
      const isBtnPressed = pressedBtnIndex === index;

      const deadzone = 0.14;
      const blurPx =
        absOffset <= deadzone ? 0 : Math.min(10, Math.pow(absOffset - deadzone, 1.32) * 6.0);
      const opacity = Math.max(0.45, 1 - absOffset * 0.26);

      ctx.save();
      ctx.globalAlpha = opacity;
      if (blurPx > 0.05 && 'filter' in ctx) {
        ctx.filter = `blur(${blurPx.toFixed(2)}px)`;
      }

      ctx.save();
      ctx.shadowColor = isCentered ? event.glowColor : 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = isCentered ? 34 * scale : 20 * scale;
      ctx.shadowOffsetY = 12 * scale;
      drawRoundedRectPath(x, y, cardW, cardH, radius);
      ctx.fillStyle = event.bgStops[0];
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(x, y, cardW, cardH, radius);
      ctx.clip();

      const baseGrad = ctx.createLinearGradient(x, y, x + cardW * 0.85, y + cardH);
      baseGrad.addColorStop(0, event.bgStops[0]);
      baseGrad.addColorStop(0.52, event.bgStops[1]);
      baseGrad.addColorStop(1, event.bgStops[2]);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(x, y, cardW, cardH);

      const driftX = x + cardW * (0.68 + Math.sin(timeSec * 0.85 + index * 1.4) * 0.18);
      const driftY = y + cardH * (0.65 + Math.cos(timeSec * 0.7 + index * 1.1) * 0.16);
      const meshGrad = ctx.createRadialGradient(driftX, driftY, 0, driftX, driftY, cardH * 0.72);
      meshGrad.addColorStop(0, event.accentBright);
      meshGrad.addColorStop(0.45, event.accentMid);
      meshGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = opacity * 0.82;
      ctx.fillStyle = meshGrad;
      ctx.fillRect(x, y, cardW, cardH);
      ctx.globalAlpha = opacity;

      const topSheen = ctx.createLinearGradient(x, y, x, y + cardH * 0.45);
      topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
      topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = topSheen;
      ctx.fillRect(x, y, cardW, cardH * 0.45);

      if (isCentered && pointerX > 0 && pointerY > 0) {
        const spotGrad = ctx.createRadialGradient(
          pointerX,
          pointerY,
          0,
          pointerX,
          pointerY,
          cardH * 0.55
        );
        spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        spotGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = spotGrad;
        ctx.fillRect(x, y, cardW, cardH);
      }

      const padX = 20 * scale;
      const padTop = 22 * scale;
      const padBottom = 20 * scale;
      const contentW = cardW - padX * 2;
      const btnW = contentW;
      const btnH = 40 * scale;
      const btnX = x + padX;
      const btnY = y + cardH - padBottom - btnH;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.font = `700 ${Math.max(8, 10 * scale)}px "Orbitron", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText('SYNC’26', x + padX, y + padTop);

      const titleFontSize = Math.max(12, 17 * scale);
      const descFontSize = Math.max(10, 12.6 * scale);
      const descLineH = 18.5 * scale;

      ctx.font = `500 ${descFontSize}px "Montserrat", sans-serif`;
      const descLines = getWrappedLines(event.desc, contentW);

      const titleGap = 11 * scale;
      const textBlockHeight = titleFontSize + titleGap + descLines.length * descLineH;
      const middleZoneTop = y + padTop + 20 * scale;
      const middleZoneBottom = btnY - 14 * scale;
      const blockStartY =
        middleZoneTop +
        Math.max(6 * scale, (middleZoneBottom - middleZoneTop - textBlockHeight) * 0.44);

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${titleFontSize}px "Orbitron", sans-serif`;
      ctx.fillText(event.title, x + padX, blockStartY, contentW);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = `500 ${descFontSize}px "Montserrat", sans-serif`;
      const descStartY = blockStartY + titleFontSize + titleGap;
      for (let l = 0; l < descLines.length; l++) {
        ctx.fillText(descLines[l], x + padX, descStartY + l * descLineH);
      }

      const btnRadius = 9 * scale;
      const btnScale = isBtnPressed ? 0.96 : 1;
      const bDrawW = btnW * btnScale;
      const bDrawH = btnH * btnScale;
      const bDrawX = btnX + (btnW - bDrawW) / 2;
      const bDrawY = btnY + (btnH - bDrawH) / 2;

      drawRoundedRectPath(bDrawX, bDrawY, bDrawW, bDrawH, btnRadius);
      if (isBtnHovered || isBtnPressed) {
        const btnGrad = ctx.createLinearGradient(bDrawX, bDrawY, bDrawX, bDrawY + bDrawH);
        btnGrad.addColorStop(0, event.btnHoverStops[0]);
        btnGrad.addColorStop(1, event.btnHoverStops[1]);
        ctx.fillStyle = btnGrad;
      } else {
        ctx.fillStyle = '#131115';
      }
      ctx.fill();

      ctx.lineWidth = 1.4 * scale;
      ctx.strokeStyle =
        isBtnHovered || isBtnPressed ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.14)';
      ctx.stroke();

      for (let r = ripples.length - 1; r >= 0; r--) {
        const rip = ripples[r];
        if (rip.cardIndex === index) {
          ctx.save();
          drawRoundedRectPath(bDrawX, bDrawY, bDrawW, bDrawH, btnRadius);
          ctx.clip();
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rip.progress * bDrawW * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${(1 - rip.progress) * 0.55})`;
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.fillStyle = isBtnHovered || isBtnPressed ? event.btnHoverText : '#ffffff';
      ctx.font = `700 ${Math.max(9, 11.5 * scale)}px "Orbitron", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('REGISTER', bDrawX + bDrawW / 2, bDrawY + bDrawH / 2 + 0.5 * scale);
      ctx.textAlign = 'left';

      ctx.restore();

      drawRoundedRectPath(x, y, cardW, cardH, radius);
      ctx.lineWidth = isCentered ? 2 * scale : 1.3 * scale;
      ctx.strokeStyle = isCentered ? 'rgba(255, 255, 255, 0.78)' : event.borderColor;
      ctx.stroke();

      ctx.restore();

      renderedCards.push({
        index,
        cardRect: { x, y, w: cardW, h: cardH },
        btnRect: { x: btnX, y: btnY, w: btnW, h: btnH },
      });
    };

    let rafId = 0;
    const renderLoop = (nowMs: number) => {
      rafId = requestAnimationFrame(renderLoop);
      if (document.hidden || pausedRef.current) {
        lastFrameTime = nowMs;
        return;
      }

      const dtSec = Math.min((nowMs - lastFrameTime) / 1000, 0.05);
      lastFrameTime = nowMs;
      const timeSec = nowMs * 0.001;

      if (!isDragging) {
        if (manualOverride) {
          scrollPos += velocity;
          velocity *= 0.9;
        } else {
          const cycleRate = 0.44;
          autoClock += dtSec * cycleRate;

          const baseIndex = Math.floor(autoClock);
          const phase = autoClock - baseIndex;
          const holdRatio = 0.42;

          let easedPhase = 0;
          if (phase > holdRatio) {
            const t = (phase - holdRatio) / (1 - holdRatio);
            easedPhase = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          }
          scrollPos = baseIndex + easedPhase;
        }
      }
      scrollPos = ((scrollPos % totalCards) + totalCards) % totalCards;

      // Clear with transparent background so the blurred 3D crystal behind remains visible
      ctx.clearRect(0, 0, width, height);

      for (let r = ripples.length - 1; r >= 0; r--) {
        ripples[r].progress += 0.045;
        if (ripples[r].progress >= 1) ripples.splice(r, 1);
      }

      const visibleItems: Array<{ index: number; offset: number; absOffset: number }> = [];
      for (let i = 0; i < totalCards; i++) {
        let offset = (i - scrollPos) % totalCards;
        if (offset > totalCards / 2) offset -= totalCards;
        if (offset < -totalCards / 2) offset += totalCards;
        if (Math.abs(offset) <= 2.1) {
          visibleItems.push({ index: i, offset, absOffset: Math.abs(offset) });
        }
      }
      visibleItems.sort((a, b) => b.absOffset - a.absOffset);

      renderedCards = [];
      for (const v of visibleItems) {
        drawCard(MOBILE_REEL_EVENTS[v.index], v.index, v.offset, timeSec);
      }
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      if (userPauseTimer !== null) window.clearTimeout(userPauseTimer);
      canvas.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
      canvas.removeEventListener('touchstart', handlePointerDown);
      canvas.removeEventListener('touchmove', handlePointerMove);
      canvas.removeEventListener('touchend', handlePointerUp);
      canvas.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full flex items-center justify-center pointer-events-auto overflow-hidden"
    >
      <canvas ref={canvasRef} className="block w-full h-full touch-none cursor-grab active:cursor-grabbing" />
    </div>
  );
}
