import React,{useEffect,useRef,useState} from 'react';
import {View,Text,TextInput,Pressable,Animated} from 'react-native';
import {Html5Qrcode} from 'html5-qrcode';
import Peer from 'peerjs';
let ac;
export function sound(bad){
  try{ac=ac||new window.AudioContext();ac.resume();(bad?[220,175]:[660,880,1320]).forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.09;o.frequency.value=f;g.gain.setValueAtTime(.15,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.2)})}catch(e){}
}
export function Fade({children}){
  const a=useRef(new Animated.Value(0)).current;
  useEffect(()=>{Animated.timing(a,{toValue:1,duration:350,useNativeDriver:false}).start()},[]);
  return <Animated.View style={{opacity:a,transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[16,0]})}]}}>{children}</Animated.View>;
}
export function Cam({onCode}){
  const cb=useRef(onCode);cb.current=onCode;
  useEffect(()=>{const q=new Html5Qrcode('cam');let last='',at=0;
    const p=q.start({facingMode:'environment'},{fps:10},c=>{if(c!==last||Date.now()-at>2000){last=c;at=Date.now();cb.current(c)}},()=>{}).catch(()=>window.alert('Camera permission needed'));
    return()=>{p.then(()=>q.stop()).catch(()=>{})}},[]);
  return <div id="cam" style={{width:'100%'}}/>;
}
const pid=c=>'a1bill-'+c;
export function Host({code,onCode}){
  const cb=useRef(onCode);cb.current=onCode;
  const [st,setSt]=useState('Connecting...');
  useEffect(()=>{const p=new Peer(pid(code));p.on('open',()=>setSt('Waiting for phone'));p.on('error',()=>setSt('Link needs internet'));
    p.on('connection',c=>{setSt('Phone connected');c.on('data',d=>{if(typeof d==='string')cb.current(d.slice(0,80))})});return()=>p.destroy()},[code]);
  return <Text style={{textAlign:'center'}}>Phone link {code}: {st}</Text>;
}
export function Remote({onBack}){
  const [code,setCode]=useState(''),[st,setSt]=useState(''),ref=useRef({});
  useEffect(()=>()=>ref.current.p?.destroy(),[]);
  const link=()=>{ref.current.p?.destroy();const p=new Peer();ref.current={p};setSt('Connecting...');
    p.on('open',()=>{const c=p.connect(pid(code.trim().toUpperCase()));c.on('open',()=>{ref.current.c=c;setSt('Connected')})});p.on('error',()=>setSt('Could not connect. Check code and internet.'))};
  const btn=(t,f)=><Pressable onPress={f} style={{backgroundColor:'#ff8a00',padding:12,borderRadius:8,marginVertical:4}}><Text style={{color:'#fff',textAlign:'center'}}>{t}</Text></Pressable>;
  return <View style={{padding:16}}><Text>Code from main device</Text><TextInput value={code} onChangeText={setCode} style={{borderWidth:1,padding:10}}/>{btn('Connect',link)}<Text>{st}</Text>
    {st==='Connected'&&<Cam onCode={c=>{ref.current.c.send(c);sound()}}/>}{btn('Back',onBack)}</View>;
}
export const cap=m=>m?m[0].toUpperCase()+m.slice(1):m;
export const oldData=()=>new Promise(res=>{try{const q=indexedDB.open('a1billing',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('db');g.onsuccess=()=>res(g.result);g.onerror=()=>res(null)};q.onerror=()=>res(null)}catch(e){res(null)}});
export function backup(db){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='a1-backup-'+Date.now()+'.json';a.click()}
export function restore(done){const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const d=JSON.parse(await i.files[0].text());if(!['products','customers','bills','payments'].every(k=>Array.isArray(d[k]))||!d.settings)throw 0;window.confirm('Replace all data?')&&done(d)}catch(e){window.alert('Not a valid backup file')}};i.click()}
export const whatsapp=(phone,text)=>window.open(`https://wa.me/${phone?'91'+phone:''}?text=${encodeURIComponent(text)}`,'_blank');
export function Install(){
  const [e,set]=useState(null);
  useEffect(()=>{const h=x=>{x.preventDefault();set(x)};window.addEventListener('beforeinstallprompt',h);return()=>window.removeEventListener('beforeinstallprompt',h)},[]);
  return e?<Pressable onPress={()=>{e.prompt();set(null)}} style={{backgroundColor:'#ff8a00',padding:10}}><Text style={{textAlign:'center',color:'#fff'}}>Install app</Text></Pressable>:null;
}
