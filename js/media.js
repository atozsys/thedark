// The sound and picture of a call: straight between the two phones (WebRTC).
// `send` carries the few set-up messages over whatever link the chat already has.
/* global peerjs */
const config = () => {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return { iceServers: [] };
  const relays = window.peerjs?.util?.defaultConfig?.iceServers || []; // public relays, for networks that block direct calls
  return { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...relays] };
};
export function createMedia({ send, stream, caller, on }) {
  const pc = new RTCPeerConnection(config()), far = new MediaStream(), early = [];
  let over = false, slots = {}, chain = Promise.resolve(), restarts = 0;
  const say = (d) => { if (!over) send({ t: 'rtc', d }); };
  const guard = (f) => { chain = chain.then(() => (over ? null : f())).catch((e) => { console.warn('call', e?.message); if (!over) on.lost(); }); return chain; };
  pc.onicecandidate = (e) => { if (e.candidate) say({ ice: e.candidate.toJSON() }); };
  pc.ontrack = (e) => { if (!far.getTracks().includes(e.track)) far.addTrack(e.track); on.stream(far); };
  pc.onconnectionstatechange = () => {
    if (over) return;
    if (pc.connectionState === 'connected') { restarts = 0; on.up(); }
    if (pc.connectionState === 'failed') { if (caller && restarts++ < 2) guard(() => offer(true)); else if (caller || restarts++ > 2) on.lost(); }
  };
  const fill = (s) => { for (const k of ['audio', 'video']) slots[k]?.sender.replaceTrack(s.getTracks().find((t) => t.kind === k) || null); };
  async function offer(iceRestart) { await pc.setLocalDescription(await pc.createOffer({ iceRestart })); say({ sdp: { type: 'offer', sdp: pc.localDescription.sdp } }); }
  if (caller) {
    // Both slots exist from the start, so the camera can be switched on later without reconnecting.
    slots = { audio: pc.addTransceiver('audio', { direction: 'sendrecv' }), video: pc.addTransceiver('video', { direction: 'sendrecv' }) };
    fill(stream); guard(() => offer(false));
  }
  return {
    take(d) {
      guard(async () => {
        if (d?.sdp && ['offer', 'answer'].includes(d.sdp.type) && (d.sdp.type === 'offer') === !caller) {
          await pc.setRemoteDescription({ type: d.sdp.type, sdp: String(d.sdp.sdp) });
          if (!caller) {
            for (const t of pc.getTransceivers()) { t.direction = 'sendrecv'; slots[t.receiver.track.kind] = t; }
            fill(stream);
            await pc.setLocalDescription(await pc.createAnswer()); say({ sdp: { type: 'answer', sdp: pc.localDescription.sdp } });
          }
          for (const i of early.splice(0)) await pc.addIceCandidate(i).catch(() => {});
        } else if (d?.ice) { if (pc.remoteDescription) await pc.addIceCandidate(d.ice).catch(() => {}); else early.push(d.ice); }
      });
    },
    refill: (s) => fill(s),
    close() { over = true; pc.close(); },
  };
}
