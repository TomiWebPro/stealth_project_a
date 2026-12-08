const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function press(buttons, selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
}

function setPlaybackButton(button, playing, subject) {
  button.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${subject}`);
  button.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
}

function downloadJson(name, data) {
  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const shots = [
  { image: 'ion-drift-approach-render.jpg', title: 'The approach', alt: 'A survey pilot looks out across a basalt canyon toward a glowing circular portal.' },
  { image: 'ion-drift-scan-render.jpg', title: 'The scan', alt: 'The survey pilot aims an orange scanner at a dark rock face.' },
  { image: 'ion-drift-crossing-render.jpg', title: 'The crossing', alt: 'The survey pilot walks toward the glowing circular portal, seen from behind.' },
];

function mountSequence() {
  const frame = $('#hero-frame');
  const buttons = $$('.filmshot');
  const play = $('#play-sequence');
  const input = $('#sequence-time');
  const timecode = $('#timecode');
  const duration = Number(input.max);
  const shotLength = duration / shots.length;
  let time = 0;
  let shotIndex = 0;
  let prior = 0;
  let animation = 0;
  let displayedSecond = 0;

  function update(position) {
    time = position;
    input.value = String(position);
    const second = Math.floor(position);
    if (displayedSecond !== second) {
      timecode.firstChild.textContent = `00:${String(second).padStart(2, '0')} `;
      displayedSecond = second;
    }
    input.setAttribute('aria-valuetext', `${second} of ${duration} seconds`);
    const next = Math.min(shots.length - 1, Math.floor(position / shotLength));
    if (next === shotIndex) return;
    shotIndex = next;
    const shot = shots[next];
    frame.src = `assets/${shot.image}`;
    frame.alt = shot.alt;
    $('#viewer-caption').textContent = shot.title;
    $('#viewer-shot').textContent = buttons[next].textContent.trim();
    press(buttons, buttons[next]);
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = 0;
    prior = 0;
    setPlaybackButton(play, false, 'sequence');
  }

  function tick(now) {
    update(Math.min(duration, time + (prior ? (now - prior) / 1000 : 0)));
    prior = now;
    if (time === duration) pause();
    else animation = requestAnimationFrame(tick);
  }

  play.addEventListener('click', () => {
    if (animation) {
      pause();
      return;
    }
    if (time === duration) update(0);
    setPlaybackButton(play, true, 'sequence');
    animation = requestAnimationFrame(tick);
  });
  input.addEventListener('input', () => update(Number(input.value)));
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => update(index * shotLength));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animation) pause();
  });
  update(0);
}

const crewEvents = {
  first: {
    role: 'artist',
    status: 'First review pass',
    note: 'Maya shares the first scan with the supervisor. The version records the reference frame, workflow and sequence LoRAs used to make it.',
    file: 'Ver_002/Output/scan_v002.mp4',
    reference: 'scan_first_v002.png',
  },
  feedback: {
    role: 'supervisor',
    status: 'Changes requested',
    note: 'Jules leaves a note on Ver_002: “Tighten the crop so we can read the scanner.” The crew can see exactly which take the note refers to.',
    file: 'Ver_002/Output/scan_v002.mp4',
    reference: 'scan_first_v002.png',
  },
  revision: {
    role: 'artist',
    tighterCrop: true,
    status: 'Submitted for review',
    note: 'Maya tightens the crop around the scanner and submits Ver_003 with the same sequence LoRAs.',
    file: 'Ver_003/Output/scan_v003.mp4',
    reference: 'scan_first_v003.png',
  },
  publish: {
    role: 'editor',
    tighterCrop: true,
    status: 'Ready for editorial',
    note: 'Editorial gets the published take and Jules’s approval note: “Approved for the cut. Use the tighter scanner insert.”',
    file: 'Ver_003/Publish/scan_v003.mp4',
    reference: 'scan_first_v003.png',
  },
};

function mountCrew() {
  const demo = $('#crew-demo');
  const roleButtons = $$('[data-crew-role]', demo);
  const eventButtons = $$('[data-crew-event]', demo);
  const readout = $('#crew-readout', demo);
  const frame = $('.crew-frame', demo);
  const fields = ['status', 'note', 'file', 'reference'].map((field) => [field, $(`#crew-${field}`, demo)]);
  const roleEvents = { artist: 'revision', supervisor: 'feedback', editor: 'publish' };

  function show(eventId) {
    const event = crewEvents[eventId];
    press(roleButtons, roleButtons.find((button) => button.dataset.crewRole === event.role));
    press(eventButtons, eventButtons.find((button) => button.dataset.crewEvent === eventId));
    for (const [field, element] of fields) element.textContent = event[field];
    readout.dataset.event = eventId;
    frame.dataset.crop = event.tighterCrop ? 'tight' : 'wide';
  }

  for (const button of roleButtons) button.addEventListener('click', () => show(roleEvents[button.dataset.crewRole]));
  for (const button of eventButtons) button.addEventListener('click', () => show(button.dataset.crewEvent));
  show('revision');
}

const stageCopy = {
  organize: ['Give every shot a home.', 'Build a project from a reusable studio template. Group shots into sequences, organize character, prop and environment assets, and keep each iteration in its own version folder.', '<code>.links.json</code> points to shared LoRAs and workflows, keeping a single copy of each resource.'],
  continuity: ['Keep your cast in character.', 'Expand concept frames into a multi-angle, multi-pose dataset. UltraPrompter creates the ai-toolkit training config and sends the LoRA training job to a rented GPU through providers such as RunPod or vast.ai.', 'Reuse the same character, prop and environment LoRAs across the sequence. Each shot workflow loads the linked weights automatically.'],
  shots: ['Build the shot you planned.', 'Generate first and last frames, then choose image-to-video, first / last frame to video, or text-to-video. Continue into upscale and edit with the same project context.', 'One job queue handles progress, failures, retries and cancellation across providers. Wan 2.2 and LTX-2.5 are examples of video models, while Flux and Qwen serve still-image workflows.'],
  environment: ['Scout the scene in 3D.', 'Reconstruct camera poses from images or footage with COLMAP, then train a Gaussian splat for a flyable set. Use it to scout viewpoints and plan the move before generating the shot.', 'Export a camera path from the scene to drive camera movement in compatible video workflows.'],
  publish: ['Know how every shot was made.', 'Trace an output back through its video, frames, LoRAs, dataset and design. The lineage records its prompt, model, workflow, provider, parameters and parent assets.', 'Publish an approved version from <code>Output/</code> into immutable <code>Publish/</code> with an approval note, thumbnail and a JSON receipt.'],
};

const folders = {
  s01_c01: { title: 's01_c01', asset: 'approach', ext: 'mp4' },
  s01_c02: { title: 's01_c02', asset: 'scan', ext: 'mp4' },
  s01_c03: { title: 's01_c03', asset: 'crossing', ext: 'mp4' },
  Char: { title: 'Char / Surveyor', asset: 'surveyor', ext: 'png' },
  Prop: { title: 'Prop / Scanner', asset: 'scanner', ext: 'png' },
  Env: { title: 'Env / Basalt Gate', asset: 'basalt_gate', ext: 'ply' },
};

let receipt;

function mountFolders(root) {
  const folderButtons = $$('[data-folder]', root);
  const locationButtons = $$('[data-location]', root);
  const version = $('#folder-version', root);
  const studioRevision = version.options[0];
  const title = $('#folder-title', root);
  const results = $('#folder-results', root);
  let selected = 's01_c02';
  let location = 'Output';

  function render() {
    const folder = folders[selected];
    version.closest('.folder-head').querySelector('label').hidden = !folder;
    version.hidden = !folder;
    locationButtons[0].parentElement.hidden = !folder;
    results.replaceChildren();
    const status = document.createElement('strong');
    const file = document.createElement('code');
    const description = document.createElement('p');
    title.textContent = folder?.title ?? '.links.json';
    if (folder) {
      const versionNumber = version.value.slice(-3);
      const working = location === 'Output';
      const approved = versionNumber !== '002' || (selected === 's01_c02' && receipt);
      status.textContent = working ? 'Working version' : approved ? 'Approved deliverable' : 'Awaiting approval';
      file.textContent = working || approved ? `${folder.asset}_v${versionNumber}.${folder.ext}` : 'No publish for this version';
      description.textContent = working ? `${version.value}/Output/` : `${version.value}/Publish/`;
    } else {
      status.textContent = 'Shared LoRA reference';
      file.textContent = 'Loras/surveyor.safetensors';
      description.textContent = 'Target: Pipeline/Loras/surveyor.safetensors';
    }
    results.append(status, file, description);
  }

  for (const button of folderButtons) button.addEventListener('click', () => {
    selected = button.dataset.folder;
    studioRevision.disabled = selected !== 's01_c02';
    studioRevision.hidden = studioRevision.disabled;
    if (studioRevision.disabled && studioRevision.selected) version.value = 'Ver_002';
    press(folderButtons, button);
    render();
  });
  for (const button of locationButtons) button.addEventListener('click', () => {
    location = button.dataset.location;
    press(locationButtons, button);
    render();
  });
  version.addEventListener('change', render);
  render();
}

const loras = {
  character: ['Surveyor', 'surveyor.safetensors', 'Front, profile and rear views. Multiple poses in the ivory flight suit.'],
  prop: ['Field scanner', 'field_scanner.safetensors', 'Multiple angles of the same orange scanner and handle.'],
  environment: ['Basalt Gate', 'basalt_gate.safetensors', 'Wide, mid and close views of the canyon and its glowing portal.'],
};

function mountContinuity(root) {
  const buttons = $$('[data-lora]', root);
  function render(button) {
    press(buttons, button);
    const [name, file, dataset] = loras[button.dataset.lora];
    $('#lora-name', root).textContent = name;
    $('#lora-file', root).textContent = file;
    $('#lora-data', root).textContent = dataset;
  }
  for (const button of buttons) button.addEventListener('click', () => render(button));
  render(buttons[0]);
}

const shotInputs = {
  'First / last frame to video': ['First frame', 'Last frame', 'Sequence LoRAs'],
  'Image to video': ['First frame', 'Sequence LoRAs'],
  'Text to video': ['Shot prompt', 'Sequence LoRAs'],
};

function mountShotJob(root) {
  const mode = $('#shot-mode', root);
  const model = $('#shot-model', root);
  const queue = $('#queue-shot', root);
  const cancel = $('#cancel-shot', root);
  const failure = $('#simulate-failure', root);
  const inputs = $('#shot-inputs', root);
  const job = $('#job', root);
  const status = $('#job-status', root);
  const percentage = $('#job-percent', root);
  const progress = $('#job-progress', root);
  const detail = $('#job-detail', root);
  let timer;
  let state = 'idle';

  function updateInputs() {
    inputs.replaceChildren(...shotInputs[mode.value].map((label) => {
      const item = document.createElement('span');
      item.textContent = label;
      return item;
    }));
  }

  function update(next, label, value, message) {
    state = next;
    job.dataset.state = next;
    if (status.textContent !== label) status.textContent = label;
    percentage.value = `${value}%`;
    progress.value = value;
    detail.textContent = message;
    const active = next === 'queued' || next === 'running';
    for (const control of [queue, mode, model, failure]) control.disabled = active;
    cancel.disabled = !active;
    queue.textContent = next === 'failed' || next === 'canceled' ? 'Retry demo shot' : 'Queue demo shot';
  }

  queue.addEventListener('click', () => {
    const failRun = state !== 'failed' && failure.checked;
    const selection = `${model.value} · ${mode.value}`;
    let value = 0;
    update('queued', 'Queued', value, selection);
    timer = window.setInterval(() => {
      value += 10;
      if (failRun && value === 40) {
        window.clearInterval(timer);
        failure.checked = false;
        update('failed', 'Provider failed', value, 'Simulated timeout. Retry uses the same model and shot inputs.');
      } else if (value === 100) {
        window.clearInterval(timer);
        update('complete', 'Render complete', value, 'Demo output registered as scan_v002.mp4.');
      } else {
        update('running', 'Rendering shot', value, selection);
      }
    }, 350);
  });

  cancel.addEventListener('click', () => {
    window.clearInterval(timer);
    update('canceled', 'Canceled', progress.value, 'The job stopped. Retry to requeue the same shot.');
  });
  mode.addEventListener('change', updateInputs);
  updateInputs();
  return () => window.clearInterval(timer);
}

const lineage = {
  design: [['Output', 'surveyor_concept_v001.png'], ['Model', 'Flux'], ['Prompt', 'Survey pilot in an ivory utility suit with ochre shoulder patches.']],
  dataset: [['Output', 'surveyor_angles_v001'], ['Parent asset', 'surveyor_concept_v001.png'], ['Workflow', 'Qwen Image Edit · multi-angle and pose expansion']],
  lora: [['Output', 'surveyor.safetensors'], ['Parent asset', 'surveyor_angles_v001'], ['Provider', 'ai-toolkit on RunPod'], ['Config', 'surveyor_train.yaml']],
  frames: [['Outputs', 'scan_first_v002.png · scan_last_v002.png'], ['LoRAs', 'Surveyor · Field scanner · Basalt Gate'], ['Model', 'Flux'], ['Workflow', 'ComfyUI · shot frame composition']],
  video: [['Output', 'scan_v002.mp4'], ['Parent assets', 'scan_first_v002.png · scan_last_v002.png'], ['Prompt', 'The surveyor raises her scanner toward the canyon wall.'], ['Model / provider', 'Wan 2.2 · ComfyUI'], ['Workflow', 'First / last frame to video'], ['Parameters', '4 seconds · 24 fps · seed 1246'], ['LoRAs', 'Surveyor · Field scanner · Basalt Gate']],
};

function mountPublish(root) {
  const buttons = $$('[data-lineage]', root);
  const details = $('#lineage-details', root);
  const approve = $('#publish-shot', root);
  const note = $('#publish-comment', root);
  const download = $('#download-receipt', root);
  let selected = receipt ? 'publish' : 'video';

  function render() {
    press(buttons, buttons.find((button) => button.dataset.lineage === selected));
    const publishData = receipt ? [['State', 'Approved · immutable'], ['File', receipt.path], ['Approval note', receipt.approvalNote], ['Sidecar', 'scan_v002.publish.json']] : [['State', 'Awaiting approval'], ['Candidate', 'Output/scan_v002.mp4']];
    const fields = selected === 'publish' ? publishData : lineage[selected];
    details.replaceChildren(...fields.flatMap(([label, text]) => {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = text;
      return [term, description];
    }));
    $('#publish-controls', root).hidden = selected !== 'video' && selected !== 'publish';
    root.querySelector('label[for="publish-comment"]').hidden = Boolean(receipt);
    note.hidden = Boolean(receipt);
    approve.hidden = Boolean(receipt);
    download.hidden = !receipt;
  }

  for (const button of buttons) button.addEventListener('click', () => {
    selected = button.dataset.lineage;
    render();
  });
  approve.addEventListener('click', () => {
    receipt = {
      preview: true,
      shot: 's01_c02',
      version: 'Ver_002',
      path: 'Ver_002/Publish/scan_v002.mp4',
      approvalNote: note.value.trim() || 'Approved for editorial',
      provenance: Object.fromEntries(lineage.video),
      publishedAt: new Date().toISOString(),
    };
    selected = 'publish';
    render();
    $('#publish-status', root).textContent = 'Demo shot published. Its receipt is ready to download.';
    download.focus();
  });
  download.addEventListener('click', () => downloadJson('scan_v002.publish.json', receipt));
  render();
}

const stageDemos = {
  organize: mountFolders,
  continuity: mountContinuity,
  shots: mountShotJob,
  environment: (root) => window.mountUltraPrompterCamera(root, { downloadJson, setPlaybackButton }),
  publish: mountPublish,
};

function mountStages() {
  const tabs = $$('.stage-tabs [role="tab"]');
  const panel = $('#stage-panel');
  const demo = $('#stage-demo');
  let activeTab;
  let unmount;

  function select(tab) {
    if (tab === activeTab) return;
    unmount?.();
    activeTab = tab;
    for (const item of tabs) {
      item.tabIndex = item === tab ? 0 : -1;
      item.setAttribute('aria-selected', String(item === tab));
    }
    panel.setAttribute('aria-labelledby', tab.id);
    const stage = tab.dataset.stage;
    const [title, description, detail] = stageCopy[stage];
    $('#stage-title').textContent = title;
    $('#stage-description').textContent = description;
    // The inline code markup comes from fixed site copy.
    $('#stage-detail').innerHTML = detail;
    demo.replaceChildren($(`#${stage}-demo`).content.cloneNode(true));
    unmount = stageDemos[stage](demo);
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const positions = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(positions, event.key)) return;
      event.preventDefault();
      const next = tabs[positions[event.key]];
      select(next);
      next.focus();
    });
  }
  select(tabs[0]);
}

const routes = {
  local: ['Shot · s01_c02', 'ComfyUI graph', 'First / last frame to video', 'Local ComfyUI', 'Wan 2.2', 'Send a versioned shot and its sequence LoRAs to the ComfyUI instance on your workstation.'],
  studio: ['Shot · s01_c02', 'Video operation', 'Image to video', 'Studio worker', 'LTX-2.5', 'Route the shot to a studio worker through a provider adapter. Job controls and asset lineage stay with the project.'],
  cloud: ['Asset · Surveyor', 'ai-toolkit config', 'LoRA training', 'Rented GPU', 'RunPod / vast.ai', 'Send a dataset and its generated training config to a cloud GPU. The resulting LoRA can be linked back into the sequence.'],
};

function mountRoutes() {
  const buttons = $$('[data-route]');
  const fields = ['input', 'workflow', 'operation', 'provider', 'model', 'description'].map((field) => $(`#route-${field}`));
  for (const button of buttons) button.addEventListener('click', () => {
    press(buttons, button);
    const route = routes[button.dataset.route];
    fields.forEach((field, index) => { field.textContent = route[index]; });
  });
}

mountSequence();
mountCrew();
mountStages();
mountRoutes();
