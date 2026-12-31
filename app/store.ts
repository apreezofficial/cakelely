import {create} from 'zustand';

export type Shape = 'round' | 'square' | 'heart' | 'oval' | 'hexagon';
export type Finish = 'smooth' | 'ribbed' | 'pearls' | 'drip' | 'piped';
export type Kind = 'berry' | 'cherry' | 'candle' | 'flower' | 'pearl' | 'sprinkle' | 'bow' | 'macaron' | 'heart' | 'swirl';
export type Tier = {id:string; name:string; shape:Shape; radius:number; height:number; color:string; accent:string; finish:Finish; trim:boolean};
export const primitives=['sphere','box','cylinder','cone','torus','capsule','heart','star','moon'] as const;
export type Primitive=typeof primitives[number];
export type Vec3=[number,number,number];
export type CustomPart={shape:Primitive;position:Vec3;size:Vec3;rotation:Vec3;color:string};
export type Decor = {id:string; name:string; type:Kind|'custom'; parts?:CustomPart[]; tierId:string; x:number; z:number; lift:number; rotation:number; scale:number; color:string};
export type Letter = {id:string; name:string; text:string; tierId:string; x:number; z:number; rotation:number; size:number; color:string; font:'serif'|'script'|'sans'};
export type Design = {name:string; tiers:Tier[]; decor:Decor[]; letters:Letter[]; bg:string; board:string; boardShape:'round'|'square'; boardSize:number};
export type Selection = {kind:'tier'|'decor'|'letter';id:string}|null;
export const shapes:Shape[]=['round','square','heart','oval','hexagon'];
export const finishes:Finish[]=['smooth','ribbed','pearls','drip','piped'];
export const kinds:Kind[]=['berry','cherry','candle','flower','pearl','sprinkle','bow','macaron','heart','swirl'];
export const uid=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2);
export const colors:Record<Kind,string>={berry:'#c7465e',cherry:'#a92448',candle:'#edb7c3',flower:'#e9acc5',pearl:'#fff0ce',sprinkle:'#e0aaad',bow:'#d77994',macaron:'#9dbb85',heart:'#df8fa5',swirl:'#f8e4c9'};
export const initial:Design={name:'Strawberry wishes',tiers:[{id:'base',name:'Bottom tier',shape:'round',radius:1.45,height:1.05,color:'#f1c1c9',accent:'#fff0db',finish:'piped',trim:true}],decor:[{id:'berry1',name:'Strawberry 1',type:'berry',tierId:'base',x:-.53,z:-.22,lift:0,rotation:0,scale:1.1,color:'#c7465e'},{id:'berry2',name:'Strawberry 2',type:'berry',tierId:'base',x:.48,z:-.35,lift:0,rotation:35,scale:1,color:'#c7465e'},{id:'flower1',name:'Flower',type:'flower',tierId:'base',x:0,z:-.65,lift:0,rotation:0,scale:1.2,color:'#f8dfdf'}],letters:[{id:'note',name:'Cake message',text:'with love',tierId:'base',x:0,z:.18,rotation:0,size:.23,color:'#963f62',font:'script'}],bg:'#f3e9e5',board:'#fff7e9',boardShape:'round',boardSize:2.0};
export const hex=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const num=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export const str=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max;
const vector=(v:unknown,min:number,max:number):v is Vec3=>Array.isArray(v)&&v.length===3&&v.every(n=>num(n,min,max));
export function isCustomPart(v:unknown):v is CustomPart{
 if(!v||typeof v!=='object')return false;const p=v as CustomPart;
 return primitives.includes(p.shape)&&vector(p.position,-1,1.4)&&p.position[1]>=0&&vector(p.size,.015,1.5)&&vector(p.rotation,-180,180)&&hex(p.color);
}
export function isCustomParts(v:unknown):v is CustomPart[]{return Array.isArray(v)&&v.length>0&&v.length<=28&&v.every(isCustomPart)}
export function isDesign(v:unknown):v is Design{
 if(!v||typeof v!=='object')return false;
 const d=v as Design;
 if(!str(d.name,80)||!hex(d.bg)||!hex(d.board)||!['round','square'].includes(d.boardShape)||!num(d.boardSize,1.5,3.5)||!Array.isArray(d.tiers)||d.tiers.length<1||d.tiers.length>4||!Array.isArray(d.decor)||d.decor.length>120||!Array.isArray(d.letters)||d.letters.length>20)return false;
 const ids=new Set<string>();
 for(const t of d.tiers){if(!t||!str(t.id,100)||ids.has(t.id)||!str(t.name,60)||!shapes.includes(t.shape)||!finishes.includes(t.finish)||!hex(t.color)||!hex(t.accent)||!num(t.radius,.35,2.25)||!num(t.height,.25,1.8)||typeof t.trim!=='boolean')return false;ids.add(t.id)}
 const itemIds=new Set<string>();
 for(const a of [...d.decor,...d.letters]){if(!a||!str(a.id,100)||itemIds.has(a.id)||!str(a.name,60)||!ids.has(a.tierId)||!num(a.x,-1.1,1.1)||!num(a.z,-1.1,1.1)||!num(a.rotation,-180,180)||!hex(a.color))return false;itemIds.add(a.id)}
 return d.decor.reduce((n,a)=>n+(a.type==='custom'&&Array.isArray(a.parts)?a.parts.length:0),0)<=450&&d.decor.every(a=>(a.type==='custom'?isCustomParts(a.parts):kinds.includes(a.type)&&(!a.parts||Array.isArray(a.parts)&&a.parts.length===0))&&num(a.scale,.25,3)&&num(a.lift,0,1.5))&&d.letters.every(a=>str(a.text,80)&&num(a.size,.07,.65)&&['serif','sans','script'].includes(a.font));
}
type Store={design:Design;past:Design[];future:Design[];selection:Selection;select:(s:Selection)=>void;change:(p:Partial<Design>)=>void;replace:(d:Design)=>void;undo:()=>void;redo:()=>void};
export const useStudio=create<Store>(set=>({design:initial,past:[],future:[],selection:{kind:'tier',id:'base'},select:selection=>set({selection}),change:p=>set(s=>({design:{...s.design,...p},past:[...s.past.slice(-99),s.design],future:[]})),replace:design=>set({design,past:[],future:[],selection:null}),undo:()=>set(s=>s.past.length?{design:s.past.at(-1)!,past:s.past.slice(0,-1),future:[s.design,...s.future],selection:null}:s),redo:()=>set(s=>s.future.length?{design:s.future[0],future:s.future.slice(1),past:[...s.past,s.design],selection:null}:s)}));
