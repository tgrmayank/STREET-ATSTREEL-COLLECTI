/* Phone-scanner link logic. Runs in a normal browser context:
   - Web / PWA: evaluated directly with the PeerJS from npm.
   - Android app: runs inside a hidden WebView (Chromium has WebRTC), talking to React Native by messages. */
export const CORE_SRC = `function(Peer, emit){
  var host = null, linked = [], pending = {}, seq = 0, remote = null, hostName = '';
  function pid(c){ return 'a1street-' + c; }
  function hs(s){ emit({t:'hostState', s:s}); }
  function idleText(){ return linked.length ? 'Phone connected' : 'Waiting for phone to scan'; }
  function startHost(code, name){
    if (host && !host.destroyed) return;
    hostName = name || '';
    hs('Connecting...');
    host = new Peer(pid(code));
    host.on('open', function(){ hs(idleText()); });
    host.on('connection', function(conn){
      conn.on('open', function(){
        linked.push(conn); hs('Phone connected'); emit({t:'hostConn', n:linked.length});
        conn.send({msg:'Connected to ' + hostName, ok:true});
      });
      conn.on('data', function(d){
        if (d && typeof d.code === 'string') { var id = ++seq; pending[id] = conn; emit({t:'scan', id:id, code:d.code.slice(0,80)}); }
      });
      conn.on('close', function(){
        linked = linked.filter(function(x){ return x !== conn; });
        hs(idleText()); emit({t:'hostConn', n:linked.length});
      });
    });
    host.on('disconnected', function(){
      hs('Reconnecting...');
      setTimeout(function(){ if (host && !host.destroyed && host.disconnected) host.reconnect(); }, 3000);
    });
    host.on('error', function(e){
      hs(e.type === 'unavailable-id' ? 'This QR is already open on another device' : 'Link needs internet (' + e.type + ')');
    });
  }
  function stopHost(){
    if (host) { try { host.destroy(); } catch (e) {} }
    host = null; linked = []; pending = {}; hs('Off'); emit({t:'hostConn', n:0});
  }
  function endRemote(){ if (remote) { try { remote.peer.destroy(); } catch (e) {} } remote = null; }
  function connect(code){
    endRemote();
    var peer = new Peer(); remote = {peer:peer, conn:null};
    peer.on('open', function(){
      var conn = peer.connect(pid(code), {reliable:true}); remote.conn = conn;
      conn.on('open', function(){ emit({t:'rState', s:'open'}); });
      conn.on('data', function(d){ emit({t:'rData', d:d}); });
      conn.on('close', function(){ emit({t:'rState', s:'close'}); });
    });
    peer.on('error', function(e){ emit({t:'rState', s:'error', type:e.type}); });
  }
  return { cmd: function(c){
    if (c.t === 'startHost') startHost(c.code, c.name);
    else if (c.t === 'stopHost') stopHost();
    else if (c.t === 'reply') { var cn = pending[c.id]; delete pending[c.id]; if (cn && cn.open) cn.send(c.res); }
    else if (c.t === 'connect') connect(c.code);
    else if (c.t === 'send') { if (remote && remote.conn && remote.conn.open) remote.conn.send({code:c.code}); }
    else if (c.t === 'endRemote') endRemote();
  }};
}`;
