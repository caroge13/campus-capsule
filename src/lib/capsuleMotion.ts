// M6.1.9 — one illustrated body, physically exposed mouth, and shared DOM scroll-to-sheet edge.
// @ts-nocheck
// This file deliberately keeps the prototype's frame-for-frame geometry in one renderer.
// It uses one requestAnimationFrame playhead, no external/CDN runtime dependency.
export type CapsuleMotionController = {
  play: (onComplete: () => void) => void;
  reset: () => void;
  seek: (progress: number) => void;
  destroy: () => void;
};

export function createCapsuleMotion(
  canvas: HTMLCanvasElement,
  viewport: HTMLElement,
  _previewMemoryCount: number,
  options?: { boardElement?: HTMLElement | null; onFrame?: (progress: number, visiblePixels: number, edgeHeight: number, edgeOpacity: number) => void },
): CapsuleMotionController {
  const ctx = canvas.getContext('2d', { alpha:true });
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  const duration = 4.15;
  // Only animation sprites are painted. Real magnets, photos and notes stay in
  // the mounted React journal and are revealed as the sheet unfurls.
  const imageFiles = {
    bodySprite: '/art/m617/body-continuous.png',
    lidSprite: '/art/m617/lid-detachable.png',
    rollSprite: '/art/m616/graphite-roll.png',
  };
  const images = {};
  let state = { p: 0 };
  let raf = null, running = false;
  let size = { width: 1100, height: 740, pixelScale: 1, offsetX: 0, offsetY: 0, mobile: false };

  let disposed = false;
  for (const [key, url] of Object.entries(imageFiles)) {
    const img = new Image();
    img.onload = () => { if (!disposed) draw(); };
    img.src = url;
    images[key] = img;
  }
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a,b,t) => a + (b-a)*t;
  function curve(p, start, end) {
    const t=clamp((p-start)/(end-start));
    return t*t*(3-2*t);
  }
  function rr(x,y,w,h,r) { ctx.beginPath();ctx.roundRect(x,y,w,h,r); }
  function softShadow(x,y,rx,ry,alpha=.22) {
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,.05,0,0,1);
    g.addColorStop(0,`rgba(69,48,38,${alpha})`);g.addColorStop(.50,`rgba(76,56,42,${alpha*.42})`);g.addColorStop(1,'rgba(76,56,42,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function gradient(x0,y0,x1,y1,colors) {
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    colors.forEach(([s,c])=>g.addColorStop(s,c));return g;
  }
  function getLayout() {
    const mobile=viewport.clientWidth<650;
    const W=mobile?740:1100, H=mobile?920:740;
    const rect=viewport.getBoundingClientRect();
    const scl=Math.min(rect.width/W,rect.height/H);
    return {width:W,height:H,pixelScale:scl,offsetX:(rect.width-W*scl)/2,offsetY:(rect.height-H*scl)/2,mobile};
  }
  function resize() {
    const rect=viewport.getBoundingClientRect();
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));
    canvas.height=Math.max(1,Math.round(rect.height*dpr));
    size=getLayout(); draw();
  }

  // A SINGLE body sprite is rendered for every frame: upright, tipped,
  // unlocked, and open. The lid is always a separate sprite over the very
  // same dark cavity, even at rest. No halfway crossfade between different
  // canister photographs (the source of the old stop-motion "slide" jump).
  function drawCapLocal(cap, cameraRecede = 0) {
    const lid=images.lidSprite;
    if(lid?.complete && lid.naturalWidth){
      ctx.save();
      const anchorX=156;
      ctx.translate(anchorX,0);
      ctx.translate(-23+cap*97-cameraRecede*130,-cap*66-cameraRecede*60);
      ctx.rotate(-cap*.34);
      ctx.translate(-anchorX,0);
      ctx.drawImage(lid,-206,-88,412,176);
      ctx.restore();
    }
  }

  function drawCanister(t, alpha) {
    const {x,y,a,scale} = t;
    if(alpha<=.004)return;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.translate(x,y);ctx.rotate(a);ctx.scale(scale,scale);
    const body=images.bodySprite;
    if(body?.complete && body.naturalWidth){
      // The illustrated body never switches. When the lid is seated, its
      // opaque brass disk conceals the mouth/rim, not the other way around.
      // Reveal that SAME body mouth progressively as the lid actually travels.
      ctx.save();
      const mouthExpose = curve(t.cap, 0, .55);
      const clipRight = lerp(131, 210, mouthExpose);
      ctx.beginPath();ctx.rect(-211,-94,clipRight+211,188);ctx.clip();
      ctx.drawImage(body,-206,-88,412,176);
      ctx.restore();
      drawCapLocal(t.cap,t.recede||0);
    } else {
      // Last-resort placeholder. A missing asset never blocks saved memories.
      ctx.fillStyle='#bb685e';rr(-175,-75,350,150,28);ctx.fill();
      ctx.fillStyle='#d4aa71';rr(-190,-77,25,154,9);ctx.fill();
    }
    ctx.restore();
  }
  // The rear brass rim belongs BEHIND the graphite scroll, not painted on top
  // of it. Only tiny visible upper/lower arcs of the *near* lip may overlay it.
  // The middle of the near rim stays cut away for the passing graphite coil.
  function drawApertureForeground(t, alpha) {
    if(alpha<=.004)return;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(t.x,t.y);ctx.rotate(t.a);ctx.scale(t.scale,t.scale);

    // The visible coil is 54px high in canister-local coordinates (r=27).
    // Leave a small tolerance so antialiased gold pixels never cross its body.
    const clearAngle=Math.asin(35/71);
    for(const [a,b] of [[-Math.PI/2,-clearAngle],[clearAngle,Math.PI/2]]) {
      ctx.strokeStyle='#a97b4d';
      ctx.lineWidth=4.5;
      ctx.beginPath();ctx.ellipse(181,0,15,71,0,a,b);ctx.stroke();
      ctx.strokeStyle='rgba(255,233,184,.55)';
      ctx.lineWidth=1.1;
      ctx.beginPath();ctx.ellipse(183,0,14,71,0,a,b);ctx.stroke();
    }
    ctx.restore();
  }

  function drawScroll(cx,cy,angle,scale,radius,alpha) {
    if(alpha<=.004)return;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.translate(cx,cy);ctx.rotate(angle);ctx.scale(scale,scale);
    const width=256, r=radius;
    // Identical PNG, width, and thickness to the DOM's final rolled edge.
    // No separate illustrated scrapbook or alpha fade into a different sheet.
    const sprite=images.rollSprite;
    if(sprite?.complete && sprite.naturalWidth) {
      ctx.drawImage(sprite,-width/2,-r,width,r*2);
    } else {
      ctx.fillStyle=gradient(0,-r,0,r,[[0,'#77756d'],[.5,'#50504b'],[1,'#282927']]);
      rr(-width/2,-r,width,r*2,Math.min(19,r));ctx.fill();
    }
    ctx.restore();
  }
  function drawBackdrop(W,H, p) {
    // Background is painted across the entire physical canvas in draw().
    // Painting only this logical, letterboxed area created a visible
    // rectangular band on mobile around the capsule artwork.
    // Shadow remains anchored to the *same* scroll while the camera tracks it.
    const settle=curve(p,.5,.83);
    softShadow(lerp(W*.51,W*.5,settle),lerp(H*.73,H*.91,settle),lerp(210,350,settle),lerp(30,52,settle),lerp(.19,.13,settle));
  }
  function draw() {
    if(!ctx)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    ctx.setTransform(1,0,0,1,0,0);
    // Transparent overlay: the real DOM scrapbook must be visible THROUGH it.
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(dpr*size.pixelScale,0,0,dpr*size.pixelScale,dpr*size.offsetX,dpr*size.offsetY);
    const p=clamp(state.p);
    const {width:W,height:H,mobile}=size;
    drawBackdrop(W,H,p);
    // The real DOM board *is* the unfolding sheet. Reveal it immediately
    // below the same graphite curl, not via an independent full-page fade.
    // Measure from the BOARD top, not the journal wrapper (which has padding).
    const reveal=curve(p,.814,.994);
    const boardBox=options?.boardElement?.getBoundingClientRect();
    const sceneBox=viewport.getBoundingClientRect();
    const visibleDistance=Math.max(0,sceneBox.bottom-(boardBox?.top ?? sceneBox.top))+180;
    const sheetHeight=boardBox?.height ?? visibleDistance;
    const visiblePixels=p>=.999 ? sheetHeight+24 : Math.min(sheetHeight+24,visibleDistance*reveal);

    // Motion stages overlap. Only ONE roll is ever rendered.
    const tip=curve(p,.015,.33);
    // The lid cannot start moving until the capsule has stopped tilting.
    const cap=curve(p,.335,.52);
    const extract=curve(p,.465,.66);
    const camera=curve(p,.60,.80);
    const tube={x:lerp(W*.5,mobile?228:399,tip),y:lerp(mobile?404:352,mobile?423:335,tip),a:lerp(-Math.PI/2,-.075,tip),scale:mobile?1.17:1.18,cap};
    // Coil is partly behind the mouth until extracted. Its exact *same*
    // world-space pose is interpolated into the final close-up, no replacement.
    const localX=36+286*extract;
    const extractedX=tube.x+Math.cos(tube.a)*localX*tube.scale;
    const extractedY=tube.y+Math.sin(tube.a)*localX*tube.scale;
    // Camera comes to rest on the actual journal's visible top edge, not an
    // unrelated prototype layout. This keeps the scroll width and location
    // identical before and after its canvas overlay disappears.
    const targetX=boardBox ? (boardBox.left+boardBox.width/2-sceneBox.left-size.offsetX)/size.pixelScale : W*.5;
    const targetY=boardBox ? (boardBox.top-sceneBox.top-size.offsetY)/size.pixelScale : (mobile?118:90);
    const targetScale=boardBox ? boardBox.width/(256*size.pixelScale) : (mobile?2.24:3.15);
    const roll={
      x:lerp(extractedX,targetX,camera),
      y:lerp(extractedY,targetY,camera),
      angle:lerp(tube.a,0,camera),
      scale:lerp(tube.scale,targetScale,camera)
    };
    // The camera hands the rolled edge to the DOM only when they are aligned.
    // For ~175ms both layers paint the exact same illustrated PNG at the same
    // dimensions, so the sheet and its physical curl remain one object.
    const handoff=curve(p,.796,.84);
    const rollAlpha=curve(p,.455,.495) * (1-handoff);
    const cameraFlatten=curve(p,.67,.805);
    const sheetFlatten=curve(p,.814,.996);
    const radius=lerp(lerp(27,7,cameraFlatten),1.9,sheetFlatten);
    const edgeHeight=boardBox ? 2*radius*boardBox.width/256 : 2*radius*roll.scale*size.pixelScale;
    options?.onFrame?.(p,visiblePixels,edgeHeight,handoff);
    // The CAMERA tracks the coil. Keep the container in the same scene,
    // moving it out of frame AND fading gently. Neither is swapped out.
    const cameraZoom=roll.scale/tube.scale;
    const transformedTube={
      ...tube,
      x:roll.x+(tube.x-extractedX)*cameraZoom,
      y:roll.y+(tube.y-extractedY)*cameraZoom,
      scale:tube.scale*cameraZoom,
      recede:camera
    };
    // The scroll is initially INSIDE the opaque enamel body, with only the
    // material that has emerged past the brass mouth visible. As the camera
    // follows the extracted scroll, the aperture and body physically recede.
    // It is crucial to paint the body FIRST: previously it was drawn over the
    // entire scroll, making the roll look attached *behind* the capsule.
    const tubeAlpha=1-curve(p,.65,.81);
    if(tubeAlpha>.004)drawCanister(transformedTube,tubeAlpha);

    if(rollAlpha>.004) {
      ctx.save();
      // The scroll is visible both THROUGH the elliptical mouth and outside
      // the case. This two-part aperture mask replaces the straight vertical
      // clipping line, which had left an artificial dark gap and a rear brass
      // outline seemingly sitting in front of the emerging scroll.
      // This clip moves with the canister as the camera follows the scroll.
      ctx.translate(transformedTube.x,transformedTube.y);
      ctx.rotate(transformedTube.a);
      ctx.scale(transformedTube.scale,transformedTube.scale);
      ctx.beginPath();
      ctx.ellipse(181,0,15,69,0,0,Math.PI*2);
      ctx.rect(181,-1800,5000,3600);
      ctx.clip();
      ctx.setTransform(dpr*size.pixelScale,0,0,dpr*size.pixelScale,dpr*size.offsetX,dpr*size.offsetY);
      drawScroll(roll.x,roll.y,roll.angle,roll.scale,radius,rollAlpha);
      ctx.restore();
      // Only top and bottom portions of the forward rim are visible above
      // the coil; no gold vertical line is allowed to bisect the graphite.
      // The illustrated body already includes the near brass lip and the dark
      // cavity; adding the prototype arc would float outside the real rim.
      if(tubeAlpha>.004 && !(images.bodySprite?.complete && images.bodySprite.naturalWidth))
        drawApertureForeground(transformedTube,tubeAlpha);
    }


  }
  function stop() {
    if(raf) {cancelAnimationFrame(raf); raf=null;}
    running=false;
  }
  function seek(p) { stop();state.p=clamp(p);draw(); }
  function reset() {seek(0);}
  function play(onComplete) {
    stop();
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) {seek(1);onComplete();return;}
    state.p=0;running=true;draw();
    const begin=performance.now();
    const tick=(now)=>{
      if(disposed)return;
      state.p=clamp((now-begin)/(duration*1000));draw();
      if(state.p<1) raf=requestAnimationFrame(tick);
      else {raf=null;running=false;onComplete();}
    };
    raf=requestAnimationFrame(tick);
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(viewport);
  window.addEventListener('resize',resize);
  function destroy(){ disposed=true;stop();observer?.disconnect();window.removeEventListener('resize',resize); }
  resize();
  return {play,reset,seek,destroy};
}
