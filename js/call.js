// Voice and video calls, straight between the two browsers. Nobody can start
// your camera: the other side only rings, and you choose how to answer.
export function createCall({ h, link, send, live, name, toast, shell }) {
  let c = null; // { state: calling | ringing | on, video, stream, media, mic, cam }
  const remote = h('video.far', { autoplay: true, playsInline: true }), local = h('video.near', { autoplay: true, playsInline: true, muted: true });
  const panel = h('section.call', { hidden: true, 'aria-label': 'Call' });
  shell.append(panel);

  async function getStream(video) {
    if (!navigator.mediaDevices) throw new Error('none');
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video && { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
  }
  const denied = () => toast('Allow the microphone and camera to call');
  function end(text, tellThem = true) {
    if (!c) return;
    const x = c;
    c = null;
    clearTimeout(x.timer);
    x.stream?.getTracks().forEach((t) => t.stop());
    x.media?.close();
    remote.srcObject = local.srcObject = null;
    if (tellThem) send({ t: 'call', s: 'end' });
    if (text) toast(text);
    draw();
  }
  function wire(media) {
    c.media = media;
    media.on('stream', (s) => { if (c?.media !== media) return; remote.srcObject = s; c.state = 'on'; clearTimeout(c.timer); c.farVideo = s.getVideoTracks().length > 0; draw(); });
    media.on('close', () => { if (c?.media === media) end('Call ended', false); });
    media.on('error', () => { if (c?.media === media) end('The call dropped'); });
  }
  async function start(video) {
    if (c) return;
    if (!live()) return toast(`${name()} is not here right now`);
    const mine = c = { state: 'calling', video };
    draw();
    try { mine.stream = await getStream(video); } catch { if (c === mine) end(null, false); return denied(); }
    if (c !== mine) return mine.stream.getTracks().forEach((t) => t.stop());
    local.srcObject = mine.stream;
    send({ t: 'call', s: 'ring', video });
    mine.timer = setTimeout(() => { if (c === mine) end('No answer'); }, 45000);
    draw();
  }
  async function accept(video) {
    const mine = c;
    try { mine.stream = await getStream(video); } catch { return denied(); }
    if (c !== mine) return mine.stream.getTracks().forEach((t) => t.stop());
    mine.video = video; mine.state = 'joining'; local.srcObject = mine.stream;
    clearTimeout(mine.timer);
    mine.timer = setTimeout(() => { if (c === mine && mine.state !== 'on') end('Could not connect the call'); }, 25000);
    send({ t: 'call', s: 'pick' });
    draw();
  }
  function flip(kind, key) {
    const on = !(c[key] ?? true);
    c[key] = on;
    c.stream.getTracks().filter((t) => t.kind === kind).forEach((t) => { t.enabled = on; });
    draw();
  }
  function draw() {
    panel.hidden = !c;
    if (!c) return panel.replaceChildren();
    panel.classList.toggle('small', !!c.small);
    const says = { calling: `Ringing ${name()}...`, ringing: `${name()} is calling`, joining: 'Connecting...', on: '' }[c.state];
    const btn = (label, fn, cls = '') => h(`button${cls}`, { onclick: fn }, label);
    const buttons = c.state === 'ringing'
      ? [c.farWants && btn('Answer with video', () => accept(true), '.primary'), btn('Answer with voice', () => accept(false), c.farWants ? '' : '.primary'), btn('Decline', () => end('Declined'))]
      : [c.state === 'on' && !c.small && btn(c.mic === false ? 'Unmute' : 'Mute', () => flip('audio', 'mic')), c.state === 'on' && c.video && !c.small && btn(c.cam === false ? 'Camera on' : 'Camera off', () => flip('video', 'cam')),
        c.state === 'on' && btn(c.small ? 'Bigger' : 'Shrink', () => { c.small = !c.small; draw(); }), btn('Hang up', () => end('Call ended'), '.primary')];
    // Keep the same video elements so the picture does not restart.
    const stage = h('div.stage', {}, remote, !(c.state === 'on' && c.farVideo) && h('div.art.lips'), local, h('h2', {}, says || (c.farVideo ? '' : name())));
    local.hidden = !(c.video && c.stream) || !!c.small;
    remote.classList.toggle('sound', !c.farVideo);
    panel.replaceChildren(stage, h('div.row', {}, buttons.filter(Boolean)));
    for (const v of [remote, local]) if (v.srcObject) v.play().catch(() => {});
  }
  link.on.call = (media) => { if (c?.state === 'joining') { media.answer(c.stream); wire(media); } else media.close(); };
  return {
    start, end,
    receive(m) {
      if (m.s === 'ring') {
        if (c) return send({ t: 'call', s: 'busy' });
        c = { state: 'ringing', farWants: !!m.video };
        const mine = c;
        c.timer = setTimeout(() => { if (c === mine) end(`Missed a call from ${name()}`, false); }, 47000);
        navigator.vibrate?.([300, 150, 300, 150, 300]);
        draw();
      } else if (m.s === 'pick' && c?.state === 'calling' && c.stream) {
        const media = link.call(c.stream);
        if (!media) return end('Could not connect the call');
        c.state = 'joining'; wire(media); draw();
        const mine = c;
        clearTimeout(c.timer);
        c.timer = setTimeout(() => { if (c === mine && mine.state !== 'on') end('Could not connect the call'); }, 25000);
      } else if (m.s === 'busy') { if (c?.state === 'calling') end(`${name()} is already on a call`, false); }
      else if (m.s === 'end') end(c?.state === 'calling' ? `${name()} did not pick up` : 'Call ended', false);
    },
  };
}
