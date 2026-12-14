import React,{useEffect,useRef} from 'react';
import {Modal,View,Text,Pressable,Platform,Image} from 'react-native';
import JsBarcode from 'jsbarcode';
import {Cam} from './web';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import qrcode from 'qrcode-generator';

const web=Platform.OS==='web';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
export const qrUrl=t=>{const q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(t)));q.make();return q.createDataURL(6,8)};
export const upiLink=(S,amt)=>`upi://pay?pa=${encodeURIComponent(S.upi)}&pn=${encodeURIComponent(S.name)}&am=${amt}&cu=INR`;
export const QR=({text})=><Image source={{uri:qrUrl(text)}} style={{width:220,height:220,alignSelf:'center'}}/>;
export async function pickImage(){
  const r=await ImagePicker.launchImageLibraryAsync({base64:true,quality:0.3,allowsEditing:true,aspect:[1,1]});
  if(r.canceled)return null;const a=r.assets[0];return a.base64?'data:image/jpeg;base64,'+a.base64:a.uri;
}
async function printHtml(body){
  const html=`<html><body style="font-family:monospace;margin:0;padding:4px">${body}</body></html>`;
  if(!web)return Print.printAsync({html});
  const w=window.open('','_blank');if(!w)return window.alert('Allow pop-ups to print');
  w.document.write(html);w.document.close();setTimeout(()=>w.print(),300);
}
const lines=(S,b)=>[S.name,S.address,S.phone,new Date(b.at).toLocaleString('en-IN'),'-'.repeat(32),...b.items.map(i=>`${i.name} x${i.qty} = Rs ${i.price*i.qty}`),'-'.repeat(32),`TOTAL Rs ${b.total} (${b.method})`,S.footer];
export const printBill=(S,b)=>printHtml(`<div style="width:54mm;font-size:12px;text-align:center">${S.logo?`<img src="${S.logo}" width="60"><br>`:''}${lines(S,b).map(esc).join('<br>')}${b.method==='Online'&&S.upi?`<br><img src="${qrUrl(upiLink(S,b.total))}" width="150">`:''}</div>`);
export const printLabel=p=>{const c=document.createElement('canvas');JsBarcode(c,p.barcode,{format:'CODE128',height:50,fontSize:14});return printHtml(`<div style="width:48mm;text-align:center;font-size:11px">${esc(p.name)}<br>Rs ${p.price}<br><img src="${c.toDataURL()}" style="width:100%"></div>`)};
let ch;
export async function btPrint(S,b){
  try{
    if(!ch){
      const ids=['000018f0-0000-1000-8000-00805f9b34fb','0000ff00-0000-1000-8000-00805f9b34fb','49535343-fe7d-4ae5-8fa9-9fafd205e455','e7810a71-73ae-499d-8c15-faa9aef0c3f2'];
      const d=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:ids});
      d.addEventListener('gattserverdisconnected',()=>ch=null);
      const g=await d.gatt.connect();
      for(const s of await g.getPrimaryServices())for(const c of await s.getCharacteristics())if(!ch&&(c.properties.write||c.properties.writeWithoutResponse))ch=c;
    }
    const data=new TextEncoder().encode('\x1b@'+lines(S,b).join('\n')+'\n\n\n');
    for(let i=0;i<data.length;i+=100)await ch.writeValue(data.slice(i,i+100));
  }catch(e){ch=null;window.alert('Bluetooth print failed: '+e.message)}
}
export function Scanner({onCode,onClose}){
  return <Modal onRequestClose={onClose}><View style={{flex:1,justifyContent:'center'}}><Cam onCode={onCode}/>
    <Pressable onPress={onClose} style={{padding:20,backgroundColor:'#ff8a00'}}><Text style={{textAlign:'center',color:'#fff'}}>Close scanner</Text></Pressable></View></Modal>;
}
