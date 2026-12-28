// Voice and video calls. Nobody can start your camera: the other side only
// rings, and you choose how to answer. Calls start as video; one tap makes them voice.
import { createMedia } from './media.js';
import { icon } from './ui.js';

export function createCall({ h, send, live, name, face, toast, shell, log = () => ({ done() {} }), away = null }) {
  let c = null; // { state: calling | ringing | joining | on, video, farVideo, stream, media, note, since }
  const remote = h('video.far', { autoplay: true, playsInline: true }), local = h('video.near', { autoplay: true, playsInline: true, muted: true });
  const panel = h('section.call', { hidden: true, 'aria-label': 'Call' }), clock = h('p.clock');
  shell.append(panel);

  async function getStream(video) {
    if (!navigator.mediaDevices) throw new Error('none');
    const audio = { echoCancellation: true, noiseSuppression: true };
    try { return await navigator.mediaDevices.getUserMedia({ audio, video: video && { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }); } catch (e) {
      if (!video) throw e;
      const s = await navigator.mediaDevices.getUserMedia({ audio }); // no camera, or it is busy: carry on with voice
      toast('No camera, so this is a voice call');
      return s;
    }
  }
  const hasVideo = (s) => !!s?.getVideoTracks().length;
  const denied = () => toast('Allow the microphone to call');
  function end(text, tellThem = true) {
    if (!c) return;
    const x = c;
    c = null;
    clearTimeout(x.timer); clearInterval(x.tick);
    x.stream?.getTracks().forEach((t) => t.stop());
    x.media?.close();
    remote.srcObject = local.srcObject = null;
    if (tellThem) send({ t: 'call', s: 'end' });
    x.note?.done(x.since ? Math.max(1, Math.round((Date.now() - x.since) / 1000)) : 0);
    if (text) toast(text);
    draw();
  }
  function connect(caller) {
    const x = c;
    x.media = createMedia({ send, stream: x.stream, caller, on: {
      stream: (s) => { remote.srcObject = s; remote.play().catch(() => {}); },
      up: () => { if (c !== x || x.state === 'on') return; x.state = 'on'; x.since = Date.now(); clearTimeout(x.timer); x.tick = setInterval(time, 1000); time(); draw(); },
      lost: () => { if (c === x) end(x.state === 'on' ? 'The call dropped' : 'This network blocks the call. Try another Wi-Fi or mobile data.'); },
    } });
    x.timer = setTimeout(() => { if (c === x && x.state !== 'on') end('This network blocks the call. Try another Wi-Fi or mobile data.'); }, 30000);
  }
  const time = () => { if (c?.since) { const s = Math.floor((Date.now() - c.since) / 1000); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } };
  const ring = () => { if (c?.state === 'calling' && c.stream) send({ t: 'call', s: 'ring', video: c.video }); };
  async function start(video = true) {
    if (c) return;
    if (!live() && !away) return toast(`${name()} is not here right now`);
    const mine = c = { state: 'calling', video };
    clock.textContent = '';
    draw();
    try { mine.stream = await getStream(video); } catch { if (c === mine) end(null, false); return denied(); }
    if (c !== mine) return mine.stream.getTracks().forEach((t) => t.stop());
    mine.video = hasVideo(mine.stream);
    local.srcObject = mine.stream;
    mine.note = log(mine.video);
    if (live()) ring(); else away?.();
    mine.timer = setTimeout(() => { if (c === mine) end(`${name()} did not answer`); }, 60000);
    draw();
  }
  async function accept(video) {
    const mine = c;
    try { mine.stream = await getStream(video); } catch { return denied(); }
    if (c !== mine) return mine.stream.getTracks().forEach((t) => t.stop());
    mine.video = hasVideo(mine.stream); mine.state = 'joining'; local.srcObject = mine.stream;
    clearTimeout(mine.timer);
    connect(false);
    send({ t: 'call', s: 'pick', video: mine.video });
    draw();
  }
  function mute() { c.muted = !c.muted; c.stream.getAudioTracks().forEach((t) => { t.enabled = !c.muted; }); draw(); }
  // Off really stops the camera, so its light goes out too.
  async function camera() {
    const mine = c;
    if (mine.video) { mine.stream.getVideoTracks().forEach((t) => { t.stop(); mine.stream.removeTrack(t); }); mine.video = false; } else {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
        if (c !== mine) return s.getTracks().forEach((t) => t.stop());
        mine.stream.addTrack(s.getVideoTracks()[0]); mine.video = true;
      } catch { return toast('Allow the camera to turn video on'); }
    }
    mine.media?.refill(mine.stream);
    local.srcObject = mine.stream;
    if (mine.state === 'calling') ring(); else send({ t: 'call', s: 'cam', on: mine.video });
    draw();
  }
  function draw() {
    panel.hidden = !c;
    if (!c) return panel.replaceChildren();
    panel.classList.toggle('small', !!c.small);
    const says = { calling: live() ? 'Ringing...' : 'Calling. They will see it when they open the app.', ringing: c.farVideo ? 'Video call' : 'Voice call', joining: 'Connecting...', on: '' }[c.state];
    const btn = (label, art, fn, cls = '') => h(`button.round${cls}`, { onclick: fn, 'aria-label': label, title: label }, h('i', {}, icon(art)), h('span', {}, label));
    const buttons = c.state === 'ringing'
      ? [btn('Decline', 'hang', () => end('Declined'), '.no'), btn('Voice only', 'phone', () => accept(false)), c.farVideo && btn('Answer', 'video', () => accept(true), '.yes')]
      : [!c.small && c.stream && btn(c.muted ? 'Unmute' : 'Mute', c.muted ? 'micoff' : 'mic', mute), !c.small && c.stream && btn(c.video ? 'Switch to voice' : 'Turn video on', c.video ? 'video' : 'camoff', camera),
        c.state === 'on' && btn(c.small ? 'Bigger' : 'Back to chat', c.small ? 'grow' : 'chat', () => { c.small = !c.small; draw(); }), btn('Hang up', 'hang', () => end('Call ended'), '.no')];
    const far = c.state === 'on' && c.farVideo;
    // Keep the same video elements so the picture does not restart.
    const stage = h('div.stage', {}, remote, !far && h('div.pulse', {}, face()), local, !far && h('h2', {}, name()), !far && says && h('p', {}, says), c.since && !far ? clock : null);
    local.hidden = !c.video || !!c.small;
    remote.classList.toggle('sound', !far);
    panel.replaceChildren(stage, h('div.row', {}, buttons.filter(Boolean)));
    for (const v of [remote, local]) if (v.srcObject) v.play().catch(() => {});
  }
  return {
    start, end, busy: () => !!c,
    // They have just arrived in the chat while we were calling.
    knock() { ring(); if (c) draw(); },
    receive(m) {
      if (m.t === 'rtc') return c?.media?.take(m.d);
      if (m.s === 'ring') {
        if (c?.state === 'ringing') { c.farVideo = !!m.video; return draw(); }
        if (c) return send({ t: 'call', s: 'busy' });
        c = { state: 'ringing', farVideo: !!m.video };
        const mine = c;
        c.timer = setTimeout(() => { if (c === mine) end(`Missed a call from ${name()}`, false); }, 62000);
        navigator.vibrate?.([300, 150, 300, 150, 300]);
        draw();
      } else if (m.s === 'pick' && c?.state === 'calling' && c.stream) {
        clearTimeout(c.timer);
        c.state = 'joining'; c.farVideo = !!m.video; connect(true); draw();
      } else if (m.s === 'cam' && c) { c.farVideo = !!m.on; draw(); } else if (m.s === 'busy') { if (c?.state === 'calling') end(`${name()} is already on a call`, false); } else if (m.s === 'end') end(c?.state === 'calling' ? `${name()} did not pick up` : 'Call ended', false);
    },
  };
}
