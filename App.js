import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,Pressable,ScrollView,Image,Platform,Alert,SafeAreaView,StatusBar} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import {Scanner,QR,upiLink,pickImage,printBill,printLabel,btPrint} from './extras';

import {sound,Fade,Host,Remote,cap,oldData,backup,restore,whatsapp,Install} from './web';

const web=Platform.OS==='web';
if(!web)Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowAlert:true,shouldPlaySound:true,shouldSetBadge:false})});
async function setup(){
  if(web){
    if(!document.querySelector('link[rel=manifest]')){const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.appendChild(l)}
    navigator.serviceWorker?.register('sw.js').catch(()=>{});
  }else{
    await Notifications.setNotificationChannelAsync('default',{name:'A1 Billing',importance:Notifications.AndroidImportance.HIGH});
    await Notifications.requestPermissionsAsync();
  }
}
async function notify(title,body){
  sound(/fail|wrong|out of|not found|empty|needed|missing/i.test(title));
  try{
    if(!web)return await Notifications.scheduleNotificationAsync({content:{title,body},trigger:null});
    if(window.Notification?.permission==='granted'){const r=await navigator.serviceWorker.getRegistration();r?r.showNotification(title,{body,icon:'icon-192.png'}):new Notification(title,{body})}
  }catch(e){}
}
const ask=(msg,yes)=>web?window.confirm(msg)&&yes():Alert.alert('Confirm',msg,[{text:'No'},{text:'Yes',onPress:yes}]);
const money=n=>'₹'+(Math.round((+n||0)*100)/100).toLocaleString('en-IN');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const DEF={settings:{name:'A1 Street Collection',address:'Near Nigam Road, Opp. Divyans Bakery, Selaqui',phone:'7060806972 / 7983003912',upi:'',password:'admin@12300',footer:'Thank you! Visit again.'},products:[],bills:[],customers:[],payments:[]};

const Btn=({t,onPress,light,on})=><Pressable onPress={onPress} style={[s.btn,light&&s.light,on&&s.on]}><Text style={[s.bt,light&&!on&&{color:'#06264a'}]}>{t}</Text></Pressable>;
const Field=({label,...p})=><View><Text style={s.mut}>{label}</Text><TextInput style={s.inp} {...p}/></View>;
const Card=({children})=><View style={s.card}>{children}</View>;
const Row=({a,b,children})=><Card><View style={s.row}><View style={{flex:1}}><Text style={s.b}>{a}</Text><Text style={s.mut}>{b}</Text></View>{children}</View></Card>;

const fix=d=>({...DEF,...d,settings:{...DEF.settings,...d.settings},bills:(d.bills||[]).map(b=>({...b,method:cap(b.method)})).sort((a,b)=>b.at-a.at)});

export default function App(){
  const [db,setDb]=useState(null),[auth,setAuth]=useState(false),[tab,setTab]=useState('Home');
  const [pw,setPw]=useState(''),[cart,setCart]=useState({}),[q,setQ]=useState(''),[f,setF]=useState({}),[bill,setBill]=useState(null);
  const [remote,setRemote]=useState(false),[scan,setScan]=useState(false),[cat,setCat]=useState('All');
  useEffect(()=>{setup();AsyncStorage.getItem('a1db').then(async v=>setDb(fix(v?JSON.parse(v):await oldData()||{})))},[]);
  if(!db)return null;
  const S=db.settings;
  const save=d=>{setDb(d);AsyncStorage.setItem('a1db',JSON.stringify(d)).catch(()=>notify('Save failed','Storage may be full'))};
  const go=t=>{setTab(t);setF({});setQ('')};
  const set=k=>v=>setF(x=>({...x,[k]:v}));
  const login=()=>{
    if(web)window.Notification?.requestPermission();
    if(pw!==S.password)return notify('Login failed','Wrong password'),web?window.alert('Wrong password'):Alert.alert('Wrong password');
    setAuth(true);setPw('');notify('Welcome',S.name);
  };
  if(remote)return <SafeAreaView style={s.app}><Remote onBack={()=>setRemote(false)}/></SafeAreaView>;
  if(!auth)return <SafeAreaView style={[s.app,{justifyContent:'center',padding:24}]}>
    <Image source={S.logo?{uri:S.logo}:require('./assets/icon.png')} style={s.logo}/><Text style={s.h}>{S.name}</Text>
    <Field label="Password" secureTextEntry value={pw} onChangeText={setPw} onSubmitEditing={login}/><Btn t="Login" onPress={login}/><Btn t="Use this phone as scanner" light onPress={()=>setRemote(true)}/><Install/>
  </SafeAreaView>;

  const live=db.bills.filter(b=>!b.void);
  const due=c=>live.filter(b=>b.method==='Credit'&&b.custId===c.id).reduce((a,b)=>a+b.total,0)-db.payments.filter(p=>p.custId===c.id).reduce((a,p)=>a+p.amount,0);
  const items=Object.entries(cart).map(([id,qty])=>({...db.products.find(p=>p.id===id),qty})).filter(i=>i.name);
  const total=items.reduce((a,i)=>a+i.price*i.qty,0);
  const add=(p,n=1)=>{const x=(cart[p.id]||0)+n;if(x>p.stock)return notify('Out of stock',p.name);const c={...cart,[p.id]:x};if(x<1)delete c[p.id];setCart(c)};
  const cats=['All',...new Set(db.products.map(p=>p.category).filter(Boolean))];
  const onCode=c=>{setScan(false);const p=db.products.find(x=>x.barcode.toLowerCase()===c.toLowerCase());p?(add(p),notify('Scanned',p.name)):notify('Not found',c)};
  const Pic=({uri})=>uri?<Image source={{uri}} style={{width:44,height:44,borderRadius:8,marginRight:8}}/>:null;
  const found=db.products.filter(p=>(cat==='All'||p.category===cat)&&(p.name+' '+p.barcode).toLowerCase().includes(q.toLowerCase()));

  const checkout=method=>{
    if(!items.length)return notify('Bill empty','Add items first');
    let {customers}=db,cust;
    if(f.phone||method==='Credit'){
      if(!/^\d{10}$/.test(f.phone||'')||!f.cname)return notify('Customer needed','Name and 10 digit mobile'),web&&window.alert('Enter name and 10 digit mobile');
      cust=customers.find(c=>c.phone===f.phone);
      if(!cust){cust={id:uid(),name:f.cname,phone:f.phone};customers=[...customers,cust]}
    }
    const b={id:uid(),at:Date.now(),method,total,custId:cust?.id,items:items.map(({name,price,cost,qty})=>({name,price,cost,qty}))};
    const products=db.products.map(p=>cart[p.id]?{...p,stock:p.stock-cart[p.id]}:p);
    save({...db,customers,products,bills:[b,...db.bills]});setCart({});setF({});setBill(b);setTab('Done');
    notify('Bill generated',money(total)+' · '+method);
    products.filter(p=>cart[p.id]&&p.stock<=3).forEach(p=>notify('Low stock',p.name+': '+p.stock+' left'));
  };
  const saveProduct=()=>{
    if(!f.name||!(+f.price>0))return notify('Missing details','Name and price required');
    const p={id:f.id||uid(),name:f.name,price:+f.price,cost:+f.cost||0,stock:+f.stock||0,barcode:f.barcode||uid().toUpperCase(),category:f.category||'',img:f.img||''};
    save({...db,products:f.id?db.products.map(x=>x.id===p.id?p:x):[p,...db.products]});setF({});notify(f.id?'Product updated':'Product added',p.name);
  };
  const today=live.filter(b=>new Date(b.at).toDateString()===new Date().toDateString());

  let body;
  if(tab==='Home')body=<>
    <Row a={'Today '+money(today.reduce((a,b)=>a+b.total,0))} b={today.length+' bill(s) · Udhaar '+money(db.customers.reduce((a,c)=>a+Math.max(0,due(c)),0))}/>
    <TextInput style={s.inp} placeholder="Search product or barcode" value={q} onChangeText={setQ} onSubmitEditing={()=>{const p=db.products.find(x=>x.barcode===q);if(p){add(p);setQ('')}}}/>
    <Btn t="Scan barcode" onPress={()=>setScan(true)}/>
    <View style={[s.row,{flexWrap:'wrap'}]}>{cats.map(c=><Btn key={c} t={c} light on={cat===c} onPress={()=>setCat(c)}/>)}</View>
    {found.map(p=><Row key={p.id} a={p.name} b={money(p.price)+' · stock '+p.stock}><Pic uri={p.img}/>{cart[p.id]?<><Btn t="−" light onPress={()=>add(p,-1)}/><Text style={s.b}> {cart[p.id]} </Text></>:null}<Btn t="+" onPress={()=>add(p)}/></Row>)}
    {!db.products.length&&<Btn t="Add your first product" onPress={()=>go('Products')}/>}
    {items.length>0&&<Card><Text style={s.h}>Total {money(total)}</Text>
      <Field label="Customer name" value={f.cname||''} onChangeText={set('cname')}/><Field label="Mobile" keyboardType="numeric" value={f.phone||''} onChangeText={set('phone')}/>
      {['Cash','Online','Credit'].map(m=><Btn key={m} t={m==='Credit'?'Credit (Udhaar)':m} onPress={()=>checkout(m)}/>)}</Card>}
  </>;
  if(tab==='Done'&&bill)body=<Card><Text style={s.h}>{S.name}</Text><Text style={s.mut}>{S.address}{'\n'}{S.phone}{'\n'}{new Date(bill.at).toLocaleString('en-IN')}</Text>
    {bill.items.map((i,n)=><Text key={n}>{i.name} × {i.qty} = {money(i.price*i.qty)}</Text>)}
    <Text style={s.h}>{money(bill.total)} · {bill.method}</Text>{bill.method==='Online'&&S.upi?<View><QR text={upiLink(S,bill.total)}/><Text style={s.b}>UPI: {S.upi}</Text></View>:null}<Text>{S.footer}</Text><Btn t="Print" onPress={()=>printBill(S,bill)}/>{web&&navigator.bluetooth?<Btn t="Bluetooth print" onPress={()=>btPrint(S,bill)}/>:null}<Btn t="WhatsApp bill" onPress={()=>whatsapp(db.customers.find(c=>c.id===bill.custId)?.phone,S.name+'\n'+bill.items.map(i=>i.name+' x'+i.qty).join('\n')+'\nTotal '+money(bill.total))}/><Btn t="New bill" onPress={()=>go('Home')}/></Card>;
  if(tab==='Products')body=<>
    <Card>{[['name','Name'],['price','Selling price'],['cost','Cost price'],['stock','Stock'],['barcode','Barcode'],['category','Category']].map(([k,l])=><Field key={k} label={l} value={String(f[k]??'')} onChangeText={set(k)} keyboardType={['price','cost','stock'].includes(k)?'numeric':'default'}/>)}<Pic uri={f.img}/><Btn t="Product photo" light onPress={async()=>{const i=await pickImage();i&&set('img')(i)}}/><Btn t={f.id?'Update':'Add product'} onPress={saveProduct}/></Card>
    {db.products.map(p=><Row key={p.id} a={p.name} b={money(p.price)+' · stock '+p.stock}><Btn t="Label" light onPress={()=>printLabel(p)}/><Btn t="Edit" light onPress={()=>setF(p)}/><Btn t="✕" light onPress={()=>ask('Delete '+p.name+'?',()=>{save({...db,products:db.products.filter(x=>x.id!==p.id)});notify('Product deleted',p.name)})}/></Row>)}
  </>;
  if(tab==='Accounts')body=<>
    <Row a={'Sales '+money(live.reduce((a,b)=>a+b.total,0))} b={'Profit '+money(live.reduce((a,b)=>a+b.total-b.items.reduce((x,i)=>x+i.cost*i.qty,0),0))}/>
    <Text style={s.h}>Udhaar</Text>
    {db.customers.map(c=><Card key={c.id}><Text style={s.b}>{c.name} · {c.phone}</Text><Text style={s.mut}>Due {money(due(c))}</Text>{due(c)>0&&<Btn t="WhatsApp reminder" light onPress={()=>whatsapp(c.phone,`Hello ${c.name}, your pending amount at ${S.name} is ${money(due(c))}.`)}/>}{due(c)>0&&<><Field label="Amount received" keyboardType="numeric" value={f[c.id]||''} onChangeText={set(c.id)}/><Btn t="Save payment" onPress={()=>{const a=+f[c.id];if(!(a>0))return;save({...db,payments:[...db.payments,{id:uid(),custId:c.id,amount:a,at:Date.now()}]});setF({});notify('Payment received',c.name+' '+money(a))}}/></>}</Card>)}
    <Text style={s.h}>Bills</Text>
    {db.bills.map(b=><Row key={b.id} a={money(b.total)+' · '+b.method+(b.void?' (void)':'')} b={new Date(b.at).toLocaleString('en-IN')}><Btn t="View" light onPress={()=>{setBill(b);setTab('Done')}}/>{!b.void&&<Btn t="Void" light onPress={()=>ask('Cancel this bill?',()=>{save({...db,bills:db.bills.map(x=>x.id===b.id?{...x,void:true}:x)});notify('Bill cancelled',money(b.total))})}/>}</Row>)}
  </>;
  if(tab==='Settings'){const v={...S,...f};body=<Card>{[['name','Shop name'],['address','Address'],['phone','Phone'],['upi','UPI ID'],['footer','Bill footer'],['password','New password']].map(([k,l])=><Field key={k} label={l} secureTextEntry={k==='password'} value={v[k]} onChangeText={set(k)}/>)}
    <Btn t="Save" onPress={()=>{if(!v.password)return;save({...db,settings:v});setF({});notify('Settings saved',v.name)}}/><Pic uri={v.logo}/><Btn t="Change logo" light onPress={async()=>{const i=await pickImage();i&&set('logo')(i)}}/><Btn t="Save backup" light onPress={()=>backup(db)}/><Btn t="Restore backup" light onPress={()=>restore(d=>{save(fix(d));notify('Backup restored','')})}/><Btn t={S.linkOn?'Phone link off':'Phone link on'} light onPress={()=>save({...db,settings:{...S,linkOn:!S.linkOn,linkCode:S.linkCode||uid().toUpperCase()}})}/><Btn t="Privacy" light onPress={()=>go('Privacy')}/><Btn t="Logout" light onPress={()=>{setAuth(false);setTab('Home')}}/></Card>}

  if(tab==='Privacy')body=<Card><Text style={s.h}>Privacy</Text><Text>All shop data stays on this device. Nothing is sent to any server. Uninstalling the app or clearing browser data deletes it.</Text></Card>;
  if(!body)body=<Card><Image source={require('./assets/icon.png')} style={s.logo}/><Text style={s.h}>404 - Page not found</Text><Btn t="Go to Home" onPress={()=>go('Home')}/></Card>;

  return <SafeAreaView style={s.app}>
    {scan&&<Scanner onCode={onCode} onClose={()=>setScan(false)}/>}
    <Text style={s.top}>{S.name}</Text>
    <ScrollView contentContainerStyle={{padding:12}} keyboardShouldPersistTaps="handled"><Fade key={tab}>{body}</Fade></ScrollView>
    {S.linkOn&&S.linkCode?<Host code={S.linkCode} onCode={onCode}/>:null}
    <View style={s.row}>{['Home','Products','Accounts','Settings'].map(t=><View key={t} style={{flex:1}}><Btn t={t} light on={tab===t} onPress={()=>go(t)}/></View>)}</View>
  </SafeAreaView>;
}
const s={app:{flex:1,backgroundColor:'#f5f6f8',paddingTop:StatusBar.currentHeight||0,width:'100%',maxWidth:640,alignSelf:'center'},
top:{backgroundColor:'#06264a',color:'#fff',fontSize:18,fontWeight:'700',padding:14},h:{fontSize:20,fontWeight:'700',marginVertical:8},b:{fontWeight:'700'},mut:{color:'#667'},
card:{backgroundColor:'#fff',borderRadius:12,padding:12,marginBottom:10},row:{flexDirection:'row',alignItems:'center'},
inp:{borderWidth:1,borderColor:'#ccd',borderRadius:8,padding:10,marginVertical:6,backgroundColor:'#fff'},
btn:{backgroundColor:'#ff8a00',borderRadius:8,paddingVertical:10,paddingHorizontal:12,margin:3,alignItems:'center'},light:{backgroundColor:'#eef0f4'},on:{backgroundColor:'#06264a'},bt:{color:'#fff',fontWeight:'700'},
logo:{width:110,height:110,alignSelf:'center'}};
