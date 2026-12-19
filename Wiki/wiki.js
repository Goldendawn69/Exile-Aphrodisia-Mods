'use strict';
const $ = selector => document.querySelector(selector);
const main = $('main');
const search = $('#search');
const repo = 'https://github.com/Goldendawn69/Exile-Aphrodisia-Mods/blob/';
let data, group, active;

function add(parent, tag, text, style) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (style) el.className = style;
  parent.append(el);
  return el;
}

function linkSteam(parent, text = 'Steam ' + data.version) {
  const label = 'Steam ' + data.version;
  const parts = text.split(label);
  parent.replaceChildren(parts[0]);
  for (const part of parts.slice(1)) {
    const link = add(parent, 'a', label);
    link.href = 'https://store.steampowered.com/app/2068480/The_Exile_of_Aphrodisia_2023/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'inline';
    if (parent.id === 'version') link.style.color = 'inherit';
    parent.append(part);
  }
}

function code(text, parent = main) {
  const copy = add(parent, 'button', 'Copy', 'copy');
  const block = add(parent, 'pre', text);
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(block);
      copy.textContent = 'Selected';
    }
    setTimeout(() => copy.textContent = 'Copy', 2000);
  };
}

// Both sample rolls have one ending followed by one difficulty-sensitive continuation.
function rollEditor(roll) {
  add(main, 'h2', 'Try the sample roll');
  add(main, 'p', 'Choose a scene and adjust the two weights. Copy the whole choice back into that scene’s choices array. Difficulty previews a game setting and stays out of the JSON.');
  const panel = add(main,'div','','note');
  function select(label, items) {
    const box = add(add(panel,'label',label + ' '),'select','');
    box.style.maxWidth = '100%';
    for (const name of items) add(box,'option',name);
    add(panel,'br','');
    return box;
  }
  const scene = select('Scene', Object.keys(roll.choices));
  const level = select('Difficulty', Object.keys(roll.difficulty));
  level.value = 'Normal';
  function weight(label) {
    const line = add(panel,'label',label + ' ');
    const field = add(line,'input','');
    Object.assign(field,{type:'number',min:'0',max:'100000',step:'any',value:'1'});
    field.style.cssText = 'width:8em;padding:5px;margin:5px 0';
    add(panel,'br','');
    return field;
  }
  const end = weight('End weight');
  const follow = weight('Follow-up weight');
  const scale = add(add(panel,'label','Scale the follow-up with difficulty '),'input','');
  scale.type = 'checkbox';
  scale.style.width = 'auto';
  scale.checked = true;
  const odds = add(panel,'p','');
  odds.setAttribute('aria-live','polite');
  const preview = add(main,'div','');
  const reset = add(panel,'button','Restore sample');
  reset.onclick = () => {
    end.value = follow.value = '1';
    scale.checked = true;
    level.value = 'Normal';
    update();
  };
  function update() {
    preview.replaceChildren();
    if ([end,follow].some(field => !field.value || !field.validity.valid)) {
      odds.textContent = 'Enter weights from 0 to 100000 for this preview.';
      return;
    }
    const choice = structuredClone(roll.choices[scene.value]);
    const [a,b] = choice.outcomes;
    a.weight = Number(end.value);
    b.weight = Number(follow.value);
    b.modifyByDifficulty = scale.checked;
    const multiplier = scale.checked ? roll.difficulty[level.value] : 1;
    const x = a.weight || 1;
    const y = (b.weight || 1) * multiplier;
    const chance = w => (100*w/(x+y)).toFixed(2) + '%';
    odds.textContent = 'End ' + chance(x) + ' · Follow-up ' + chance(y) +
      ' (×' + multiplier + '). ' + (!a.weight || !b.weight ? 'Zero counts as one.' : '');
    code(JSON.stringify(choice,null,2),preview);
  }
  panel.oninput = update;
  update();
  add(main,'p','Calculation checked against Steam build 1.0.3.2, EncounterManager.RollForOutcome and DifficultyEnum. Each chance is its adjusted weight divided by the total. Neither sample choice uses skill bonuses.');
}

// Walk every record, including later stages and choices omitted from the first one.
// Keep one real example per path, preferring populated arrays over empty ones.
function sampleFields(records) {
  const fields = new Map();
  function visit(value, path, location) {
    if (Array.isArray(value)) {
      value.forEach((item,i) => visit(item,path+'[]',location+'['+i+']'));
    } else if (value && typeof value === 'object') {
      for (const [key,child] of Object.entries(value)) {
        const name = path ? path+'.'+key : key;
        const current = fields.get(name);
        if (!current || (Array.isArray(child) && !current.value.length && child.length)) {
          fields.set(name,{key,value:child,location:location+'.'+key});
        }
        visit(child,name,location+'.'+key);
      }
    }
  }
  records.forEach((record,i) => visit(record,'','['+i+']'));
  return fields;
}

function fileGuide(e) {
  const fields = sampleFields(e.example);
  add(main,'a',e.source,'source-path').href = repo + data.sampleCommit + '/' + e.source;
  add(main,'h2','How the file fits together');
  add(main,'p',e.structure);
  add(main,'p',e.edit,'note');
  const file = add(main,'details','','file-preview');
  add(file,'summary','View and copy the full JSON · ' + e.example.length +
    (e.example.length === 1 ? ' record' : ' records'));
  add(file,'p','The outer [ ] holds the records. Each { } groups fields for one object. Keys are case-sensitive. This copy normalises the sample to strict JSON.');
  code(JSON.stringify(e.example,null,2),file);
  add(main,'h2','Fields and commands');
  add(main,'p','Read paths from left to right. Each [] means an entry in a list. Expand a field to see its exact location, counting from zero. The examples show what the sample uses. They do not establish which fields are compulsory.');
  const filter = add(main,'input','');
  filter.type = 'search';
  filter.placeholder = 'Find a field, value or explanation…';
  filter.setAttribute('aria-label','Filter fields in this file');
  const count = add(main,'p','','field-count');
  count.setAttribute('aria-live','polite');
  const groups = new Map();
  for (const [path,field] of fields) {
    const {key,value,location} = field;
    const section = path.includes('.') ? path.split('.')[0] : 'Top-level fields';
    if (!groups.has(section)) {
      const panel = add(main,'details','','field-group');
      const summary = add(panel,'summary',section);
      groups.set(section,{panel,summary,rows:[]});
    }
    const {panel,rows} = groups.get(section);
    const row = add(panel,'div','','field-row');
    const type = Array.isArray(value) ? 'array' : typeof value;
    const heading = add(row,'div','','field-heading');
    add(heading,'code',key);
    add(heading,'span',type);
    if (path !== key) add(row,'code',path,'field-path');
    const note = data.fieldNotes[e.fieldPaths[path]];
    add(row,'p',note || 'This field has no description yet.');
    const detail = add(row,'details','','field-example');
    const label = type === 'array' ? '[ … ]' : type === 'object' ? '{ … }' : JSON.stringify(value);
    add(detail,'summary','Sample · ' + (label.length > 56 ? label.slice(0,55)+'…' : label));
    add(detail,'code',location,'field-path');
    code(JSON.stringify({[key]:value},null,2),detail);
    const related = data.entries.find(item => item.array && item.id === key);
    if (related) add(row,'a','Open '+key+' reference →').href = '#'+key;
    const words = [path,type,note,typeof value === 'object' ? '' : value].join(' ').toLowerCase();
    rows.push({row,words,path:path.toLowerCase()});
  }
  filter.oninput = () => {
    const query = filter.value.trim().toLowerCase();
    const pathMatch = [...fields.keys()].some(path => path.toLowerCase().includes(query));
    let total = 0;
    for (const [name,{panel,summary,rows}] of groups) {
      let shown = 0;
      for (const {row,words,path} of rows) {
        row.hidden = !(pathMatch ? path : words).includes(query);
        if (!row.hidden) shown++;
      }
      panel.hidden = !shown;
      panel.open = !!query || name === 'Top-level fields';
      summary.textContent = name+' ('+shown+')';
      total += shown;
    }
    count.textContent = total ? total+' of '+fields.size+' fields' : 'No matching fields. Clear the filter to see all fields.';
  };
  filter.oninput();
}

// Keep one copy of each lesson change. Later downloads include earlier files.
function lessonFiles(lesson) {
  return Object.assign({}, ...data.entries.filter(e => e.lesson && e.lesson <= lesson)
    .sort((a,b) => a.lesson-b.lesson).map(e => e.changes));
}

function fileText(value) {
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

function saveFile(name, blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// Store the small lesson files uncompressed in a standard ZIP, without a CDN.
function workshopZip(files,folder = 'EmberLantern') {
  const local = [], directory = [];
  let offset = 0, size = 0;
  function header(signature, length) {
    const h = new DataView(new ArrayBuffer(length));
    h.setUint32(0,signature,true);
    return h;
  }
  for (const [path,bytes] of files) {
    const name = new TextEncoder().encode(folder+'/'+path);
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i=0; i<8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const h = header(0x04034b50,30);
    h.setUint16(4,20,true);
    h.setUint16(6,0x800,true);
    h.setUint16(12,33,true);
    h.setUint32(14,~crc,true);
    h.setUint32(18,bytes.length,true);
    h.setUint32(22,bytes.length,true);
    h.setUint16(26,name.length,true);
    local.push(h,name,bytes);
    const entry = header(0x02014b50,46);
    entry.setUint16(4,20,true);
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(h.buffer,4,26));
    entry.setUint32(42,offset,true);
    directory.push(entry,name);
    offset += h.byteLength + name.length + bytes.length;
    size += entry.byteLength + name.length;
  }
  const end = header(0x06054b50,22);
  end.setUint16(8,files.length,true);
  end.setUint16(10,files.length,true);
  end.setUint32(12,size,true);
  end.setUint32(16,offset,true);
  return new Blob([...local,...directory,end],{type:'application/zip'});
}

// Transparent stage markers keep the workshop self-contained, even offline.
function flameMarker(n) {
  const canvas = document.createElement('canvas');
  canvas.width = 237;
  canvas.height = 561;
  canvas.setAttribute('aria-label','Lantern stage '+n);
  const ctx = canvas.getContext('2d');
  ctx.translate(118,280);
  ctx.strokeStyle = '#593830';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.ellipse(0,-175,51,82,0,0,Math.PI*2);
  ctx.stroke();
  const shape = (path,colour) => {
    ctx.fillStyle = colour;
    ctx.fill(new Path2D(path));
  };
  shape('M-86 -130 L-64 163 H64 L86 -130Z','#18243b');
  shape('M-108 -121 L-48 -191 H48 L108 -121Z M-100 196 L-73 147 H73 L100 196Z','#593830');
  shape('M-99 -120 H99 L89 -104 H-89Z M-78 146 H78 V160 H-78Z','#dda051');
  const glow = ctx.createRadialGradient(0,55,8,0,55,110);
  glow.addColorStop(0,'#ff9e26');
  glow.addColorStop(1,'#ff451000');
  shape('M-79 -104 H79 L58 145 H-58Z',glow);
  ctx.save();
  ctx.translate(0,118);
  ctx.scale(.35+n*.1,.18+n*.13);
  const flame='M0 0 C-70 -8 -72 -72 -54 -111 Q-48 -84 -32 -81 C-52 -146 22 -171 -7 -224 Q60 -171 34 -96 Q54 -110 53 -132 C91 -44 45 -5 0 0Z';
  for (const colour of ['#f74e22','#ffae32','#fff4b5']) {
    shape(flame,colour);
    ctx.scale(.69,.69);
  }
  ctx.restore();
  for(let i=0;i<6;i++){
    ctx.fillStyle=i<n?'#ffdb82':'#301e23';
    ctx.beginPath();
    ctx.arc(i*22-55,178,6,0,Math.PI*2);
    ctx.fill();
  }
  return canvas;
}

function markerBlob(canvas) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG export failed')),'image/png'));
}

function readingPreview(intro,files) {
  const box = add(intro,'details','', 'reading');
  add(box,'summary','Read the story so far');
  add(box,'p','Choose a passage or read in order. This previews the writing only. Rowan stands in for a selected human.');
  const picker = add(box,'select');
  picker.setAttribute('aria-label','Story passage');
  const scenes = [];
  function passage(label,path) {
    add(picker,'option',label);
    scenes.push(files[path]);
  }
  const bridge = 'encounterText/gdEmber/gdEmber';
  passage('The bridge',bridge+'.txt');
  passage('Warm the glass',bridge+'_lit.txt');
  for (const [i,form] of (files['playerFormData/playerFormDefinitions.json'] || []).entries())
    passage('Stage '+(i+1)+' · '+form.name,'playerSequenceText/gdKindle/'+form.id+'.txt');
  if (files['instinctsKickInData/instinctsKickInDefinitions.json'])
    passage('Optional · One more to count','instinctsKickInText/gdFlameGirl/gdTaps.txt');
  for (const end of files['endgameData/endGameDefinitions.json'] || [])
    passage(end.winOrLose+' · '+end.name,'endgameText/'+end.id+'.txt');
  if (files[bridge+'_cold.txt']) passage('Alternate roll · The frog',bridge+'_cold.txt');
  const prose = add(box,'article');
  prose.setAttribute('aria-live','polite');
  const back = add(box,'button','Previous');
  const next = add(box,'button','Next passage');
  function read(i) {
    picker.selectedIndex = i;
    prose.textContent = scenes[i].replaceAll('$P1$','Rowan');
    back.disabled = i===0;
    next.disabled = i===scenes.length-1;
  }
  picker.onchange = ()=>read(picker.selectedIndex);
  back.onclick = ()=>read(picker.selectedIndex-1);
  next.onclick = ()=>read(picker.selectedIndex+1);
  read(0);
}

async function lessonBytes(path,value) {
  if (value.flameStage) return new Uint8Array(await (await markerBlob(flameMarker(value.flameStage))).arrayBuffer());
  if (!value.asset) return new TextEncoder().encode(fileText(value));
  if (!/^playerFormImages\/[\w-]+\.png$/.test(path) || value.asset !== 'sampleMod/'+path) {
    throw Error('Unexpected image path');
  }
  const response = await fetch('../'+value.asset);
  if (!response.ok) throw Error('Image unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.slice(0,8).join() !== '137,80,78,71,13,10,26,10') throw Error('Expected a PNG');
  return bytes;
}

function renderLesson(e) {
  const files = lessonFiles(e.lesson);
  const lessons = data.entries.filter(x => x.lesson);
  const intro = add(main,'section','','lesson-intro');
  add(intro,'div','The Ember Lantern','label');
  const links = add(intro,'div','','lesson-links');
  for (const item of lessons) {
    const a = add(links,'a',item.lesson+'. '+item.title);
    a.href = '#'+item.id;
    if (item === e) a.setAttribute('aria-current','step');
  }
  if (files['encounterText/gdEmber/gdEmber.txt']) readingPreview(intro,files);
  const download = add(intro,'button','Download lesson '+e.lesson+' · ZIP');
  const manifest = add(intro,'details','','manifest');
  add(manifest,'summary','Check your folder · '+Object.keys(files).length+' files');
  add(manifest,'pre',Object.keys(files).sort().map(p=>'EmberLantern/'+p).join('\n'));
  add(intro,'p','Follow the steps below or use the finished example. Extract the ZIP outside mods, then copy its EmberLantern folder into mods. Back up your edits first. Keep one active copy. These examples have not been tested in the game.');
  const message = add(intro,'div','');
  message.setAttribute('role','status');
  download.onclick = async () => {
    download.disabled = true;
    message.textContent = 'Preparing files…';
    try {
      const contents = await Promise.all(Object.entries(files).map(async ([path,value]) =>
        [path,await lessonBytes(path,value)]));
      saveFile('EmberLantern-'+e.lesson+'.zip',workshopZip(contents));
      message.textContent = 'ZIP prepared with '+contents.length+' files.';
    } catch {
      message.textContent = 'Could not prepare the download. Try saving the individual files below. No partial ZIP was created.';
    } finally {
      download.disabled = false;
    }
  };
  const previous = lessonFiles(e.lesson-1);
  for (const [i,step] of e.workshop.entries()) {
    const block = add(main,'section','','lesson-step');
    const heading = add(block,'h2',step.heading);
    heading.prepend(Object.assign(document.createElement('b'),{textContent:String(i+1).padStart(2,'0')}));
    add(block,'p',step.body);
    if (step.path) code(step.path,block);
    for (const path of step.files) {
      const value = files[path];
      const box = add(block,'div','','lesson-file');
      const op = previous[path] ? 'Replace' : value.asset ? 'Copy' : 'Create';
      add(box,'div',op+' inside EmberLantern','label');
      add(box,'code',path,'field-path');
      if (value.flameStage) {
        const marker = flameMarker(value.flameStage);
        box.append(marker);
        add(box,'button','Save PNG').onclick = async ()=>saveFile(path.split('/').pop(),await markerBlob(marker));
      } else if (value.asset) {
        add(box,'a','Open sample PNG ↗').href = repo + data.sampleCommit + '/' + value.asset;
      } else {
        const save = add(box,'button','Save file');
        save.onclick = () => saveFile(path.split('/').pop(),new Blob([fileText(value)],{type:'text/plain;charset=utf-8'}));
        if (typeof value === 'string') code(value,box);
        else {
          const example = add(box,'details','','lesson-json');
          add(example,'summary','Read and copy the complete JSON');
          code(fileText(value),example);
        }
      }
    }
    if (step.read) {
      const notes = add(block,'dl','','lesson-notes');
      for (const [field,explanation] of step.read) {
        add(notes,'dt',field);
        add(notes,'dd',explanation);
      }
    }
    if (step.check) {
      const check = add(block,'p',step.check,'note');
      check.prepend(Object.assign(document.createElement('b'),{textContent:'Check'}));
    }
  }
  const next = lessons.find(item => item.lesson === e.lesson+1);
  if (next) add(main,'a','Next lesson → '+next.title,'next-lesson').href = '#'+next.id;
}

function list() {
  const query = search.value.trim().toLowerCase();
  const matches = data.entries.filter(e => query
    ? JSON.stringify(e).toLowerCase().includes(query) ||
      Object.values(e.fieldPaths || {}).some(ref => data.fieldNotes[ref]?.toLowerCase().includes(query))
    : e.group === group);
  if (query) {
    const rank = e => e.title.toLowerCase() === query ? 0 : e.title.toLowerCase().includes(query) ? 1 : 2;
    matches.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title,'en',{sensitivity:'base'}));
  }
  for (const button of document.querySelectorAll('nav button')) {
    button.setAttribute('aria-pressed', !query && button.textContent === group);
  }
  $('#count').textContent = matches.length + (query ? ' matches across all sections' : ' entries');
  const results = $('#results');
  results.replaceChildren();
  if (!matches.length) add(results, 'p', 'No matches. Try a shorter word or an ID.');
  for (const e of matches) {
    const link = add(results, 'a', e.lesson ? e.lesson+'. '+e.title : e.title);
    link.href = '#' + e.id;
    if (query) add(link,'span',e.group,'result-group');
    if (e === active) link.setAttribute('aria-current', 'page');
    link.onclick = () => { if (e === active) focusArticle(); };
  }
}

function focusArticle() {
  main.focus({preventScroll:true});
  if (matchMedia('(max-width:800px)').matches) main.scrollIntoView();
  else window.scrollTo(0,0);
}

function autoDevModeDownload() {
  const box = add(main,'section','','lesson-intro');
  add(box,'div','Windows · AutoDevMode 0.1.0','label');
  add(box,'p','The ZIP includes the C# source, Windows build script and instructions. Download BepInEx separately if needed.');
  const links = add(box,'div','','lesson-links');
  add(links,'a','View the source on GitHub').href = 'https://github.com/Goldendawn69/Exile-Aphrodisia-Mods/tree/main/CodeMods/AutoDevMode';
  add(links,'a','Get BepInEx 5.4.23.5 for Windows').href = 'https://github.com/BepInEx/BepInEx/releases/tag/v5.4.23.5';
  const button = add(box,'button','Download AutoDevMode.zip');
  const status = add(box,'p','');
  status.setAttribute('role','status');
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = 'Preparing download…';
    try {
      const files = await Promise.all(['AutoDevMode.cs','Check-and-build.cmd','README.md'].map(async name => {
        const response = await fetch('../CodeMods/AutoDevMode/'+name,{cache:'no-cache'});
        if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) throw Error(name);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!bytes.length) throw Error(name);
        return [name,bytes];
      }));
      saveFile('AutoDevMode.zip',workshopZip(files,'AutoDevMode'));
      status.textContent = 'ZIP ready. Extract it before running the script.';
    } catch {
      status.textContent = 'Could not load the files. Use the GitHub link above and download the folder’s files individually.';
    } finally {
      button.disabled = false;
    }
  };
}

function show(move = false) {
  active = data.entries.find(e => e.id === location.hash.slice(1)) || data.entries[0];
  group = active.group;
  list();
  const selected = $('#results [aria-current]');
  if (selected) selected.scrollIntoView({block:'nearest'});
  const e = active;
  main.replaceChildren();
  document.title = e.title + ' · Aphrodisia modding wiki';
  add(main, 'div', e.group + (e.status ? ' / ' + e.status : ''), 'label');
  add(main, 'h1', e.title);
  add(main, 'p', e.summary, 'lead');
  if (e.warning) add(main, 'p', e.warning, 'warning');
  if (e.id === 'start' && data.entries.some(item => item.lesson)) {
    add(main,'a','New to modding? Start lesson 1 · Create your first event →').href = '#first-event';
  }
  if (e.id === 'auto-dev-mode') autoDevModeDownload();
  if (e.lesson) renderLesson(e);
  if (e.fieldPaths) fileGuide(e);
  for (const [index, step] of (e.steps || []).entries()) {
    const heading = add(main, 'h2', step[0]);
    heading.prepend(Object.assign(document.createElement('b'), {textContent:'0'+(index+1)}));
    linkSteam(add(main, 'p', ''), step[1]);
    if (step[2]) code(step[2]);
  }
  if (e.roll) rollEditor(e.roll);
  if (e.assets?.length) {
    add(main,'h2',e.imageSizes ? 'Sample PNG sizes in pixels' : 'Related sample files');
    for (const path of e.assets) {
      const size = e.imageSizes?.[path];
      const row = add(main,'div','');
      if (size) add(row,'b',size.join(' × '));
      add(row,'a',path.replace('sampleMod/','')).href = repo + data.sampleCommit + '/' + path;
    }
  }
  if (e.fields) {
    add(main, 'h2', 'Fields in the first sample record');
    add(main, 'p', e.fields.join(' · '));
    add(main, 'p', 'Preserve capitalisation. This list shows one record and does not establish which fields are required.', 'note');
    if (e.folders.length) add(main, 'p', 'Text folder — ' + e.folders.join(', '));
  }
  if (e.example && !e.fieldPaths) {
    const key = e.array || {Effects:'effects', Requirements:'requirements'}[group];
    add(main, 'h2', key ? 'Inside the ' + key + ' array' : group === 'Files' ? 'Sample file · normalised JSON' : 'Example JSON');
    if (key) add(main,'p', e.status === 'Sample'
      ? 'Based on sampleMod. Adapt IDs and targets to your event.'
      : 'Inferred from the game parser. Replace any angle-bracket placeholders before testing.', 'note');
    code(JSON.stringify(e.example,null,2));
  }
  const foot = add(main,'footer','');
  if (e.links?.length) add(foot,'div',e.lesson ? 'Related reference' : 'Continue reading','label');
  for (const id of e.links || []) {
    const related = data.entries.find(item => item.id === id);
    add(foot,'a','→ ' + related.title).href = '#' + id;
  }
  if (e.source && !e.fieldPaths) add(foot,'a',e.source).href = repo + data.sampleCommit + '/' + e.source;
  linkSteam(add(foot,'p',''), e.id === 'auto-dev-mode'
    ? 'Steam 1.0.3.2 · Player confirmed AutoDevMode worked on Windows with BepInEx 5.'
    : 'Steam ' + data.version + ' · Based on sample files and static inspection of GameAssembly.dll. No in-game tests recorded.');
  if (move) focusArticle();
}

function start(reference) {
  data = reference;
  const order = ['Build a mod','Code mods','SampleMod','Examples','Guides','Files','Requirements','Effects','Beyond sample'];
  const compare = (a,b) => a.localeCompare(b,'en',{sensitivity:'base',numeric:true});
  data.entries.sort((a,b) => order.indexOf(a.group)-order.indexOf(b.group) ||
    (a.lesson || 0)-(b.lesson || 0) || compare(a.title,b.title));
  if (!data.entries.some(e => e.lesson)) data.entries.sort((a,b) => Number(b.id==='start')-Number(a.id==='start'));
  linkSteam($('#version'));
  for (const name of new Set(data.entries.map(e => e.group))) {
    add($('nav'),'button',name).onclick = () => {
      search.value = '';
      const first = data.entries.find(e => e.group === name);
      if (active === first) show();
      else location.hash = first.id;
    };
  }
  search.oninput = list;
  search.onkeydown = event => {
    if (event.key === 'Enter') $('#results a')?.click();
  };
  window.onhashchange = () => show(true);
  $('#load').hidden = true;
  $('#app').hidden = false;
  show();
}

async function load() {
  try {
    if (location.protocol === 'file:') throw Error('local');
    const response = await fetch('data/reference.json', {cache:'no-cache'});
    if (!response.ok) throw Error(response.status);
    start(await response.json());
  } catch {
    $('#load').replaceChildren($('#local').content.cloneNode(true));
    if (location.protocol !== 'file:') $('#error').textContent = 'Automatic loading failed. Check data/reference.json on the server.';
    $('input[type=file]').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        const ref = JSON.parse(await file.text());
        if (!ref.entries?.length) throw Error();
        start(ref);
      } catch {
        $('#error').textContent = 'Could not read that file. Choose data/reference.json.';
      }
    };
  }
}
load();
