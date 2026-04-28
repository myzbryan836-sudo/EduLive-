/* global io */

function $(id) {
  return document.getElementById(id);
}

function showError(message) {
  const el = $("error");
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
}

async function jsonFetch(path, options) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options && options.headers ? options.headers : {}) },
    ...options,
  });

  if (res.status === 204) return null;
  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const body = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = isJson && body && body.error ? body.error : typeof body === "string" ? body : "Erreur";
    throw new Error(msg);
  }
  return body;
}

// ---------- Auth ----------
async function register() {
  showError("");
  try {
    await jsonFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: $("email").value, password: $("password").value }),
    });
    window.location.href = "/classroom.html";
  } catch (e) {
    showError(e.message);
  }
}

async function login() {
  showError("");
  try {
    const data = await jsonFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("email").value, password: $("password").value }),
    });

    window.location.href = data.role === "admin" ? "/admin.html" : "/classroom.html";
  } catch (e) {
    showError(e.message);
  }
}

async function logout() {
  try {
    await jsonFetch("/api/auth/logout", { method: "POST" });
  } catch {
    // noop
  }
  window.location.href = "/index.html";
}

async function loadAdminUsers() {
  showError("");
  const list = $("users");
  if (!list) return;
  list.innerHTML = "";

  try {
    const users = await jsonFetch("/api/admin/users", { method: "GET" });
    users.forEach((u) => {
      const li = document.createElement("li");
      li.textContent = `${u.email} (${u.role})`;
      list.appendChild(li);
    });
  } catch (e) {
    showError(e.message);
  }
}

// ---------- Classroom / WebRTC ----------
let socket = null;
let localStream = null;
let currentRoom = null;
/** @type {Map<string, RTCPeerConnection>} */
const peers = new Map();

function setStatus(message) {
  const el = $("status");
  if (!el) return;
  el.textContent = message;
}

function ensureSocket() {
  if (socket) return socket;
  socket = io({ withCredentials: true });
  bindSocketHandlers(socket);
  return socket;
}

function createPeerConnection(peerId) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
  });

  if (localStream) {
    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
  }

  pc.onicecandidate = (e) => {
    if (!e.candidate) return;
    ensureSocket().emit("signal", { room: currentRoom, to: peerId, candidate: e.candidate });
  };

  pc.ontrack = (e) => {
    attachRemoteStream(peerId, e.streams[0]);
  };

  return pc;
}

function attachRemoteStream(peerId, stream) {
  const container = $("remoteVideos");
  if (!container) return;

  let tile = document.querySelector(`[data-peer="${peerId}"]`);
  let video;
  if (!tile) {
    tile = document.createElement("div");
    tile.className = "videoTile";
    tile.dataset.peer = peerId;

    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = `Participant ${peerId.slice(0, 6)}`;

    video = document.createElement("video");
    video.autoplay = true;
    video.playsInline = true;

    tile.appendChild(badge);
    tile.appendChild(video);
    container.appendChild(tile);
  } else {
    video = tile.querySelector("video");
  }

  if (video && video.srcObject !== stream) {
    video.srcObject = stream;
  }
}

function removeRemote(peerId) {
  const tile = document.querySelector(`[data-peer="${peerId}"]`);
  if (tile) tile.remove();
}

async function startLocalMedia() {
  if (localStream) return localStream;
  localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  const localVideo = $("localVideo");
  if (localVideo) localVideo.srcObject = localStream;
  return localStream;
}

async function joinRoom() {
  showError("");
  const room = $("room") ? $("room").value.trim() : "";
  if (!room) return showError("Choisis un nom de salle.");

  try {
    await startLocalMedia();
    ensureSocket().emit("join-room", { room });
    currentRoom = room;
    setStatus(`Connecté à la salle: ${room}`);
  } catch (e) {
    showError(e.message);
  }
}

async function leaveRoom() {
  showError("");
  if (!socket || !currentRoom) {
    setStatus("");
    return;
  }

  socket.emit("leave-room", { room: currentRoom });

  peers.forEach((pc, peerId) => {
    try {
      pc.close();
    } catch {
      // noop
    }
    removeRemote(peerId);
  });
  peers.clear();

  currentRoom = null;
  setStatus("Déconnecté.");
}

function bindSocketHandlers(s) {
  s.on("room-peers", async ({ peers: peerIds }) => {
    // Je viens de rejoindre: je crée une connexion vers chaque membre existant.
    for (const peerId of peerIds) {
      if (peers.has(peerId)) continue;
      const pc = createPeerConnection(peerId);
      peers.set(peerId, pc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      s.emit("signal", { room: currentRoom, to: peerId, sdp: pc.localDescription });
    }
  });

  s.on("peer-joined", async ({ peerId }) => {
    // Un nouveau arrive: on attend son offer (plus stable que faire offer des deux côtés).
    setStatus(`Nouveau participant: ${peerId.slice(0, 6)}`);
  });

  s.on("peer-left", ({ peerId }) => {
    const pc = peers.get(peerId);
    if (pc) pc.close();
    peers.delete(peerId);
    removeRemote(peerId);
  });

  s.on("signal", async ({ from, sdp, candidate }) => {
    if (!from) return;

    let pc = peers.get(from);
    if (!pc) {
      pc = createPeerConnection(from);
      peers.set(from, pc);
    }

    if (sdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      if (sdp.type === "offer") {
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        s.emit("signal", { room: currentRoom, to: from, sdp: pc.localDescription });
      }
    }

    if (candidate) {
      try {
        await pc.addIceCandidate(candidate);
      } catch {
        // ignore (races)
      }
    }
  });

  s.on("connect_error", (err) => {
    showError(err && err.message ? err.message : "Erreur Socket.IO");
  });
}

// Expose functions to HTML
window.register = register;
window.login = login;
window.logout = logout;
window.loadAdminUsers = loadAdminUsers;
window.joinRoom = joinRoom;
window.leaveRoom = leaveRoom;
