import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,Pressable,ScrollView,Image,Platform,Alert,SafeAreaView,StatusBar} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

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

export default function App(){
  const [db,setDb]=useState(null),[auth,setAuth]=useState(false),[tab,setTab]=useState('Home');
  const [pw,setPw]=useState(''),[cart,setCart]=useState({}),[q,setQ]=useState(''),[f,setF]=useState({}),[bill,setBill]=useState(null);
  useEffect(()=>{setup();AsyncStorage.getItem('a1db').then(v=>{const d=v?JSON.parse(v):{};setDb({...DEF,...d,settings:{...DEF.settings,...d.settings}})})},[]);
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
  if(!auth)return <SafeAreaView style={[s.app,{justifyContent:'center',padding:24}]}>
    <Image source={require('./assets/icon.png')} style={s.logo}/><Text style={s.h}>{S.name}</Text>
    <Field label="Password" secureTextEntry value={pw} onChangeText={setPw} onSubmitEditing={login}/><Btn t="Login" onPress={login}/>
  </SafeAreaView>;

  const live=db.bills.filter(b=>!b.void);
  const due=c=>live.filter(b=>b.method==='Credit'&&b.custId===c.id).reduce((a,b)=>a+b.total,0)-db.payments.filter(p=>p.custId===c.id).reduce((a,p)=>a+p.amount,0);
  const items=Object.entries(cart).map(([id,qty])=>({...db.products.find(p=>p.id===id),qty})).filter(i=>i.name);
  const total=items.reduce((a,i)=>a+i.price*i.qty,0);
  const add=(p,n=1)=>{const x=(cart[p.id]||0)+n;if(x>p.stock)return notify('Out of stock',p.name);const c={...cart,[p.id]:x};if(x<1)delete c[p.id];setCart(c)};
  const found=db.products.filter(p=>(p.name+' '+p.barcode).toLowerCase().includes(q.toLowerCase()));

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
    const p={id:f.id||uid(),name:f.name,price:+f.price,cost:+f.cost||0,stock:+f.stock||0,barcode:f.barcode||uid().toUpperCase()};
    save({...db,products:f.id?db.products.map(x=>x.id===p.id?p:x):[p,...db.products]});setF({});notify(f.id?'Product updated':'Product added',p.name);
  };
  const today=live.filter(b=>new Date(b.at).toDateString()===new Date().toDateString());

  let body;
  if(tab==='Home')body=<>
    <Row a={'Today '+money(today.reduce((a,b)=>a+b.total,0))} b={today.length+' bill(s) · Udhaar '+money(db.customers.reduce((a,c)=>a+Math.max(0,due(c)),0))}/>
    <TextInput style={s.inp} placeholder="Search product or barcode" value={q} onChangeText={setQ} onSubmitEditing={()=>{const p=db.products.find(x=>x.barcode===q);if(p){add(p);setQ('')}}}/>
    {found.map(p=><Row key={p.id} a={p.name} b={money(p.price)+' · stock '+p.stock}>{cart[p.id]?<><Btn t="−" light onPress={()=>add(p,-1)}/><Text style={s.b}> {cart[p.id]} </Text></>:null}<Btn t="+" onPress={()=>add(p)}/></Row>)}
    {!db.products.length&&<Btn t="Add your first product" onPress={()=>go('Products')}/>}
    {items.length>0&&<Card><Text style={s.h}>Total {money(total)}</Text>
      <Field label="Customer name" value={f.cname||''} onChangeText={set('cname')}/><Field label="Mobile" keyboardType="numeric" value={f.phone||''} onChangeText={set('phone')}/>
      {['Cash','Online','Credit'].map(m=><Btn key={m} t={m==='Credit'?'Credit (Udhaar)':m} onPress={()=>checkout(m)}/>)}</Card>}
  </>;
  if(tab==='Done'&&bill)body=<Card><Text style={s.h}>{S.name}</Text><Text style={s.mut}>{S.address}{'\n'}{S.phone}{'\n'}{new Date(bill.at).toLocaleString('en-IN')}</Text>
    {bill.items.map((i,n)=><Text key={n}>{i.name} × {i.qty} = {money(i.price*i.qty)}</Text>)}
    <Text style={s.h}>{money(bill.total)} · {bill.method}</Text>{bill.method==='Online'&&S.upi?<Text style={s.b}>UPI: {S.upi}</Text>:null}<Text>{S.footer}</Text><Btn t="New bill" onPress={()=>go('Home')}/></Card>;
  if(tab==='Products')body=<>
    <Card>{[['name','Name'],['price','Selling price'],['cost','Cost price'],['stock','Stock'],['barcode','Barcode']].map(([k,l])=><Field key={k} label={l} value={String(f[k]??'')} onChangeText={set(k)} keyboardType={['price','cost','stock'].includes(k)?'numeric':'default'}/>)}<Btn t={f.id?'Update':'Add product'} onPress={saveProduct}/></Card>
    {db.products.map(p=><Row key={p.id} a={p.name} b={money(p.price)+' · stock '+p.stock}><Btn t="Edit" light onPress={()=>setF(p)}/><Btn t="✕" light onPress={()=>ask('Delete '+p.name+'?',()=>{save({...db,products:db.products.filter(x=>x.id!==p.id)});notify('Product deleted',p.name)})}/></Row>)}
  </>;
  if(tab==='Accounts')body=<>
    <Row a={'Sales '+money(live.reduce((a,b)=>a+b.total,0))} b={'Profit '+money(live.reduce((a,b)=>a+b.total-b.items.reduce((x,i)=>x+i.cost*i.qty,0),0))}/>
    <Text style={s.h}>Udhaar</Text>
    {db.customers.map(c=><Card key={c.id}><Text style={s.b}>{c.name} · {c.phone}</Text><Text style={s.mut}>Due {money(due(c))}</Text>{due(c)>0&&<><Field label="Amount received" keyboardType="numeric" value={f[c.id]||''} onChangeText={set(c.id)}/><Btn t="Save payment" onPress={()=>{const a=+f[c.id];if(!(a>0))return;save({...db,payments:[...db.payments,{id:uid(),custId:c.id,amount:a,at:Date.now()}]});setF({});notify('Payment received',c.name+' '+money(a))}}/></>}</Card>)}
    <Text style={s.h}>Bills</Text>
    {db.bills.map(b=><Row key={b.id} a={money(b.total)+' · '+b.method+(b.void?' (void)':'')} b={new Date(b.at).toLocaleString('en-IN')}><Btn t="View" light onPress={()=>{setBill(b);setTab('Done')}}/>{!b.void&&<Btn t="Void" light onPress={()=>ask('Cancel this bill?',()=>{save({...db,bills:db.bills.map(x=>x.id===b.id?{...x,void:true}:x)});notify('Bill cancelled',money(b.total))})}/>}</Row>)}
  </>;
  if(tab==='Settings'){const v={...S,...f};body=<Card>{[['name','Shop name'],['address','Address'],['phone','Phone'],['upi','UPI ID'],['footer','Bill footer'],['password','Password']].map(([k,l])=><Field key={k} label={l} secureTextEntry={k==='password'} value={v[k]} onChangeText={set(k)}/>)}
    <Btn t="Save" onPress={()=>{if(!v.password)return;save({...db,settings:v});setF({});notify('Settings saved',v.name)}}/><Btn t="Logout" light onPress={()=>{setAuth(false);setTab('Home')}}/></Card>}

  return <SafeAreaView style={s.app}>
    <Text style={s.top}>{S.name}</Text>
    <ScrollView contentContainerStyle={{padding:12}} keyboardShouldPersistTaps="handled">{body}</ScrollView>
    <View style={s.row}>{['Home','Products','Accounts','Settings'].map(t=><View key={t} style={{flex:1}}><Btn t={t} light on={tab===t} onPress={()=>go(t)}/></View>)}</View>
  </SafeAreaView>;
}
const s={app:{flex:1,backgroundColor:'#f5f6f8',paddingTop:StatusBar.currentHeight||0,width:'100%',maxWidth:640,alignSelf:'center'},
top:{backgroundColor:'#06264a',color:'#fff',fontSize:18,fontWeight:'700',padding:14},h:{fontSize:20,fontWeight:'700',marginVertical:8},b:{fontWeight:'700'},mut:{color:'#667'},
card:{backgroundColor:'#fff',borderRadius:12,padding:12,marginBottom:10},row:{flexDirection:'row',alignItems:'center'},
inp:{borderWidth:1,borderColor:'#ccd',borderRadius:8,padding:10,marginVertical:6,backgroundColor:'#fff'},
btn:{backgroundColor:'#ff8a00',borderRadius:8,paddingVertical:10,paddingHorizontal:12,margin:3,alignItems:'center'},light:{backgroundColor:'#eef0f4'},on:{backgroundColor:'#06264a'},bt:{color:'#fff',fontWeight:'700'},
logo:{width:110,height:110,alignSelf:'center'}};
