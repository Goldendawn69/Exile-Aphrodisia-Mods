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

function list() {
  const query = search.value.trim().toLowerCase();
  const matches = data.entries.filter(e => query
    ? JSON.stringify(e).toLowerCase().includes(query) ||
      Object.values(e.fieldPaths || {}).some(ref => data.fieldNotes[ref]?.toLowerCase().includes(query))
    : e.group === group);
  if (query) {
    const rank = e => e.title.toLowerCase() === query ? 0 : e.title.toLowerCase().includes(query) ? 1 : 2;
    matches.sort((a, b) => rank(a) - rank(b));
  }
  for (const button of document.querySelectorAll('nav button')) {
    button.setAttribute('aria-pressed', !query && button.textContent === group);
  }
  $('#count').textContent = matches.length + (query ? ' matches across all sections' : ' entries');
  const results = $('#results');
  results.replaceChildren();
  if (!matches.length) add(results, 'p', 'No matches. Try a shorter word or an ID.');
  for (const e of matches) {
    const link = add(results, 'a', e.title);
    link.href = '#' + e.id;
    if (query) link.title = e.group;
    if (e === active) link.setAttribute('aria-current', 'page');
    link.onclick = () => { if (e === active) focusArticle(); };
  }
}

function focusArticle() {
  main.focus({preventScroll:true});
  if (matchMedia('(max-width:800px)').matches) main.scrollIntoView();
  else window.scrollTo(0,0);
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
  if (e.links?.length) add(foot,'div','Continue reading','label');
  for (const id of e.links || []) {
    const related = data.entries.find(item => item.id === id);
    add(foot,'a','→ ' + related.title).href = '#' + id;
  }
  if (e.source && !e.fieldPaths) add(foot,'a',e.source).href = repo + data.sampleCommit + '/' + e.source;
  linkSteam(add(foot,'p',''), 'Steam ' + data.version + ' · Based on sample files and static inspection of GameAssembly.dll. No in-game tests recorded.');
  if (move) focusArticle();
}

function start(reference) {
  data = reference;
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
    const response = await fetch('data/reference.json');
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
