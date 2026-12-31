'use client';
import {useEffect,useRef,useState} from 'react';
import {Sparkles,ArrowUp,LoaderCircle,X,Check,RotateCcw,WandSparkles,Heart,Star,Moon,Shapes} from 'lucide-react';
import {isDesign,isCustomParts,hex,str,type CustomPart,type Design,type Primitive} from './store';
export type Template={name:string;color:string;parts:CustomPart[]};
export type Proposal={action:'design';reply:string;design:Design}|{action:'decoration';reply:string;decoration:Template};
type Mode='cake'|'decoration';
type Message={role:'user'|'assistant';text:string};
const examples={cake:['A vintage pink birthday cake with pearls','A wedding cake with white flowers','How can I make this look more elegant?'],decoration:['A cute brown teddy bear','Golden crescent moon with tiny stars','A little pink butterfly']};
const manualShapes:Primitive[]=['star','heart','moon','sphere','box','cone','cylinder','torus','capsule'];
export default function Assistant({mode,onClose,design,onPreview,onApply,onDiscard,proposal}:{mode:Mode;onClose:()=>void;design:Design;onPreview:(p:Proposal)=>void;onApply:()=>void;onDiscard:()=>void;proposal:Proposal|null}){
 const [prompt,setPrompt]=useState(''),[messages,setMessages]=useState<Message[]>([]),[pending,setPending]=useState(false),[error,setError]=useState(''),[manual,setManual]=useState(false),[shape,setShape]=useState<Primitive>('star'),[name,setName]=useState(''),[color,setColor]=useState('#e3bd78');
 const abort=useRef<AbortController|null>(null),feed=useRef<HTMLDivElement|null>(null);
 useEffect(()=>{feed.current?.scrollTo({top:feed.current.scrollHeight,behavior:'smooth'})},[messages,pending,error,proposal]);
 useEffect(()=>()=>abort.current?.abort(),[]);
 async function submit(text=prompt){
  text=text.trim();if(!text||pending)return;setPrompt('');setPending(true);setError('');onDiscard();setMessages(prev=>[...prev,{role:'user',text}]);
  const controller=new AbortController();abort.current=controller;
  try{
   const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,prompt:text,currentDesign:design,history:messages.slice(-6)}),signal:controller.signal});
   const data=await res.json();
   if(!res.ok)throw new Error(data.error||'Something went wrong. Try again.');
   if(data.action==='design'&&isDesign(data.design))onPreview(data);
   else if(data.action==='decoration'&&data.decoration&&str(data.decoration.name,60)&&hex(data.decoration.color)&&isCustomParts(data.decoration.parts))onPreview(data);
   else if(data.action!=='advice')throw new Error('The AI returned an unfinished design. Try again.');
   setMessages(prev=>[...prev,{role:'assistant',text:typeof data.reply==='string'?data.reply:'Your idea is ready.'}]);
  }catch(e){if(!controller.signal.aborted){setError(e instanceof Error?e.message:'Could not finish your idea. Try again.');setPrompt(text)}}
  finally{if(!controller.signal.aborted)setPending(false)}
 }
 function makeManual(){
  const part:CustomPart={shape,position:[0,.23,0],size:[.4,.46,shape==='star'||shape==='heart'||shape==='moon'?.09:.4],rotation:[0,0,0],color};
  onPreview({action:'decoration',reply:'Your custom topper is ready to place and edit.',decoration:{name:name.trim().slice(0,60)||shape[0].toUpperCase()+shape.slice(1)+' topper',color,parts:[part]}});
 }
 return <section className="ai-panel" aria-label={mode==='cake'?'AI cake assistant':'Create custom topping'}>
  <div className="ai-heading"><span className="ai-emblem"><Sparkles size={22}/></span><div><h2>{mode==='cake'?'Dream it up':'Make your own topping'}</h2><p>{mode==='cake'?'Your ideas, made into cake.':'Create something that isn’t in the collection.'}</p></div><button className="icon" aria-label="Close assistant" onClick={onClose}><X size={20}/></button></div>
  {mode==='decoration'&&<div className="ai-mode"><button className={!manual?'selected':''} onClick={()=>{setManual(false);onDiscard()}} disabled={pending}><Sparkles size={15}/> Describe with AI</button><button className={manual?'selected':''} onClick={()=>{setManual(true);onDiscard()}} disabled={pending}><Shapes size={15}/> Make a shape</button></div>}
  <div className="ai-feed" ref={feed}>
   {manual?<div className="manual-builder"><label>Pick a shape</label><div className="manual-shapes">{manualShapes.map(s=><button key={s} className={s===shape?'selected':''} onClick={()=>{setShape(s);onDiscard()}}><span className={'manual-icon '+s} style={{background:color}}/>{s}</button>)}</div><label>Give it a name</label><input className="text" value={name} onChange={e=>setName(e.target.value)} placeholder="Golden star" maxLength={60}/><label className="manual-color">Color <input aria-label="Custom topper color" type="color" value={color} onChange={e=>setColor(e.target.value)}/></label><button className="primary wide" onClick={makeManual}><WandSparkles size={18}/> Preview topping</button></div>:<>
    {!messages.length&&<div className="ai-welcome"><p>{mode==='cake'?'Tell me the occasion, colors, look or feeling you want. I can also suggest improvements to your current cake.':'Describe any original topper you can imagine. I’ll build a little 3D version you can move, resize and recolor.'}</p><div className="ai-examples">{examples[mode].map(s=><button key={s} onClick={()=>submit(s)}>{s}<ArrowUp size={14}/></button>)}</div></div>}
    {messages.map((m,i)=><div key={i} className={'chat-message '+m.role}>{m.role==='assistant'&&<Sparkles size={14}/>}<span>{m.text}</span></div>)}
    {pending&&<div className="chat-message assistant" role="status"><LoaderCircle className="spinning" size={18}/> Thinking up something sweet…</div>}
    {error&&<div className="ai-error" role="alert">{error}</div>}
   </>}
   {proposal&&<div className="proposal-card"><div><Check size={18}/><strong>{proposal.action==='design'?proposal.design.name:proposal.decoration.name}</strong></div><p>{proposal.action==='design'?'Your preview is on the cake canvas.':'Your custom topper is previewed on your cake.'}</p><div className="proposal-actions"><button onClick={onDiscard}>Cancel</button><button className="primary" onClick={onApply}><Check size={15}/> {proposal.action==='design'?'Use this cake':'Add topping'}</button></div></div>}
  </div>
  {!manual&&<form className="ai-composer" onSubmit={e=>{e.preventDefault();submit()}}><textarea aria-label={mode==='cake'?'Describe your cake':'Describe your topping'} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={mode==='cake'?'Make me a cake with…':'A little unicorn with a gold horn…'} maxLength={1000} rows={2} disabled={pending}/><button className="primary" type="submit" aria-label="Send idea" disabled={!prompt.trim()||pending}>{pending?<LoaderCircle size={20} className="spinning"/>:<ArrowUp size={21}/>}</button></form>}
  <div className="ai-footer">{manual?'Your shape stays fully editable.':'Your description and current design are sent to Groq when you submit.'}</div>
 </section>
}
