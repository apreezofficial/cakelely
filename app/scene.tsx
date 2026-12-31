'use client';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls,ContactShadows} from '@react-three/drei';
import {useEffect,useMemo,useRef} from 'react';
import * as T from 'three';
import {useStudio,type Design,type Tier,type Decor,type Letter,type Selection,type Kind,type Shape,type CustomPart} from './store';

const TAU=Math.PI*2;
function outline(shape:Shape,r:number,a:number):[number,number]{
 if(shape==='square'){const k=r*.85/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));return [k*Math.cos(a),k*Math.sin(a)]}
 if(shape==='heart')return [r*Math.pow(Math.sin(a),3),-r*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17];
 if(shape==='oval')return [r*Math.cos(a),r*.72*Math.sin(a)];
 if(shape==='hexagon'){const k=r*Math.cos(Math.PI/6)/Math.cos((a+Math.PI/6)% (Math.PI/3)-Math.PI/6);return [k*Math.cos(a),k*Math.sin(a)]}
 return [r*Math.cos(a),r*Math.sin(a)];
}
function shapePath(shape:Shape,r:number){const sh=new T.Shape();for(let i=0;i<144;i++){const [x,z]=outline(shape,r,i/144*TAU);i===0?sh.moveTo(x,-z):sh.lineTo(x,-z)}sh.closePath();return sh}
function ringPath(shape:Shape,r:number){return new T.CatmullRomCurve3(Array.from({length:120},(_,j)=>{const [x,z]=outline(shape,r,j/120*TAU);return new T.Vector3(x,0,z)}),true)}
function Bead({position,color,r=.065,scale=[1,1,1]}:{position:[number,number,number];color:string;r?:number;scale?:[number,number,number]}){return <mesh position={position} scale={scale} castShadow receiveShadow><sphereGeometry args={[r,16,12]}/><meshStandardMaterial color={color} roughness={.57}/></mesh>}
function TierMesh({t,y,selected,onClick}:{t:Tier;y:number;selected:boolean;onClick:(e:ThreeEvent<MouseEvent>)=>void}){
 const geo=useMemo(()=>{const g=new T.ExtrudeGeometry(shapePath(t.shape,t.radius),{depth:t.height-.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.035,bevelSegments:4,steps:1});g.rotateX(-Math.PI/2);g.translate(0,.04,0);g.computeVertexNormals();return g},[t.shape,t.radius,t.height]);
 const path=useMemo(()=>ringPath(t.shape,t.radius+.015),[t.shape,t.radius]);useEffect(()=>()=>geo.dispose(),[geo]);
 const count=Math.max(10,Math.round(t.radius*36));
 return <group position={[0,y,0]} onClick={onClick}>
 <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={t.color} roughness={.82}/></mesh>
 {t.trim&&Array.from({length:count},(_,i)=>{const [x,z]=outline(t.shape,t.radius,i/count*TAU);return <Bead key={i} position={[x,.075,z]} color={t.accent} r={.07} scale={[1.25,.8,1.25]}/>})}
 {t.finish==='pearls'&&Array.from({length:count},(_,i)=>{const [x,z]=outline(t.shape,t.radius*.98,i/count*TAU);return <Bead key={i} position={[x,t.height-.015,z]} color={t.accent}/>})}
 {t.finish==='piped'&&Array.from({length:Math.max(10,Math.round(t.radius*20))},(_,i)=>{const [x,z]=outline(t.shape,t.radius*.91,i/Math.max(10,Math.round(t.radius*20))*TAU);return <group key={i} position={[x,t.height,z]} rotation={[0,i/Math.max(10,Math.round(t.radius*20))*TAU,0]}><Bead position={[0,.035,0]} color={t.accent} r={.13} scale={[1,.48,1]}/><Bead position={[0,.095,0]} color={t.accent} r={.093} scale={[1,.55,1]}/><Bead position={[0,.145,0]} color={t.accent} r={.049}/></group>})}
 {t.finish==='ribbed'&&Array.from({length:8},(_,i)=><mesh key={i} position={[0,(i+1)*t.height/9,0]}><tubeGeometry args={[path,120,.025,8,true]}/><meshStandardMaterial color={t.accent} roughness={.8}/></mesh>)}
 {t.finish==='drip'&&<><mesh position={[0,t.height-.018,0]}><tubeGeometry args={[path,120,.05,10,true]}/><meshStandardMaterial color={t.accent} roughness={.3}/></mesh>{Array.from({length:Math.max(8,Math.round(t.radius*13))},(_,i)=>{const [x,z]=outline(t.shape,t.radius+.015,i/Math.max(8,Math.round(t.radius*13))*TAU);const h=.07+(t.height*.45)*(.5+.5*Math.sin(i*2.4));return <mesh key={i} position={[x,t.height-h/2,z]}><capsuleGeometry args={[.06,h,5,10]}/><meshStandardMaterial color={t.accent} roughness={.33}/></mesh>})}</>}
 {selected&&<mesh position={[0,.012,0]} raycast={()=>{}}><tubeGeometry args={[path,120,.014,6,true]}/><meshBasicMaterial color="#a64d68"/></mesh>}
 </group>
}
function useObjectDrag(x:number,z:number,y:number,r:number,enabled:boolean,onMove:(x:number,z:number)=>void){
 const group=useRef<T.Group>(null);
 const controls=useThree(s=>s.controls) as unknown as {enabled:boolean}|null;
 const drag=useRef<{sx:number;sz:number;px:number;pz:number;moved:boolean}|null>(null);
 const plane=new T.Plane(new T.Vector3(0,1,0),-y);
 const point=new T.Vector3();
 function down(e:ThreeEvent<PointerEvent>){
  if(!enabled||e.button!==0||!e.ray.intersectPlane(plane,point))return;
  e.stopPropagation();drag.current={sx:point.x,sz:point.z,px:x,pz:z,moved:false};
  if(controls)controls.enabled=false;
  (e.target as unknown as {setPointerCapture:(id:number)=>void}).setPointerCapture(e.pointerId);
 }
 function move(e:ThreeEvent<PointerEvent>){
  const d=drag.current;if(!d||!e.ray.intersectPlane(plane,point)||!group.current)return;
  e.stopPropagation();const dx=point.x-d.sx,dz=point.z-d.sz;
  if(Math.hypot(dx,dz)>.035)d.moved=true;
  if(d.moved){group.current.position.x=Math.max(-1.1,Math.min(1.1,d.px+dx/r))*r;group.current.position.z=Math.max(-1.1,Math.min(1.1,d.pz+dz/r))*r}
 }
 function up(e:ThreeEvent<PointerEvent>){
  const d=drag.current;if(!d)return;e.stopPropagation();drag.current=null;if(controls)controls.enabled=true;
  (e.target as unknown as {releasePointerCapture:(id:number)=>void}).releasePointerCapture(e.pointerId);
  if(d.moved&&group.current)onMove(group.current.position.x/r,group.current.position.z/r);
 }
 function cancel(){drag.current=null;if(controls)controls.enabled=true;if(group.current)group.current.position.set(x*r,y,z*r)}
 useEffect(()=>()=>{if(drag.current&&controls)controls.enabled=true},[controls]);
 return {ref:group,onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:cancel};
}
function CustomMesh({part}:{part:CustomPart}){
 const geo=useMemo(()=>{
  let g:T.BufferGeometry;
  switch(part.shape){
   case 'sphere':g=new T.SphereGeometry(.5,24,18);break;
   case 'box':g=new T.BoxGeometry(1,1,1);break;
   case 'cylinder':g=new T.CylinderGeometry(.5,.5,1,32);break;
   case 'cone':g=new T.ConeGeometry(.5,1,32);break;
   case 'torus':g=new T.TorusGeometry(.36,.14,12,36);break;
   case 'capsule':g=new T.CapsuleGeometry(.25,.5,6,16);break;
   default:{
    let sh=new T.Shape();
    if(part.shape==='heart')sh=shapePath('heart',.5);
    else if(part.shape==='star'){for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.23:.5;const x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?sh.moveTo(x,y):sh.lineTo(x,y)}sh.closePath()}
    else{sh.moveTo(.3,.45);sh.bezierCurveTo(-.52,.65,-.7,-.55,.3,-.45);sh.bezierCurveTo(-.12,-.2,-.12,.2,.3,.45);sh.closePath()}
    g=new T.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,curveSegments:32})
   }
  }
  g.computeBoundingBox();const v=new T.Vector3();g.boundingBox!.getSize(v);g.center();g.scale(1/Math.max(v.x,.001),1/Math.max(v.y,.001),1/Math.max(v.z,.001));return g;
 },[part.shape]);useEffect(()=>()=>geo.dispose(),[geo]);
 return <mesh geometry={geo} position={part.position} scale={part.size} rotation={part.rotation.map(v=>v*Math.PI/180) as [number,number,number]} castShadow receiveShadow><meshStandardMaterial color={part.color} roughness={.58}/></mesh>
}
function Piece({d,y,r,selected,onClick,onMove,draggable}:{d:Decor;y:number;r:number;selected:boolean;onClick:(e:ThreeEvent<MouseEvent>)=>void;onMove:(x:number,z:number)=>void;draggable:boolean}){
 const dragProps=useObjectDrag(d.x,d.z,y+d.lift,r,draggable,onMove);
 const c=d.color;const p=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
 const heart=useMemo(()=>{const g=new T.ExtrudeGeometry(shapePath('heart',.18),{depth:.06,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:3});g.rotateX(-Math.PI/2);return g},[]);useEffect(()=>()=>heart.dispose(),[heart]);
 return <group {...dragProps} position={[d.x*r,y+d.lift,d.z*r]} rotation={[0,d.rotation*Math.PI/180,0]} scale={d.scale} onClick={onClick}>
 {d.type==='custom'&&d.parts?.map((part,i)=><CustomMesh key={i} part={part}/>)}
 {d.type==='berry'&&<><Bead position={p(0,.125,0)} color={c} r={.13} scale={[.95,1.2,.95]}/>{Array.from({length:16},(_,i)=>{const a=i*2.399,h=.045+(i%5)*.048,rr=.12*Math.sqrt(Math.max(.1,1-((h-.125)/.16)**2));return <Bead key={i} position={p(Math.cos(a)*rr,h,Math.sin(a)*rr)} color="#f4d08b" r={.009}/>})}{Array.from({length:5},(_,i)=><Bead key={i} position={p(Math.cos(i*TAU/5)*.06,.27,Math.sin(i*TAU/5)*.06)} color="#638b54" r={.065} scale={[1,.25,1]}/>)}</>}
 {d.type==='cherry'&&<><Bead position={p(0,.11,0)} color={c} r={.115}/><mesh><tubeGeometry args={[new T.QuadraticBezierCurve3(new T.Vector3(0,.2,0),new T.Vector3(-.08,.36,0),new T.Vector3(.1,.4,0)),16,.012,8,false]}/><meshStandardMaterial color="#64824c"/></mesh></>}
 {d.type==='candle'&&<><mesh position={[0,.25,0]}><cylinderGeometry args={[.052,.052,.5,24]}/><meshStandardMaterial color={c}/></mesh>{[.1,.23,.36].map(h=><mesh key={h} position={[0,h,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.052,.009,8,24]}/><meshStandardMaterial color="#fff5e6"/></mesh>)}<mesh position={[0,.53,0]}><cylinderGeometry args={[.009,.009,.065,8]}/><meshStandardMaterial color="#594737"/></mesh><Bead position={p(0,.59,0)} color="#ffbb4c" r={.055} scale={[.62,1.5,.62]}/></>}
 {d.type==='flower'&&<>{Array.from({length:6},(_,i)=><Bead key={i} position={p(Math.cos(i*TAU/6)*.105,.045,Math.sin(i*TAU/6)*.105)} color={c} r={.095} scale={[1,.45,1]}/>)}<Bead position={p(0,.08,0)} color="#e9c268" r={.052}/></>}
 {d.type==='pearl'&&<Bead position={p(0,.072,0)} color={c} r={.075}/>}
 {d.type==='sprinkle'&&Array.from({length:12},(_,i)=><mesh key={i} position={[Math.cos(i*2.4)*(.04+i*.012),.025,Math.sin(i*2.4)*(.04+i*.012)]} rotation={[Math.PI/2,0,i]}><capsuleGeometry args={[.015,.06,3,6]}/><meshStandardMaterial color={i%3===0?c:i%3===1?'#f2d27a':'#adc6a6'}/></mesh>)}
 {d.type==='bow'&&<><Bead position={p(-.12,.09,0)} color={c} r={.133} scale={[1.2,.65,.6]}/><Bead position={p(.12,.09,0)} color={c} r={.133} scale={[1.2,.65,.6]}/><Bead position={p(0,.1,0)} color={c} r={.07}/></>}
 {d.type==='macaron'&&<><Bead position={p(0,.055,0)} color={c} r={.16} scale={[1,.35,1]}/><Bead position={p(0,.105,0)} color="#fff0dc" r={.145} scale={[1,.2,1]}/><Bead position={p(0,.16,0)} color={c} r={.16} scale={[1,.35,1]}/></>}
 {d.type==='heart'&&<mesh geometry={heart} position={[0,.025,0]} castShadow><meshStandardMaterial color={c}/></mesh>}
 {d.type==='swirl'&&[.14,.11,.08,.045].map((v,i)=><Bead key={i} position={p(0,.035+i*.06,0)} color={c} r={v} scale={[1,.65,1]}/>)}
 {selected&&<mesh position={[0,.014,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}><ringGeometry args={[.23,.245,48]}/><meshBasicMaterial color="#a64d68" side={T.DoubleSide}/></mesh>}
 </group>
}
function Message({d,y,r,selected,onClick,onMove,draggable}:{d:Letter;y:number;r:number;selected:boolean;onClick:(e:ThreeEvent<MouseEvent>)=>void;onMove:(x:number,z:number)=>void;draggable:boolean}){
 const dragProps=useObjectDrag(d.x,d.z,y+.018,r,draggable,onMove);
 const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,1024,256);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=d.color;ctx.font=d.font==='script'?'italic 110px Georgia':d.font==='serif'?'110px Georgia':'bold 100px Arial';ctx.fillText(d.text,512,128,990);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t},[d.text,d.color,d.font]);useEffect(()=>()=>texture.dispose(),[texture]);
 const width=Math.min(r*1.9,Math.max(d.size*2,d.text.length*d.size*.6));
 return <group {...dragProps} position={[d.x*r,y+.018,d.z*r]} rotation={[0,d.rotation*Math.PI/180,0]} onClick={onClick}><mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[width,width/4]}/><meshBasicMaterial map={texture} transparent depthWrite={false} side={T.DoubleSide}/></mesh>{selected&&<mesh position={[0,-.005,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}><planeGeometry args={[width+.04,width/4+.04]}/><meshBasicMaterial color="#a64d68" transparent opacity={.14} depthWrite={false}/></mesh>}</group>
}
function Model({design,selection,tool,onSelect,onPlace,readOnly}:{design:Design;readOnly:boolean;selection:Selection;tool:Kind|'move'|null;onSelect:(s:Selection)=>void;onPlace:(kind:Kind|'move',tierId:string,x:number,z:number)=>void}){
 let y=.13;const locations=design.tiers.map(t=>{const bottom=y;y+=t.height;return {t,bottom,top:y}});
 return <><mesh position={[0,.045,0]} receiveShadow castShadow>{design.boardShape==='round'?<cylinderGeometry args={[design.boardSize,design.boardSize,.13,100]}/>:<boxGeometry args={[design.boardSize*1.6,.13,design.boardSize*1.6]}/>}<meshStandardMaterial color={design.board} roughness={.5}/></mesh>
 {locations.map(({t,bottom,top})=><TierMesh key={t.id} t={t} y={bottom} selected={selection?.id===t.id} onClick={e=>{if(e.delta>6)return;e.stopPropagation();if(tool&&Math.abs(e.point.y-top)<.2)onPlace(tool,t.id,Math.max(-1.1,Math.min(1.1,e.point.x/t.radius)),Math.max(-1.1,Math.min(1.1,e.point.z/t.radius)));else onSelect({kind:'tier',id:t.id})}}/>)}
 {design.decor.map(d=>{const l=locations.find(t=>t.t.id===d.tierId);return l&&<Piece key={d.id} d={d} y={l.top} r={l.t.radius} draggable={!tool&&!readOnly} onMove={(x,z)=>{const s=useStudio.getState();s.change({decor:s.design.decor.map(a=>a.id===d.id?{...a,x,z}:a)});onSelect({kind:'decor',id:d.id})}} selected={selection?.id===d.id} onClick={e=>{if(e.delta>6)return;e.stopPropagation();onSelect({kind:'decor',id:d.id})}}/>})}
 {design.letters.map(d=>{const l=locations.find(t=>t.t.id===d.tierId);return l&&<Message key={d.id} d={d} y={l.top} r={l.t.radius} draggable={!tool&&!readOnly} onMove={(x,z)=>{const s=useStudio.getState();s.change({letters:s.design.letters.map(a=>a.id===d.id?{...a,x,z}:a)});onSelect({kind:'letter',id:d.id})}} selected={selection?.id===d.id} onClick={e=>{if(e.delta>6)return;e.stopPropagation();onSelect({kind:'letter',id:d.id})}}/>})}</>
}
function Camera({height,width,view,spin}:{height:number;width:number;view:number;spin:boolean}){const {camera,size}=useThree();const controls=useRef<any>(null);useEffect(()=>{const target=height*.48;const d=Math.max(width*2.3,height*1.8,5.5)*Math.max(1,1.15/(size.width/size.height))*(size.width<500?1.18:1);camera.position.set(d*.58,target+d*.62,d*.75);controls.current?.target.set(0,target,0);controls.current?.update()},[camera,height,width,view,size.width,size.height]);return <OrbitControls makeDefault ref={controls} enableDamping minDistance={2} maxDistance={40} maxPolarAngle={Math.PI/2-.03} autoRotate={spin} autoRotateSpeed={1}/>}
export default function Scene({design,selection,tool,spin,view,onSelect,onPlace,readOnly=false}:{design:Design;readOnly?:boolean;selection:Selection;tool:Kind|'move'|null;spin:boolean;view:number;onSelect:(s:Selection)=>void;onPlace:(k:Kind|'move',tierId:string,x:number,z:number)=>void}){
 return <Canvas shadows dpr={[1,1.7]} camera={{position:[4,4,6],fov:36,far:100}} gl={{preserveDrawingBuffer:true,antialias:true}} fallback={<div className="loading">WebGL is unavailable on this device.</div>}><color attach="background" args={[design.bg]}/><hemisphereLight args={['#fff5ee','#a9868a',1.65]}/><directionalLight position={[-4,7,5]} intensity={2.5} castShadow shadow-mapSize={[1024,1024]}/><directionalLight position={[4,3,-3]} intensity={1.3}/><Model {...{design,selection,tool,onSelect,onPlace,readOnly}}/><ContactShadows position={[0,-.04,0]} opacity={.5} scale={14} blur={2.8} far={6}/><Camera height={design.tiers.reduce((n,t)=>n+t.height,.13)} width={Math.max(design.boardSize,...design.tiers.map(t=>t.radius))} view={view} spin={spin}/></Canvas>
}
