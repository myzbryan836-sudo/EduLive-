const socket = io();
let stream, peer;

async function register(){
 await fetch("/register",{method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({email:email.value,password:password.value})});
 location.href="login.html";
}

async function login(){
 const res = await fetch("/login",{method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify({email:email.value,password:password.value})});
 const data = await res.json();
 if(data.role==="admin") location.href="admin.html";
 else location.href="classroom.html";
}

async function join(){
 const room = document.getElementById("room").value;
 socket.emit("join-room",room);
 stream = await navigator.mediaDevices.getUserMedia({video:true,audio:true});
 document.getElementById("video").srcObject = stream;
 peer = new RTCPeerConnection();
 stream.getTracks().forEach(t=>peer.addTrack(t,stream));
 peer.onicecandidate = e=>{if(e.candidate) socket.emit("signal",{candidate:e.candidate});};
 socket.on("signal",async data=>{
  if(data.sdp){
   await peer.setRemoteDescription(new RTCSessionDescription(data.sdp));
   if(data.sdp.type==="offer"){
    const ans=await peer.createAnswer();
    await peer.setLocalDescription(ans);
    socket.emit("signal",{sdp:peer.localDescription});
   }
  }
  if(data.candidate) await peer.addIceCandidate(data.candidate);
 });
 const offer=await peer.createOffer();
 await peer.setLocalDescription(offer);
 socket.emit("signal",{sdp:peer.localDescription});
}
