// The outgoing field stays at native detail. Only the moving burn mask is sampled
// on a smaller grid, leaving the new world live through every opening.
const { sin, cos, abs, min, max, hypot, atan2, PI, floor } = Math;
const clamp = x => min(1, max(0, x));
function step(a, b, t) {
  const k = clamp((t-a)/(b-a));
  return k*k*(3-2*k);
}

// Each rupture starts before the previous one has entirely stopped.
export function reach(t) {
  return .19*step(0,.29,t) + .22*step(.23,.56,t) + .29*step(.48,.8,t) + .68*step(.69,1,t);
}

// Periodic turbulence so there is no seam where the polar angle wraps.
function turbulence() {
  const field = new Float32Array(512*256);
  let seed = 173;
  for (let size=8; size<=256; size*=2) {
    const grid = new Float32Array(size*size);
    for (let i=0;i<grid.length;i++) {
      seed = Math.imul(seed,1664525)+1013904223 | 0;
      grid[i] = seed/2147483648;
    }
    const gain = (8/size)**.73;
    for (let y=0;y<256;y++) {
      const v=y*size/256, j=floor(v), f=step(0,1,v-j), a=j*size, b=((j+1)%size)*size;
      for (let x=0;x<512;x++) {
        const u=x*size/512, i=floor(u), h=step(0,1,u-i), k=(i+1)%size;
        field[y*512+x] += gain*((1-f)*(grid[a+i]*(1-h)+grid[a+k]*h)+f*(grid[b+i]*(1-h)+grid[b+k]*h));
      }
    }
  }
  return field;
}
let noise;
function surface(w,h) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  return c.getContext('2d');
}
export function portal(source, fast=false) {
  const scale=min(1, (fast?960:1920)/max(source.width,source.height));
  const W=max(1,Math.round(source.width*scale)), H=max(1,Math.round(source.height*scale));
  const ctx=surface(W,H), still=surface(W,H);
  still.drawImage(source,0,0,W,H);
  ctx.drawImage(still.canvas,0,0);
  const small=min(1,(fast?352:640)/max(W,H));
  const w=max(1,Math.round(W*small)), h=max(1,Math.round(H*small));
  const mask=surface(w,h), fire=surface(w,h);
  const cut=mask.createImageData(w,h), glow=fire.createImageData(w,h);
  const radius=new Float32Array(w*h), angle=new Float32Array(w*h);
  const size=hypot(w,h)/2;
  noise ||= turbulence();
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
    const dx=x-w/2, dy=y-h/2;
    radius[i]=hypot(dx,dy)/size;
    angle[i]=atan2(dy,dx)*256/PI;
  }
  function paint(t) {
    const edge=reach(t), strength=step(0,.09,t)*(1-step(.89,1,t));
    const pixels=glow.data, alpha=cut.data;
    for(let i=0,j=0;i<radius.length;i++,j+=4) {
      const d=radius[i], gap=d-edge;
      if (abs(gap)>.32 || !strength) {
        alpha[j+3]=gap<0?255:0; pixels[j+3]=0; continue;
      }
      // Advect the flames outwards, with a shearing current around the rim.
      const u=angle[i]+gap*84-t*37, v=d*147-t*90;
      const a=noise[((v&255)<<9)+(u&511)];
      const b=noise[(((v*1.8-t*120)&255)<<9)+((u*4+18*a)&511)];
      const c=noise[(((v*4-t*200)&255)<<9)+((u*11+b*31)&511)];
      const ridge=abs(b+.24*c);
      // Angular fault lines open ahead of the main wave and join it.
      const crack=abs(noise[((d*75&255)<<9)+((angle[i]*2+5*b)&511)]);
      const split=step(.108,0,crack)*step(0,.05,gap);
      const dist=gap-strength*(.053*a+.017*b+.008*c+.16*split);
      const fissure=step(.16,0,ridge)*step(.15,0,dist)*step(.01,.05,dist);
      alpha[j+3]=255*step(.006,-.006,dist);
      const heat=abs(dist)/(.019+.028*abs(a)+.018*ridge);
      const hot=1/(1+heat*heat);
      const light=clamp((hot+.68*fissure)*(1+.38*c));
      pixels[j]=min(255,115+light*400);
      pixels[j+1]=215*light*light+32*light;
      pixels[j+2]=172*light*light*light*light+10;
      pixels[j+3]=255*strength*clamp(light*2.1+.28*step(.21,0,abs(dist)));
    }
    mask.putImageData(cut,0,0); fire.putImageData(glow,0,0);
    ctx.globalCompositeOperation='copy';
    ctx.drawImage(still.canvas,0,0);
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(mask.canvas,0,0,W,H);
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(fire.canvas,0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    const unit=hypot(W,H)/2;
    for(let i=0;i<(fast?160:450);i++){
      const age=(i*.618+t*(1.4+i%5*.2))%1;
      const turn=i*2.4+age*.33+t*.24, r=unit*(edge+age*(.1+.13*sin(i)));
      const x=W/2+r*cos(turn), y=H/2+r*sin(turn)-unit*.11*age*age;
      ctx.globalAlpha=strength*sin(PI*age);
      ctx.strokeStyle=i%3?'#ff6318':'#ffda74';
      ctx.lineWidth=max(1,unit*.0018);
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(x+unit*.008*cos(turn+1),y+unit*.008*(sin(turn+1)-age));ctx.stroke();
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  return {canvas:ctx.canvas,paint};
}
