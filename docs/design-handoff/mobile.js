const app=document.querySelector('#app'),overlay=document.querySelector('#overlay'),feedback=document.querySelector('#feedback');
const screens=catalog;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const e=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const i=n=>icons[n]||'';
const b=(label,act=label,icon='',variant='',only=false)=>`<button type="button" data-action="${e(act)}" class="${variant}${only?' icon':''}" ${only?`aria-label="${e(label)}" title="${e(label)}"`:''}>${i(icon)}${only?'':e(label)}</button>`;
const go=(label,dest=label,icon='',variant='',only=false)=>b(label,'go:'+dest,icon,variant,only);
const mark='<span class="mark" aria-hidden="true"><svg viewBox="0 0 34 34"><path fill="currentColor" fill-rule="evenodd" d="M17 2.125A14.875 14.875 0 1 0 17 31.875 14.875 14.875 0 0 0 17 2.125ZM17 9.695a7.305 7.305 0 1 0 0 14.61 7.305 7.305 0 0 0 0-14.61Z"/></svg></span>';
const badge=(label,kind='')=>`<span class="badge ${kind}">${e(label)}</span>`;
const tools=(...items)=>`<div class="tools">${items.join('')}</div>`;
const head=(title,desc='',right='')=>`<div class="heading"><div><h1>${e(title)}</h1>${desc?`<p>${e(desc)}</p>`:''}</div>${right}</div>`;
const card=(...rows)=>`<div class="card record-list">${rows.join('')}</div>`;
const row=(title,detail,icon,action,accessory='')=>`<button type="button" class="record-row" data-action="${e(action)}"><span class="icon-bubble">${i(icon)}</span><span class="grow"><strong>${e(title)}</strong>${detail?`<small>${e(detail)}</small>`:''}</span>${accessory||i('ChevronRight')}</button>`;
const navRow=(title,detail,icon,dest)=>row(title,detail,icon,'go:'+dest);
const field=(label,value='',type='text')=>`<label class="field">${e(label)}<input name="${e(label)}" type="${type}" value="${e(value)}"></label>`;
const pick=(label,choices,selected=choices[0])=>`<label class="field">${e(label)}<select name="${e(label)}" aria-label="${e(label)}">${choices.map(v=>`<option ${v===selected?'selected':''}>${e(v)}</option>`).join('')}</select></label>`;
const search=(label,value,id)=>`<div class="search-input">${i('Search')}<input type="search" value="${e(value)}" aria-label="${e(label)}" placeholder="${e(label)}" id="${id}"></div>`;
const toggle=(label,value)=>`<label class="toggle">${e(label)}<input type="checkbox" name="${e(label)}" ${value?'checked':''}></label>`;
const status=(icon,title,detail,buttons='')=>`<div class="state">${i(icon)}<h2>${e(title)}</h2><p>${e(detail)}</p>${buttons}</div>`;
const note=(title,detail,kind='')=>`<div class="notice ${kind}"><strong>${e(title)}</strong><p>${e(detail)}</p></div>`;
const segments=(entries,choice,type)=>`<div class="segments" role="group" aria-label="${e(type)}">${entries.map(s=>`<button type="button" data-action="${e(type+':'+s)}" aria-pressed="${s===choice}">${e(s)}</button>`).join('')}</div>`;
const rootTabs=[['Mobile Home','Home','House'],['Mobile Search','Search','Search'],['Mobile Inbox','Inbox','Inbox'],['Mobile More','More','Menu']];
const recordData={
 Decisions:[['API retry policy','Approved','Priya Rao'],['Release rollback criteria','Proposed','Mateo Silva']],
 Tasks:[['Review rollback criteria','In progress','Priya Rao'],['Update release checklist','To do','Bibek Shah']],
 Initiatives:[['API release','On track','Priya Rao'],['Incident response','At risk','Hana Lee']],
 Discussions:[['Release planning','Unread','Priya Rao'],['API documentation','Read','Mateo Silva']],
 Sources:[['Release checklist','Indexed','File'],['API runbook','Indexed','File']],
 Integrations:[['GitHub','Connected','Repositories'],['Slack','Available','Workspace updates']],
 Team:[['Bibek Shah','Active','Owner'],['Sam Rivera','Invited','Member']],
 Analytics:[['Tasks completed','27','Last 30 days'],['Decisions added','12','Last 30 days']]
};
const tabs=['Personal info','Workspace','Appearance','Themes','Terms'];
const profile={...nativeSettings.defaults};
const state={
 platform:'ios', recent:'Mobile Home', workspace:'Engineering', inbox:'All', unread:true, pageTab:'Personal info', recordType:'Decisions', recordFilter:'Any', recordSort:'Default', searchQuery:'', searchType:'Any', drafts:{}, saved:{}, device:'Studio Mac', outcome:'Online', terminal:'Release checks', terminalFind:'', fontSize:13, follow:true, terminalDraft:'', added:false, output:'',
 attachment:'', context:'Workspace context'
};
let backStack=[], closer=null, feedbackTimer, attemptTimer;
const title=()=>screens.find(p=>slug(p.title)===location.hash.slice(1))?.title||'Mobile Home';
function jump(dest,stack=true){
 if(overlay.open)close();
 clearTimeout(attemptTimer);
 if(dest===title()){render();return;}
 if(stack)backStack.push(title());
 location.hash=slug(dest);
}
function back(fallback='Mobile More'){jump(backStack.pop()||fallback,false);}
function report(msg){feedback.textContent=msg;clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.textContent='',2900);}
function open(title,body,mode='sheet'){
 closer=document.activeElement;
 overlay.dataset.mode=mode;
 overlay.innerHTML=`<header class="heading"><h2 id="popup-title">${e(title)}</h2>${b('Close','close','X','plain',true)}</header>${body}`;
 overlay.setAttribute('aria-labelledby','popup-title');
 if(!overlay.open)overlay.showModal();
 (overlay.querySelector('input:not([type=checkbox]),select')||overlay.querySelector('button'))?.focus();
}
function close(){overlay.close();closer?.focus();}
function menu(title,actions){open(title,`<div class="menu-list">${actions.map(([label,act,ic])=>b(label,act,ic,'plain')).join('')}</div>`);}
function formSheet(title,fields,submit,handler,mode='sheet'){
 open(title,`<form><div class="stack">${fields}</div><div class="dialog-actions">${b('Cancel','close')}<button type="submit" class="primary">${e(submit)}</button></div></form>`,mode);
 overlay.querySelector('form').onsubmit=event=>{event.preventDefault();handler(new FormData(event.currentTarget));};
}
function composer(page){
 const name=page==='Mobile New chat'?'Ask about '+state.workspace:'Ask a follow-up';
 return `<div class="mobile-composer"><form id="mobile-chat"><div class="row"><input type="text" id="mobile-draft" aria-label="${e(name)}" placeholder="${e(name)}" value="${e(state.drafts[page]||'')}"><button type="submit" class="primary icon" aria-label="Send" ${state.drafts[page]?.trim()?'':'disabled'}>${i('ArrowUp')}</button></div>${tools(b('Attach file','attach','Paperclip','plain',true),b(state.context,'context','Folder','plain'),state.attachment?b('Remove file','remove-attachment','X','plain',true):'')}</form></div>`;
}
const recents=()=>card(navRow('Release readiness','AI chat · 18 min ago','MessagesSquare','Mobile Conversation'),row('API retry policy','Decision · Approved','BookOpen','record:API retry policy'),row('Release checklist','Task · In progress','ListTodo','record:Review rollback criteria'));
function mainPage(page){
 if(page==='Mobile Home')return head(state.workspace,'Start a chat or pick up recent work.',b('Switch workspace','workspaces','ChevronsUpDown','plain',true))+`<div class="card stack"><h3>Ask Omnix</h3>${go('New chat','Mobile New chat','SquarePen','primary')}${go('Summarize release readiness','Mobile Conversation','MessagesSquare','plain')}</div><h2>Continue working</h2>${recents()}`;
 if(page==='Mobile New chat')return head('New chat','Ask a question about '+state.workspace+' or attach a file.');
 if(page==='Mobile Conversation')return head('Release readiness','Engineering · Today')+`<p class="bubble">${e(state.drafts.sent||'Are we ready to release the API update on Thursday?')}</p><div class="row">${mark}<strong>Omnix</strong></div><p><strong>The release is on track. Two checks are still open.</strong></p><p>Priya needs to confirm the rollback criteria. ${b('1','citation:1','','selected')}</p><p>Mateo is running webhook replay validation. ${b('2','citation:2','','selected')}</p>${b('Sources','citation:1','PanelRight')}`;
 if(page==='Mobile Search')return head('Search','Find work in '+state.workspace+'.')+`<div class="row"><div class="grow">${search('Search workspace',state.searchQuery,'mobile-search')}</div>${b('Filter','search-filter','Filter','',true)}</div><div id="mobile-results">${mobileResults()}</div>`;
 if(page==='Mobile Inbox'){
  const mentions=[row('Priya mentioned you','Release planning · 14 min ago','Bell','record:Release planning',state.unread?badge('Unread','info'):'')];
  const tasks=[row('Mateo assigned a task','Release checklist · 2 hours ago','ListTodo','record:Review rollback criteria',state.unread?badge('Unread','info'):'')];
  const visible=state.inbox==='Mentions'?mentions:state.inbox==='Unread'&&!state.unread?[]:[...mentions,...tasks];
  return head('Inbox','Mentions and workspace activity.',b('Mark all read','read','Check','plain',true))+segments(['All','Unread','Mentions'],state.inbox,'inbox')+(visible.length?card(...visible):status('Inbox','You’re caught up','New activity will appear here.'));
 }
 if(page==='Mobile More')return head('More','Workspace tools and app settings.')+card(...Object.keys(recordData).map((name,j)=>row(name,'',['BookOpen','ListTodo','Flag','MessagesSquare','FolderOpen','Plug','Users','ChartNoAxesColumn'][j],'records:'+name)))+card(navRow('Settings','Account and workspace settings','Settings','Mobile Settings'),navRow('Omnix Control','Connect to Mac terminal sessions','Terminal','Omnix Control'));
 if(page==='Mobile Records'){
  const rows=recordData[state.recordType].filter(r=>state.recordFilter==='Any'||r[1]===state.recordFilter);
  if(state.recordSort==='Name A–Z')rows.sort((a,b)=>a[0].localeCompare(b[0]));
  if(state.recordSort==='Name Z–A')rows.sort((a,b)=>b[0].localeCompare(a[0]));
  return head(state.recordType,'Engineering workspace',b('Create','create-record','Plus','primary',true))+tools(b('Filter','record-filter','Filter'),b(state.recordSort==='Default'?'Sort':state.recordSort,'record-sort','SlidersHorizontal'))+(rows.length?card(...rows.map(([n,s,o])=>row(n,o,'FileText','record:'+n,badge(s,'info')))):status('Search','No matching records','Change the selected filter.'));
 }
 if(page==='Mobile Settings')return mobileSettings();
 if(page==='Mobile Sign in')return head('Sign in to Omnix','Open your workspace from this device.')+`<div class="card stack">${b('Continue with Google','google','ExternalLink','primary')}${b('Sign in with email','email','Mail')}${b('Connection help','auth-help','CircleHelp','plain')}</div>`;
 return '';
}
function mobileResults(){
 const all=[['Release readiness','AI chat','MessagesSquare','go:Mobile Conversation'],['API retry policy','Decision','BookOpen','record:API retry policy'],['Review rollback criteria','Task','ListTodo','record:Review rollback criteria'],['Release checklist','Source','FolderOpen','record:Release checklist']];
 const filtered=all.filter(r=>r[0].toLowerCase().includes(state.searchQuery.trim().toLowerCase())&&(state.searchType==='Any'||r[1]===state.searchType));
 return filtered.length?card(...filtered.map(([n,d,ic,a])=>row(n,d,ic,a))):status('Search','No results','Try another search or clear the type filter.');
}
function mobileSettings(){
 const labels=tabs.map(label=>`<button type="button" data-action="settings:${e(label)}" ${state.pageTab===label?'aria-current="page"':''}>${e(label)}</button>`).join('');
 return head('Settings','Your profile and preferences for this app.')+
  `<nav class="tabs" aria-label="Settings sections">${labels}</nav>`+
  nativeSettings.panel({section:state.pageTab,data:profile,workspace:state.workspace});
}
function controlPage(page){
 if(page==='Omnix Control'){
  const devices=[['Studio Mac','Online','ok'],['MacBook Pro','Offline',''],...(state.added?[['Paired Mac','Online','ok']]:[])];
  return head('Omnix Control','Connect to a Mac running Omux.',b('Refresh devices','refresh','RefreshCw','plain',true))+
  `<div class="card row"><span class="icon-bubble">${i('Shield')}</span><div><h3>Signed in with Omnix</h3><small>Devices available to your account</small></div></div><section class="device-list"><h2>Your Macs</h2>${card(...devices.map(([n,s,k])=>row(n,s==='Online'?'Mobile Access enabled':'Last seen yesterday','Laptop','device:'+n,badge(s,k))))}</section>`+
  tools(go('Add device','Add Device','Plus','primary'),go('Preferences','Control preferences','Settings','plain'));
 }
 if(page==='Add Device')return head('Add device','Open Mobile Access in Omux on your Mac to get a QR code or pairing link.')+
  go('Scan QR code','Scan Pairing Code','ScanLine','primary')+`<form id="pairing" class="card stack">${field('Pairing link','','password')}<p>You can paste the pairing link from your Mac.</p><button type="submit" class="primary">Connect</button></form>`+b('Network help','network','CircleHelp','plain');
 if(page==='Scan Pairing Code')return head('Scan pairing code','Hold your phone over the QR code shown on your Mac.')+
  status('QrCode','Camera preview','This review uses a sample QR result.',tools(b('Use sample result','pair-sample','ScanLine','primary'),b('Camera permission denied','camera-denied','CircleAlert')))+go('Enter a pairing link','Add Device','Link');
 if(page==='Connecting')return head(state.device,'Omnix Control')+status('RefreshCw','Connecting…','Waiting for the Mac to answer.',b('Cancel','cancel-connect','X'));
 if(page==='Device unavailable')return head(state.device,'Omnix Control')+status('WifiOff','Can’t reach this Mac','Check that the Mac is awake, Omux is running, and Mobile Access is on.',tools(b('Retry','retry-device','RefreshCw','primary'),b('Connection help','network','CircleHelp')))+go('Back to devices','Omnix Control','ChevronLeft','plain');
 if(page==='Terminals')return head('Terminals',state.device+' · Connected',b('Terminal preferences','go:Control preferences','Settings','plain',true))+
  search('Find a terminal',state.terminalFind,'terminal-search')+`<div id="terminal-list">${terminalRows()}</div>`+b('Disconnect','disconnect','LogOut','plain');
 if(page==='Terminal detail'||page==='Terminal ended'){
  const finished=page==='Terminal ended';
  const output=['release-checks / engineering','Connection ready','','Release readiness checklist','  ✓ Staging health checks','  ✓ Webhook replay validation','  • Rollback criteria pending','',finished?'Session exited.':'Waiting for the next update.',state.output].join('\n');
  return head(state.terminal,state.device+' · '+(finished?'Session ended':'Connected'),b('Terminal options','terminal-menu','MoreHorizontal','plain',true))+
   `<pre id="output" tabindex="0" class="terminal-screen" style="font-size:${state.fontSize}px" aria-label="Sample terminal output">${e(output)}</pre>`+
   (finished?note('Shell exited','Output is available to review. Input is disabled.'):note('Connected','Input goes to this selected session.'));
 }
 if(page==='Control preferences')return head('Control preferences','Terminal display and device access.')+
  `<form id="control-prefs" class="card stack">${pick('Text size',Array.from({length:12},(_,j)=>String(j+11)),String(state.fontSize))}${toggle('Follow new output',state.follow)}<button type="submit" class="primary">Save preferences</button></form>`+
  tools(b('Connection help','network','CircleHelp'),b('Forget saved device','forget','X','danger'));
 return '';
}
function terminalRows(){
 const r=[['Release checks','~/engineering/api','Running'],['Platform notes','~/engineering/platform','Running'],['Migration review','~/engineering/data','Exited']].filter(([n,d])=>(n+' '+d).toLowerCase().includes(state.terminalFind.toLowerCase()));
 return r.length?card(...r.map(([n,d,s])=>row(n,d,'Terminal','terminal:'+n,badge(s,s==='Running'?'ok':'')))):status('Terminal','No terminals found','Try another name or directory.');
}
function terminalComposer(){
 const keys=['Return','Ctrl-C','Esc','Up','Down','Tab','Left','Right','Ctrl-L'];
 return `<div class="mobile-composer"><form id="terminal-input"><div class="terminal-keys" aria-label="Terminal keys">${keys.map(k=>b(k,'key:'+k)).join('')}</div><div class="row"><input id="terminal-draft" aria-label="Command or reply" autocomplete="off" autocapitalize="off" spellcheck="false" value="${e(state.terminalDraft)}" placeholder="Command or reply"><button type="submit" class="primary icon" aria-label="Send input" ${state.terminalDraft?'':'disabled'}>${i('ArrowUp')}</button></div></form></div>`;
}
function render(){
 const page=title(), p=screens.find(x=>x.title===page);
 const isTop=rootTabs.some(([s])=>s===page);
 const active=isTop?page:['Mobile New chat','Mobile Conversation'].includes(page)?'Mobile Home':'Mobile More';
 const hideTabs=['Mobile Sign in','Mobile New chat','Mobile Conversation','Connecting','Scan Pairing Code','Terminal detail','Terminal ended'].includes(page);
 const titleText=page==='Omnix Control'||isTop?'Omnix':p.group==='Control'?'Omnix Control':page.replace(/^Mobile /,'');
 const left=isTop?b('Switch workspace','workspaces','ChevronsUpDown','plain',true):b('Back','back','ChevronLeft','plain',true);
 const contents=p.group==='Control'?controlPage(page):mainPage(page);
 const tabBar=`<nav class="navtab" aria-label="Mobile navigation">${rootTabs.map(([dest,name,ic])=>`<button type="button" data-action="tab:${dest}" ${dest===active?'aria-current="page"':''}>${i(ic)}${name}</button>`).join('')}</nav>`;
 app.innerHTML=`<header class="reviewbar"><strong>Omnix Native Mobile · Design review</strong><div class="tools"><label class="row">Platform <select id="platform" aria-label="Platform"><option value="ios" ${state.platform==='ios'?'selected':''}>iOS</option><option value="android" ${state.platform==='android'?'selected':''}>Android</option></select></label><a href="index.html">Desktop review</a></div></header><main class="mobile-stage"><article class="phone ${state.platform}"><div class="statusbar" aria-hidden="true"><span>9:41</span><span class="row">${i('Wifi')} 100%</span></div><header class="topbar">${left}<div class="row brand">${mark}<span>${e(titleText)}</span></div>${go('Settings','Mobile Settings','Settings','plain',true)}</header><section class="phone-body">${contents}</section>${page==='Mobile New chat'||page==='Mobile Conversation'?composer(page):page==='Terminal detail'?terminalComposer():''}${hideTabs?'':tabBar}<div class="home-indicator" aria-hidden="true"></div></article><aside class="mobile-notes"><label class="field">Screen<select id="mobile-screen" aria-label="Screen">${screens.map(x=>`<option ${x.title===page?'selected':''}>${e(x.title)}</option>`).join('')}</select></label><h2>${e(p.title)}</h2><p>${e(p.purpose)}</p><p><strong>Controls</strong> — ${e(p.controls)}</p><p><strong>Acceptance</strong> — ${e(p.check)}</p><a href="SCREENS.md">All screen notes</a></aside></main>`;
 if(page==='Mobile Settings')app.querySelector('.tabs [aria-current=page]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 if(page==='Terminal detail'&&state.follow){const output=app.querySelector('#output');output.scrollTop=output.scrollHeight;}
}
function connect(name){
 state.device=name;
 state.outcome=name==='MacBook Pro'?'Offline':'Online';
 jump('Connecting');
}
function confirm(title,description,submit,callback){
 formSheet(title,`<p>${e(description)}</p>`,submit,()=>{close();callback();},'alert');
}
function run(raw){
 const [key,value]=raw.split(':');
 if(key==='go'){jump(value);return;}
 if(key==='tab'){backStack=[];jump(value,false);return;}
 if(key==='close'){close();return;}
 if(key==='back'){
  if(title()==='Connecting'){jump('Omnix Control',false);return;}
  back(title()==='Omnix Control'?'Mobile More':'Mobile Home');return;
 }
 if(key==='workspaces'){menu('Switch workspace',[['Engineering','workspace:Engineering','Folder'],['Platform','workspace:Platform','Folder']]);}
 else if(key==='workspace'){state.workspace=value;state.searchQuery='';close();jump('Mobile Home');report('Workspace changed to '+value);}
 else if(key==='inbox'){state.inbox=value;render();}
 else if(key==='read'){state.unread=false;state.inbox='Unread';render();report('All activity marked as read.');}
 else if(key==='records'){state.recordType=value;state.recordFilter='Any';state.recordSort='Default';jump('Mobile Records');}
 else if(key==='record'){open(value,`<p>Engineering workspace</p><div class="dialog-actions">${b('Done','close','Check','primary')}</div>`);}
 else if(key==='record-filter'){
  const choices=['Any',...new Set(recordData[state.recordType].map(x=>x[1]))];
  formSheet('Filter '+state.recordType.toLowerCase(),pick('Status',choices,state.recordFilter),'Apply',data=>{state.recordFilter=data.get('Status');close();render();});
 }else if(key==='search-filter'){
  formSheet('Filter search',pick('Type',['Any','AI chat','Decision','Task','Source'],state.searchType),'Apply',data=>{state.searchType=data.get('Type');close();render();});
 }else if(key==='record-sort'){
  menu('Sort '+state.recordType.toLowerCase(),['Default','Name A–Z','Name Z–A'].map(s=>[s,'sort:'+s,'']));
 }else if(key==='sort'){state.recordSort=value;close();render();}
 else if(key==='create-record'){
  formSheet('Create record',field('Name')+field('Description'),'Create',data=>{
   if(!data.get('Name').trim()){report('Enter a name.');return;}
   recordData[state.recordType].push([data.get('Name'),'Draft','Bibek Shah']);close();render();report('Record created in this preview.');
  });
 }else if(key==='settings'){
  if(profile.editing&&state.pageTab!==value){
   confirm('Discard unsaved changes?','Leaving this section discards its edits.','Discard',()=>{profile.editing=false;state.pageTab=value;render();});return;
  }
  state.pageTab=value;render();
 }else if(key==='signout')confirm('Sign out?','Sign in again to see your workspaces and devices.','Sign out',()=>jump('Mobile Sign in'));
 else if(key==='policy')open(value,'<p>In the app, this opens the published policy.</p>');
 else if(key==='email'){
  formSheet('Sign in with email',field('Email','','email')+field('Password','','password'),'Sign in',data=>{
   if(!data.get('Email')||!data.get('Password')){report('Enter your email and password.');return;}
   close();jump('Mobile Home');
  });
 }else if(key==='google')open('Continue in your browser','<p>Omnix returns here after a successful sign-in callback.</p>'+tools(go('Continue with sample session','Mobile Home','','primary')));
 else if(key==='auth-help')open('Connection help','<p>Check your connection and reopen sign-in if the browser handoff expired.</p>');
 else if(key==='citation'){
  const isChecklist=value==='1';
  open('Source evidence',`<div class="card stack"><h3>${isChecklist?'Release checklist':'Release planning'}</h3><small>Engineering / API release</small><p>${isChecklist?'Verify the rollback threshold against staging metrics.':'Webhook replay validation is running on staging.'}</p>${b('Open original','record:'+(isChecklist?'Release checklist':'Release planning'),'ExternalLink')}</div>`);
 }else if(key==='context')menu('Workspace context',[['Workspace context','set-context:Workspace context','Folder'],['No workspace context','set-context:No workspace context','X']]);
 else if(key==='set-context'){state.context=value;close();render();}
 else if(key==='attach'){
  formSheet('Attach a file',field('File','','file'),'Attach',data=>{if(!data.get('File')?.name)return;state.attachment=data.get('File').name;close();render();});
 }else if(key==='remove-attachment'){state.attachment='';render();}
 else if(key==='device')connect(value);
 else if(key==='retry-device')connect(state.device);
 else if(key==='cancel-connect')jump('Omnix Control',false);
 else if(key==='refresh')report('Device list refreshed in this preview.');
 else if(key==='pair-sample'){state.added=true;connect('Paired Mac');}
 else if(key==='camera-denied'){
  open('Camera access is off','<p>You can enter the pairing link manually or enable camera access in your device settings.</p>'+tools(go('Enter pairing link','Add Device','Link','primary'),b('Device settings','camera-settings','Settings')));
 }else if(key==='camera-settings')report('The native app opens system app settings.');
 else if(key==='terminal'){state.terminal=value;state.terminalDraft='';state.output='';jump(value==='Migration review'?'Terminal ended':'Terminal detail');}
 else if(key==='disconnect')confirm('Disconnect from this Mac?','The session will stay on your Mac.','Disconnect',()=>jump('Omnix Control'));
 else if(key==='terminal-menu'){
  menu('Terminal options',[
   ['Copy output','copy','Copy'],['Jump to latest','latest','ArrowDown'],['Increase text size','size:1','Plus'],['Decrease text size','size:-1','SlidersHorizontal'],
   [state.follow?'Pause following output':'Follow new output','follow','List'],['Preview session ending','go:Terminal ended','Info']]);
 }else if(key==='copy'){
  const output=app.querySelector('#output')?.textContent||'';
  if(navigator.clipboard)navigator.clipboard.writeText(output).then(()=>report('Sample output copied.'),()=>report('Select the sample text to copy it.'));
  close();
 }else if(key==='latest'){close();const output=app.querySelector('#output');if(output)output.scrollTop=output.scrollHeight;}
 else if(key==='size'){state.fontSize=Math.min(22,Math.max(11,state.fontSize+Number(value)));close();render();}
 else if(key==='follow'){state.follow=!state.follow;close();render();report(state.follow?'Following new output.':'Following paused.');}
 else if(key==='key'){state.output+='\nPreview key: '+value;render();report('Sample key acknowledged.');}
 else if(key==='network'){open('Connection help','<p>Keep the Mac awake with Omux running and Mobile Access enabled. Use the same local network, or connect both devices through your authorized Tailscale network.</p>');}
 else if(key==='forget')confirm('Forget this saved device?','Pair this Mac again to restore saved access.','Forget device',()=>{state.added=false;jump('Omnix Control');report('Saved pairing removed in this preview.');});
}
app.addEventListener('click',ev=>{const t=ev.target.closest('[data-action]');if(t)run(t.dataset.action);});
overlay.addEventListener('click',ev=>{const t=ev.target.closest('[data-action]');if(t)run(t.dataset.action);else if(ev.target===overlay)close();});
overlay.addEventListener('cancel',ev=>{ev.preventDefault();close();});
app.addEventListener('change',ev=>{
 const t=ev.target;
 if(t.id==='platform'){state.platform=t.value;render();}
 if(t.id==='mobile-screen'){backStack=[];jump(t.value,false);}
});
app.addEventListener('input',ev=>{
 const t=ev.target;
 if(t.id==='mobile-search'){state.searchQuery=t.value;app.querySelector('#mobile-results').innerHTML=mobileResults();}
 if(t.id==='terminal-search'){state.terminalFind=t.value;app.querySelector('#terminal-list').innerHTML=terminalRows();}
 if(t.id==='mobile-draft'){state.drafts[title()]=t.value;t.form.querySelector('button[type=submit]').disabled=!t.value.trim();}
 if(t.id==='terminal-draft'){state.terminalDraft=t.value;t.form.querySelector('button[type=submit]').disabled=!t.value;}
});
app.addEventListener('submit',ev=>{
 ev.preventDefault();
 const form=ev.target, data=new FormData(form);
 if(form.id==='pairing'){
  if(!data.get('Pairing link')?.trim()){report('Paste a pairing link from your Mac.');return;}
  open('Review a sample pairing','<p>The design review never uses a real pairing link. Continue with the sample device.</p>'+tools(b('Use sample device','pair-sample','Check','primary')));
  form.reset();
 }else if(form.id==='mobile-chat'){
  const draft=state.drafts[title()]?.trim();if(!draft)return;
  state.drafts.sent=draft;delete state.drafts[title()];jump('Mobile Conversation');
 }else if(form.id==='terminal-input'){
  if(!state.terminalDraft)return;
  state.output+='\nSample input acknowledged.';state.terminalDraft='';render();report('Preview input acknowledged.');
 }else if(form.id==='control-prefs'){
  state.fontSize=Number(data.get('Text size'));state.follow=data.has('Follow new output');report('Preferences saved in this preview.');
 }
});
function navigated(){
 render();
 if(title()==='Connecting'){
  clearTimeout(attemptTimer);
  attemptTimer=setTimeout(()=>jump(state.outcome==='Offline'?'Device unavailable':'Terminals',false),2000);
 }
}
window.addEventListener('hashchange',navigated);
nativeSettings.connect(app,profile,render,report);
navigated();
