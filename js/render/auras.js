import * as T from '../../vendor/three/three.module.min.js';
import { MONSTERS } from '../data/monsters.js';
import { totalLevel, casterLevels } from '../rpg/character.js';
import { levelOf } from '../rpg/threat.js';
import { visibleLevel } from '../rpg/presence.js';

export const auraOptions = [
  ['auraQuality', 'Quality', ['Off','Minimal','Standard','High'], 'Minimal'],
  ['auraMotion', 'Animation', ['Still','Flowing'], 'Still'],
  ['auraDensity', 'Particle density', ['Sparse','Normal','Dense'], 'Normal'],
  ['auraRange', 'Distance (blocks)', [8,16,24,40], 16],
  ['auraLimit', 'Maximum visible', [1,2,4,6,8,12], 4],
  ['auraFilter', 'Show on', ['Everyone','Enemies','Target'], 'Everyone'],
  ['auraBattle', 'Battle effects', ['Off','On'], 'On'],
];
function color(c, m) {
  const cast = c?.classes && casterLevels(c);
  if (cast?.divine) return 0xffda68;
  if (cast?.nature) return 0x70ffac;
  if (c?.classes?.necromancer || m?.tags?.includes('undead')) return 0xc597ff;
  if (m?.tags?.includes('demon')) return 0xff5940;
  if (cast?.arcane || c?.role==='mage' || m?.mp > 0) return 0x79ceff;
  if (c?.classes?.monk) return 0xffffff;
  if (c?.classes?.assassin) return 0xa6b4c4;
  return 0xffaa54;
}

// A single depth-tested particle batch. Only rebuild the shortlist five times a second.
export class Auras {
  init(scene) {
    const geo = new T.BufferGeometry();
    for (const k of ['position','color']) geo.setAttribute(k,new T.BufferAttribute(new Float32Array(12*96*3),3).setUsage(T.DynamicDrawUsage));
    const mat = new T.PointsMaterial({ vertexColors:true, transparent:true, depthWrite:false, size:0.065, opacity:0.8, blending:T.AdditiveBlending });
    this.points = new T.Points(geo,mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  select(g, s, battle) {
    const rows = [], S = g.S, eye = g.r.camera.position;
    const add = (model, c, mid, level, enemy, target, npc) => {
      if (!model?.visible || !model.parent || (s.auraFilter === 'Enemies' && !enemy) || (s.auraFilter === 'Target' && !target)) return;
      const d = model.position.distanceToSquared(eye);
      if (d > s.auraRange ** 2 || levelOf({mid,npcRec:npc}).hidden) return;
      const lvl = visibleLevel(level, c, S.player, S.t);
      if (!(lvl >= 30)) return;
      rows.push({ model, d, power:Math.min(1,(lvl-30)/70), tint:new T.Color(color(c,MONSTERS[mid])) });
    };
    if (battle) {
      for (const u of g.battle?.units || []) if (u.alive)
        add(g.battleView.models.get(u.uid),u.ref || u.npcRec || u,u.mid,u.lvl,u.side==='enemy',g.battleView.inspect===u,u.npcRec);
    } else {
      add(g.player.model,S.player,null,totalLevel(S.player),false,false);
      for (const e of g.entities.list) {
        const n = S.npcs[e.npcId || e.compId], c = S.companions[e.compId || e.npcId] || n?.traveler || n;
        const pack = e.packId && g.entities.packs.find(p=>p.id===e.packId);
        const lvl = c?.classes ? totalLevel(c) : c?.lvl || pack?.members[e.idx]?.[1] || MONSTERS[e.mid]?.lvl;
        add(e.model,c,e.mid,lvl,pack ? pack.hostile !== false : !!n?.hostile,g.auraTarget===e,n);
      }
    }
    return rows.sort((a,b)=>a.d-b.d).slice(0,Math.min(12,s.auraLimit || 4));
  }
  update(g, dt) {
    const battle = g.mode === 'battle', s = g.settings;
    if (!g.S || !s.auraQuality || s.auraQuality === 'Off' || (battle ? s.auraBattle==='Off' : g.mode!=='explore')) {
      if (this.points) this.points.visible=false;
      this.rows=null;
      return;
    }
    this.delay = (this.delay || 0)-dt;
    if (!this.rows || this.delay<=0 || this.battle!==battle) {
      this.rows=this.select(g,s,battle);
      this.delay=.2;
      this.battle=battle;
    }
    if (!this.rows.length) { if(this.points) this.points.visible=false; return; }
    if (!this.points) this.init(g.r.scene);
    if (this.points.parent !== g.r.scene) g.r.scene.add(this.points);
    const geo=this.points.geometry, {position,color}=geo.attributes;
    const t=s.auraMotion==='Flowing' ? performance.now()/1800 : 0;
    const density=({Minimal:12,Standard:24,High:48}[s.auraQuality] || 12)*({Sparse:.5,Normal:1,Dense:2}[s.auraDensity] || 1);
    let count=0;
    for (const {model,power,tint} of this.rows) {
      if (!model.visible || !model.parent) continue;
      const p=model.position;
      for(let i=0;i<density*(.4+.6*power);i++) {
        const h=(i*.618+t)%1, a=i*2.4+t*2, r=(.43+.25*power)*(1-.3*h);
        const b=(.45+.55*power)*(1-h*h);
        position.setXYZ(count,p.x+r*Math.cos(a),p.y+.06+h*(1.7+power),p.z+r*Math.sin(a));
        color.setXYZ(count++,b*tint.r,b*tint.g,b*tint.b);
      }
    }
    geo.setDrawRange(0,count);
    position.needsUpdate=color.needsUpdate=true;
    this.points.visible=count>0;
  }
}
