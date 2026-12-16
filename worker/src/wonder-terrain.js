// A new island only. The original family roll has already happened. These
// coordinates are relative to the front of the temple, mirrored east/west.
const lands = {
  parthenon:  {terrain:'aegean',feature:'oliveCliffs',summit:5,season:'spring'},
  tutPyramid: {terrain:'desert',feature:'oasis',summit:4,season:'summer'},
  mayaTemple: {terrain:'rainforest',feature:'cascades',summit:5,season:'summer'},
  mageTower:  {terrain:'astral',feature:'crystalRift',summit:6,season:'autumn'},
  // v226 lands. Since v227 each has relief of its own (see wonderTerrain); WONDER_LIKE below only tells the small
  // districts added later with a ticket which older district layout to reuse.
  moai:        {terrain:'rapanui',feature:'moaiCoast',summit:4,season:'summer'},
  olympus:     {terrain:'olympus',feature:'cloudPeak',summit:6,season:'spring'},
  valhalla:    {terrain:'nordic',feature:'fjordFalls',summit:5,season:'winter'},
  taiwanTemple:{terrain:'formosa',feature:'templePond',summit:4,season:'summer'}
};
// The first three of each land are also used by districts added later with a ticket (core.js wonderDistrict).
export const WONDER_FEATURES={aegean:['oliveCliffs','marbleCape','blueCove','calderaCliffs','scatteredIsles'],desert:['oasis','duneSea','sandstoneMesa','wadiCanyon','crescentDune'],rainforest:['cascades','jungleGorge','canopyTerraces','cenotes','tepui'],astral:['crystalRift','crystalMesa','starLagoon','shardField','meteorBowl'],
  rapanui:['moaiCoast','craterLake','quarrySlope','birdmanCliff','palmCove'],olympus:['cloudPeak','marbleStairs','thunderRidge','twinSummits','godsLake'],nordic:['fjordFalls','runeForest','frostCape','skerries','glacierLake'],formosa:['templePond','banyanCourt','lanternStreet','teaTerraces','marbleGorge']};
export const WONDER_LIKE={rapanui:'aegean',olympus:'astral',nordic:'rainforest',formosa:'desert'};
export const WONDER_REALM=Object.fromEntries(Object.entries(lands).map(([k,v])=>[k,v.terrain]));

export function wonderTerrain(family,tier,R,N,cell) {
  const {terrain,feature:defaultFeature,summit,season}=lands[family];
  const variant=Math.floor(R()*5),feature=WONDER_FEATURES[terrain]?.[variant]||defaultFeature;
  // v227: the four newest lands have relief of their own instead of borrowing an older land's.
  const greek=terrain==='aegean',sand=terrain==='desert',jungle=terrain==='rainforest',magic=terrain==='astral';
  const rapa=terrain==='rapanui',olymp=terrain==='olympus',nord=terrain==='nordic',formo=terrain==='formosa';
  const angDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const mid=(N-1)/2,dir=R()<.5?-1:1,cx=mid+Math.floor(R()*3)-1,front=mid+Math.floor(R()*2);
  const x=cx-(dir===1?2:1),z=front-4;
  const grid=Array.from({length:N*N},()=>cell());
  const idx=(u,v)=>(front+v)*N+cx+dir*u;
  const inside=(u,v)=>Math.abs(cx+dir*u-mid)<mid&&Math.abs(front+v-mid)<mid;
  const at=(u,v)=>inside(u,v)?grid[idx(u,v)]:null;
  const set=(u,v,h,t='grass',o='')=>{
    if(inside(u,v))grid[idx(u,v)]=cell(h,t,o);
  };
  const size=tier==='gold'?2:tier==='silver'?1:0;
  const radius=7.98+size*.69+R()*.51,phase=R()*Math.PI*2,angle=R()*.66-.33;
  const w=R()*.38+.8;
  const rim=(u,v)=>{
    const a=Math.atan2(v,u);
    return radius+.57*Math.sin(a*3+phase)+.51*Math.cos(a*5+angle)+.26*Math.cos(a*8+phase);
  };
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  // 復活節島: three cones — behind the temple, in the east and in the north-west. 北境: fjords from the north and east.
  const cones=rapa?[{u:-.6+R()*1.2,v:-7.6,a:variant===3?4.5:3.1,s:6.5},{u:5.3,v:1.3+R()*.8,a:variant===4?0:variant===2?3.8:3.1,s:5.5},{u:-5.5,v:-3.4+R()*.8,a:2.4,s:4.2}]:[];
  const fjords=[];
  if(nord){
    if(variant!==1&&variant!==2)fjords.push({a:-2.42+R()*.3,w:.95,reach:radius*.44});
    if(variant!==4)fjords.push({a:-.95+R()*.35,w:1,reach:radius*.4});
    if(variant===0||variant===3)fjords.push({a:.28+R()*.2,w:.85,reach:radius*.56});
  }
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const u=(i-cx)*dir,v=j-front,du=u+.4,dv=j-mid+.25;
    const r=Math.hypot(du,dv),beach=rim(du,dv)-r;
    const d=Math.hypot(du,v+2.5),noise=R()-.5;
    let h,t='grass';
    if(rapa){
      // A grassy triangle with a cone at each end; the cones stand straight out of the sea as cliffs.
      const a=Math.atan2(dv,du),shore=rim(du,dv)*(.91+.12*Math.cos(3*(a+Math.PI/2)))-r;
      if(shore+noise*.7<0)continue;
      if(variant===4&&Math.hypot(u-6.6,v-3.4)<2.9)continue;
      let lift=0;for(const c of cones)lift+=c.a*Math.exp(-((u-c.u)**2+(v-c.v)**2)/c.s);
      h=2+(shore>1.3?1:0)+Math.round(lift+noise*.6);
      if(variant===4&&Math.hypot(u-6.6,v-3.4)<4.6)h=2;
    }else if(olymp){
      // One great mountain: the temple on its shoulder, crags behind, spurs running down to a narrow shore.
      if(beach+noise*1.1<0)continue;
      const cone=Math.max(0,5.3-d*.6),crag=3*Math.exp(-((u+1)**2+(v+7.6)**2)/5.5)+2.2*Math.exp(-((u-4.8)**2+(v+5.4)**2)/4);
      h=2+Math.round(cone+crag+(d>3.2?.75*Math.cos(Math.atan2(v+2.5,du)*5+phase):0)+noise*.5);
      if(variant===1&&d>3.3)h=2+2*Math.round((h-2)/2);
      if(variant===2&&u>2){const q=v+2.2-.5*Math.sin(u*.9+phase);h=Math.max(h,2+Math.round(4.5*Math.exp(-q*q/1.1)*Math.min(1,(beach+.6)/1.4)))}
      if(variant===3){const q=Math.hypot(u-5.7,v+2.3);if(q<1.7)h=7;else if(q<3)h=Math.max(h,5)}
      if(beach<.75)h=Math.min(h,crag>1?4:2);
    }else if(nord){
      // A high fell cut by fjords; their walls stand sheer over the water.
      const a=Math.atan2(dv,du),shore=variant===2?beach+2.4*Math.exp(-((angDiff(a,-.75)/.3)**2)):beach;
      if(shore+noise*1.2<0)continue;
      let wall=9;for(const f of fjords){const q=angDiff(a,f.a)*r;if(r>f.reach&&q<f.w){wall=-1;break}if(r>f.reach-1.2)wall=Math.min(wall,q-f.w)}
      if(wall<0)continue;
      if(variant===3&&shore<2.8&&!(v>-1&&u<3)&&Math.sin(u*1.7+phase)*Math.sin(v*1.7+angle*3)>.1)continue;
      h=2+Math.max(0,Math.round(3.4-d*.3+1.5*Math.cos(u*.55+phase)*Math.cos(v*.5+angle*2)+noise*.5));
      if(v<-4)h=Math.min(7,h+1);
      if(variant===1)h=Math.min(h,5);
      if(shore<.66)h=2;
      if(wall<1.5)h=Math.max(h,wall<.8?6:5);
      if(variant===2&&angDiff(a,-.75)<.36&&r>radius*.45)h=Math.max(h,6);
    }else if(formo){
      // A mountain spine in the north-east; plains step down to the west and the south.
      if(beach+noise*.6<0)continue;
      const spine=4.6*Math.exp(-((u-3.4-.5*Math.sin(v*.7+phase))**2)/5.5)*clamp((-v-1)/2.2,0,1);
      h=2+(beach>1.4?1:0)+Math.round(spine+noise*.5);
      if(variant===1&&u>1&&v>0&&beach>1.1)h=3;
      if(variant===2&&u>2.4&&v>-1.5)h=Math.max(h,Math.min(6,2+Math.floor((u-1.6)/1.25)));
      if(variant===3&&u>1.5)h=Math.max(h,2+Math.max(0,4-Math.floor(Math.hypot(u-6.6,v-1.4)/1.15)));
      if(variant===4&&u>2.4&&v<1.5){const q=Math.abs(v+3.3-.8*Math.sin(u*.8+phase));if(q<.75){h=2;t='water'}else if(q<2.5)h=Math.max(h,6)}
      if(d<3.35)h=4;
      if(beach<.6&&variant<2)h=2;
    }else if(greek){
      // A scooped-out bay and a headland with a flat marble acropolis.
      if(beach+noise*.88<0||Math.hypot((u-6.6)*.94,v-3.4)<3.19+angle)continue;
      h=2+Math.max(0,3-Math.floor(d/2.25))+Math.round(.47*Math.cos(v*1.2+phase)+noise*.6);
      if(u>=2&&v<=0)h=Math.max(h,4+Math.round(Math.cos(u+phase)));
    }else if(sand){
      // Alternating ridges, with a wind direction shared across the island.
      if(beach+noise*.46<0)continue;
      const ripple=Math.sin((u+v*angle+1.35*Math.cos(.46*v+phase))*w+phase);
      h=beach<.7?2:2+Math.round((.5+.5*ripple)*(v<0?2.45:1.5));
      if(d<3.35)h=4;
    }else if(jungle){
      if(beach+noise*1.3<0)continue;
      h=2+Math.max(0,4-Math.floor(Math.max(Math.abs(u+.7),Math.abs(v+3))/1.6));
      if(v<-4)h=Math.min(7,h+Math.round((1+Math.cos(u*.69+phase))*.92));
      if(beach<.66)h=2;
    }else{
      if(beach+noise*1.81<0)continue;
      const spur=Math.sin(.98*u+phase)*Math.cos(v*.71+angle);
      h=2+Math.round(Math.max(0,4.45-d*.57)+1.34*spur+noise);
      if(v<0&&u< -4&&spur>.32)h+=2;
      if(u>=4&&v>0&&v<6&&Math.abs(u-5-.66*Math.sin(v+phase))<1.22)continue;
    }
    // Change actual coastline and relief, not only the biome palette.
    if(variant===1){
      if(greek){if(u>3&&v>0&&Math.hypot(u-6,v-3)<2.5)continue;h+=u<-3&&v<1?1:0}
      if(sand){h+=Math.round(1.0*Math.sin(u*.81+v*.28+phase));if(d>4&&v<0&&u>1)h++}
      if(jungle){if(u>2&&v>1&&Math.abs(u-5-.55*Math.sin(v))<1.25)h=2;else if(v<0&&u>2)h++}
      if(magic){if(u>3&&v<1)h=Math.max(h,5+Math.round(Math.cos(v*.8)));if(u>5&&v>4&&r>radius-1.7)continue}
    }else if(variant===2){
      if(greek){if(u>4&&v>1&&Math.hypot(u-6,v-4)<3.65)continue;if(v< -3&&u>1)h++}
      if(sand){if(u>2&&v<0)h=Math.max(h,Math.min(6,6-Math.floor(Math.abs(v+3)/2)));else if(v>1)h=Math.min(h,3)}
      if(jungle){h=Math.max(2,Math.min(7,Math.round(h/2)*2));if(u>2&&v<1)h=Math.max(h,4)}
      if(magic){if(u>2&&v>1&&Math.hypot(u-5,v-4)<2.45)h=2;else if(u< -3&&v<0)h++}
    }else if(variant===3){
      // v227: a caldera bay under white cliffs; a dry canyon through sandstone; (cenotes are cut below); a shore split by cracks.
      if(greek){const q=Math.hypot(u-8.2,v-1.2);if(q<4.3)continue;if(q<5.9)h=Math.max(h,q<5.1?6:5)}
      if(sand&&u>2.4&&v<.5){const q=Math.abs(v+2.6-1.1*Math.sin(u*.75+phase));h=q<.75?2:q<2.6?(q<1.6?6:5):h}
      if(jungle&&d>3.6&&beach>1)h=Math.max(h,4);
      if(magic&&r>radius*.5&&!(v>0&&Math.abs(u)<3)&&Math.abs(Math.sin(Math.atan2(dv,du)*3.5+phase))<.2)continue;
    }else if(variant===4){
      // v227: islets scattered off the east; one giant crescent dune; a table mountain; a bowl left by a fallen star.
      if(greek&&u>2.5&&d>5.2&&Math.sin(u*1.45+phase)*Math.sin(v*1.45+angle*4)>.2)continue;
      if(sand&&v<-4.4){const q=Math.hypot(u-1,v+10.5)-5.2;h=Math.max(h,2+Math.round(4.7*Math.exp(-q*q/1.6)))}
      if(jungle&&v<-5.2&&Math.abs(u+.5)<5.6&&beach>.9)h=7;
      if(magic){const q=Math.hypot(u-5.4,v+2.2);if(q<1.5){h=2;t='water'}else if(q<2.6)h=6;else if(q<3.5)h=Math.max(h,4)}
    }
    set(u,v,clamp(h,1,7),t);
  }
  // Raised interior and an open forecourt. The shrine itself is placed by
  // the same code as regular shrines so ledger, lore and capacity still agree.
  for(let v=-5;v<=0;v++)for(let u=-3;u<=2;u++)set(u,v,summit);
  if(sand||formo&&variant===0){
    const tilt=(R()-.5)*.62;
    for(let v=0;v<=6;v++)for(let u=2;u<=7;u++){
      const d=Math.hypot((u-4.5+tilt*(v-3))*.88,(v-3.3)*.89);
      if(d<2.92)set(u,v,2,u>2&&u<7&&v<6&&d<2.18&&Math.hypot(u-6.3,v-2.6)>1.56?'water':'grass');
    }
    // A complete bank keeps the oasis inland even on a small island.
    for(let v=0;v<=6;v++)for(let u=2;u<=7;u++){
      if(at(u,v)?.t!=='water')continue;
      for(const [du,dv] of [[1,0],[-1,0],[0,-1],[0,1]]){
        const bank=at(u+du,v+dv);
        if(bank&&bank.h<2)bank.h=2;
      }
    }
  }
  if(jungle||nord&&variant<4){
    // Always a continuous downhill channel. The outflow reaches the sea;
    // waterfall rendering uses the actual height differences between cells.
    let u=4;
    for(let v=-6;v<=8;v++){
      const next=v< -3?4:v<0?5:v<3?4:v<5?3:4;
      const h=v< -3?6:v< -1?5:v<2?4:v<4?3:v<6?2:1;
      if(v>=7&&!at(u,v)?.h)break;
      for(let j=Math.min(u,next);j<=Math.max(u,next);j++)set(j,v,h,'water');
      if(v===-6||v===-5||v===2||v===3)set(next+1,v,h,'water');
      for(const j of [Math.min(u,next)-1,Math.max(u,next)+1]){
        const a=at(j,v);
        if(a&&a.t!=='water'&&v<6)set(j,v,Math.max(h,a.h));
      }
      u=next;
    }
    for(let v=9;v<mid;v++)set(u,v,0);
  }
  if(magic){
    // Fractured pillars flank a narrow opening to the sea.
    for(let v=5;v<mid;v++)set(5,v,0);
    for(const [u,v,h] of [[-5,-5,7],[-6,-4,5],[4,-4,7],[5,-5,5],[6,2,5],[7,4,3],[3,4,4]])set(u,v,h);
    if(variant!==4)for(const [u,v] of [[3,-2],[4,-2],[4,-1],[5,-1],[5,0],[4,0]])set(u,v,3,'water');
  }
  if(greek){
    for(const [u,v,h] of [[3,0,4],[4,0,4],[5,0,3],[6,4,2],[7,4,1],[6,5,1]])set(u,v,h);
  }
  // Extra signature formations, away from the main temple and its expansion plot.
  if(variant===1){
    if(greek)for(const [u,v,h] of [[4,-4,6],[5,-4,6],[5,-3,5],[6,-3,4],[6,-2,3]])set(u,v,h);
    if(sand)for(const [u,v,h] of [[4,-5,5],[5,-4,5],[6,-3,4],[6,-2,3]])set(u,v,h);
    if(jungle)for(const [u,v,h] of [[6,-3,6],[6,-2,5],[6,-1,4],[6,0,3]])set(u,v,h,'water');
    if(magic)for(const [u,v,h] of [[4,-5,7],[5,-5,7],[5,-4,6],[6,-4,5]])set(u,v,h);
  }else if(variant===2){
    if(greek)for(const [u,v,h] of [[4,2,3],[5,2,2],[5,3,1]])set(u,v,h);
    if(sand)for(const [u,v,h] of [[4,-5,6],[5,-5,6],[4,-4,6],[5,-4,6],[6,-4,5]])set(u,v,h);
    if(jungle)for(const [u,v,h] of [[3,-5,7],[4,-5,7],[3,-4,6],[4,-4,6]])set(u,v,h);
    if(magic)for(const [u,v] of [[4,2],[5,2],[4,3],[5,3]])set(u,v,2,'water');
  }
  // v227 signature formations of the newer lands and of the two extra landforms.
  const sea=(u,v)=>inside(u,v)&&!at(u,v).h,lift=(u,v,h)=>{const a=at(u,v);if(a&&a.h&&a.t!=='water'&&a.h<h)a.h=h};
  if(rapa){
    const c=cones[1],cu=Math.round(c.u),cv=Math.round(c.v);
    if(variant===1){
      // Rano: a lake inside the eastern cone.
      for(let dv=-3;dv<=3;dv++)for(let du=-3;du<=3;du++){const q=Math.hypot(du,dv);if(!at(cu+du,cv+dv)?.h)continue;if(q<1.5)set(cu+du,cv+dv,4,'water');else if(q<2.6)lift(cu+du,cv+dv,5)}
    }else if(variant===2){
      // The quarry: a floor cut into the cone's landward side, the walls left standing behind it.
      for(let dv=-2;dv<=2;dv++)for(let du=-3;du<=0;du++)if(at(cu+du,cv+dv)?.h&&Math.hypot(du+1,dv)<2.3)set(cu+du,cv+dv,3);
      for(let dv=-3;dv<=3;dv++)for(const du of [1,2])lift(cu+du,cv+dv,du===1?5:6);
    }else if(variant===3){
      // Sea stacks off the north-east shore, where the bird-men swam for the first egg.
      for(const [u,v,h] of [[7,-4,3],[8,-4,2],[7,-3,2],[8,-1,2],[8,-6,2]])if(sea(u,v))set(u,v,h);
    }
  }
  if(olymp&&variant===4){
    // A tarn in a hanging valley; its stream falls away to the eastern shore.
    for(const [u,v] of [[4,-3],[5,-3],[4,-2],[5,-2]])set(u,v,5,'water');
    for(const [u,v] of [[3,-4],[4,-4],[5,-4],[6,-4],[6,-3],[3,-3],[3,-2]])lift(u,v,6);
    let h=5;for(const [u,v] of [[6,-2],[6,-1],[7,-1],[7,0],[8,0]]){if(!inside(u,v))break;h=Math.max(2,h-1);set(u,v,h,'water')}
  }
  if(nord&&variant===4){
    // A long lake in a trough the ice left, walled on both sides, draining south to the sea.
    for(let v=-7;v<=1;v++){if(!inside(4,v))continue;for(const u of [4,5])set(u,v,3,'water');for(const u of [3,6])if(at(u,v)?.h||v>-7)set(u,v,Math.max(at(u,v)?.h||0,v<0?6:4))}
    for(let v=2;v<mid;v++){if(!at(4,v)?.h){break}set(4,v,2,'water')}
  }
  if(jungle&&variant===3){
    // Cenotes: round wells of clear water sunk into the forest floor.
    for(const [cu,cv] of [[-6,-3],[0,-8],[-5,-7]]){
      if(![0,1].every(a=>[0,1].every(b=>inside(cu+a,cv+b))))continue;
      for(let dv=-1;dv<=2;dv++)for(let du=-1;du<=2;du++){const well=du>=0&&du<=1&&dv>=0&&dv<=1;if(well)set(cu+du,cv+dv,2,'water');else if(inside(cu+du,cv+dv)&&!(cu+du>=-3&&cu+du<=2&&cv+dv>=-5))set(cu+du,cv+dv,Math.max(4,at(cu+du,cv+dv)?.h||0))}
    }
  }
  if(greek&&variant===3)for(const [u,v,h] of [[8,1,3],[8,2,2],[7,1,2]])if(sea(u,v))set(u,v,h);
  // Leave a level 4×4 plot opening onto the western approach. A second
  // shrine can be added without removing any of the signature scenery.
  for(let v=1;v<=4;v++)for(let u=-6;u<=-3;u++)set(u,v,3);
  const road=(u,v,h)=>set(u,v,h,'path');
  for(let u=-3;u<=2;u++)road(u,0,summit);
  for(let v=-4;v<0;v++){road(-3,v,summit);road(2,v,summit)}
  for(let u=-3;u<=2;u++)road(u,-5,summit);
  for(let u=-4;u>=-6;u--)road(u,0,Math.max(3,summit+u+3));
  for(let v=1;v<=5;v++)road(-2,v,Math.max(3,summit-v));
  for(let u=-6;u<=-1;u++)road(u,5,3);
  for(let v=0;v<=5;v++)road(-7,v,3);
  let end=6;
  while(at(0,end+1)?.h)end++;
  for(let v=1;v<=end;v++){
    const h=Math.max(2,summit-Math.floor(v*.82));
    road(0,v,h);
    if((greek||sand||olymp||formo)&&v<end&&v!==5)road(1,v,h);
  }
  at(0,end).o='pier';
  // v is an existing, erasable object variant. Only natural scenery receives
  // these variants, so players' planted trees and purchased blocks keep their models.
  const decorate=(u,v,o,variant)=>{
    const a=at(u,v);
    if(!a?.h||a.t!=='grass'||a.o)return;
    a.o=o;a.v=variant;
  };
  const waterside=(u,v)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>at(u+dx,v+dz)?.t==='water');
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const u=(i-cx)*dir,v=j-front,a=at(u,v);
    if(!a?.h||a.t!=='grass'||(u>=-3&&u<=2&&v>=-5&&v<=0))continue;
    if(u>=-6&&u<=-3&&v>=1&&v<=4)continue;
    const r=R();
    if(terrain==='rapanui'){
      // Almost treeless grassland: tussocks, basalt, a few palms and lone statues.
      if(r<.045)decorate(u,v,'tree',81);
      else if(r<.075)decorate(u,v,'tree',82);
      else if(r<.125)decorate(u,v,'rock',84);
      else if(r<.30)decorate(u,v,'flower',83);
      else if(r<.37)decorate(u,v,'rock',82);
    }else if(terrain==='olympus'){
      if(r<.13)decorate(u,v,'tree',81);
      else if(r<.19)decorate(u,v,'tree',82);
      else if(r<.31)decorate(u,v,'flower',83);
      else if(r<.39)decorate(u,v,'rock',82);
    }else if(terrain==='nordic'){
      if(r<(v<=0?.40:.24))decorate(u,v,'tree',81);
      else if(r<(v<=0?.46:.31))decorate(u,v,'tree',82);
      else if(r<.57)decorate(u,v,'flower',83);
      else if(r<.65)decorate(u,v,'rock',82);
    }else if(terrain==='formosa'){
      if(r<(waterside(u,v)?.34:.10))decorate(u,v,'tree',81);
      else if(r<(waterside(u,v)?.44:.20))decorate(u,v,'tree',82);
      else if(r<.36)decorate(u,v,'flower',83);
      else if(r<.40)decorate(u,v,'rock',82);
    }else if(greek){
      if(r<.156)decorate(u,v,'tree',81);
      else if(r<.218)decorate(u,v,'tree',82);
      else if(r<.302)decorate(u,v,'flower',83);
      else if(r<.348)decorate(u,v,'rock',84);
    }else if(sand){
      if(waterside(u,v)&&r<.69)decorate(u,v,'tree',81);
      else if(r<.066)decorate(u,v,'rock',82);
      else if(r<.139)decorate(u,v,'flower',83);
    }else if(jungle){
      if(r<(v<=0?.54:.31))decorate(u,v,'tree',81);
      else if(r<.63)decorate(u,v,'flower',83);
      else if(r<.72)decorate(u,v,'rock',82);
    }else{
      if(r<.18)decorate(u,v,'tree',81);
      else if(r<.29)decorate(u,v,'rock',82);
      else if(r<.399)decorate(u,v,'flower',83);
    }
  }
  const accent=(u,v,o,n)=>{
    const a=at(u,v);if(!a||a.t!=='grass')return;
    if(!a.h)a.h=2;
    a.o=o;a.v=n
  };
  const land=(u,v)=>at(u,v)?.h>0;
  if(formo){
    for(const [u,v] of [[3,1],[6,3],[2,4]])if(land(u,v))accent(u,v,'tree',81);
    for(const u of [-1,2])accent(u,2,'rock',84);
    if(variant===1)for(const [u,v] of [[3,3],[5,2],[4,5],[6,5],[3,6]])if(land(u,v))accent(u,v,'tree',81);
    // 燈籠廟街: lanterns down both sides of the temple road.
    if(variant===2)for(let v=1;v<end;v+=2)for(const u of [-1,2]){const a=at(u,v);if(a?.h&&a.t==='grass'&&!a.o)a.o='lamp'}
  }else if(rapa){
    for(const [u,v] of [[-5,-1],[3,-2],[-1,2]])if(land(u,v))accent(u,v,'rock',84);
    if(variant===0)for(const [u,v] of [[4,5],[5,2],[-4,6],[2,6],[6,0]])if(land(u,v))accent(u,v,'rock',84);
    if(variant===2){const c=cones[1],cu=Math.round(c.u),cv=Math.round(c.v);for(const [du,dv] of [[-2,0],[-1,-1],[-1,1],[-3,1]])if(land(cu+du,cv+dv))accent(cu+du,cv+dv,'rock',84)}
    if(variant===4)for(const [u,v] of [[3,3],[4,1],[5,0],[3,5],[2,4],[6,0],[4,5]])if(land(u,v))accent(u,v,'tree',81);
  }else if(olymp){
    for(const [u,v] of [[-4,-2],[3,-2],[-1,2],[2,2]])if(land(u,v))accent(u,v,'rock',84);
    for(const [u,v] of [[-1,4],[2,4]])if(land(u,v))accent(u,v,'tree',82);
  }else if(nord){
    for(const [u,v] of [[-1,2],[1,2],[3,-2]])if(land(u,v))accent(u,v,'rock',84);
    if(variant===1)for(const [u,v] of [[-5,-3],[2,4],[-1,6],[-5,6]])if(land(u,v))accent(u,v,'rock',84);
  }else if(greek){
    for(const [u,v] of [[-4,-2],[3,-2],[3,0],[6,4]])accent(u,v,'rock',84);
    for(const [u,v] of [[-5,-1],[2,1],[-1,2]])accent(u,v,'tree',81);
  }else if(sand){
    for(const [u,v] of [[3,1],[6,3],[5,5],[2,4]])accent(u,v,'tree',81);
    for(const u of [-1,2])accent(u,2,'rock',84);
  }else if(jungle){
    for(const [u,v] of [[-1,2],[1,2],[3,-2]])accent(u,v,'rock',84);
  }else{
    for(const [u,v] of [[-5,-5],[4,-4],[6,2],[3,4]])accent(u,v,'rock',84);
  }
  return {tiles:grid,x,z,terrain,feature,season};
}
