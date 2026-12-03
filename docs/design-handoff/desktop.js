const app=document.querySelector('#app'), overlay=document.querySelector('#overlay'), feedback=document.querySelector('#feedback');
const screens=catalog;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const icon=n=>icons[n]||'';
const b=(label,action=label,ic='',variant='',iconOnly=false)=>`<button type="button" data-action="${esc(action)}" class="${variant}${iconOnly?' icon':''}" ${iconOnly?`aria-label="${esc(label)}" title="${esc(label)}"`:''}>${icon(ic)}${iconOnly?'':esc(label)}</button>`;
const go=(label,dest=label,ic='',variant='',iconOnly=false)=>b(label,'go:'+dest,ic,variant,iconOnly);
const mark='<span class="mark" aria-hidden="true"><svg viewBox="0 0 34 34"><path fill="currentColor" fill-rule="evenodd" d="M17 2.125A14.875 14.875 0 1 0 17 31.875 14.875 14.875 0 0 0 17 2.125ZM17 9.695a7.305 7.305 0 1 0 0 14.61 7.305 7.305 0 0 0 0-14.61Z"/></svg></span>';
const badge=s=>`<span class="badge ${/approved|done|online|indexed|active|connected|track/i.test(s)?'ok':/blocked|proposed|invited|risk/i.test(s)?'warn':/failed/i.test(s)?'error':/progress|syncing/i.test(s)?'info':''}">${esc(s)}</span>`;
const tools=(...c)=>`<div class="tools">${c.join('')}</div>`;
const heading=(name,desc='',actions='')=>`<div class="heading"><div><h1>${esc(name)}</h1>${desc?`<p>${esc(desc)}</p>`:''}</div>${actions}</div>`;
const row=(label,detail,ic,target)=>`<button type="button" class="record-row" data-action="go:${esc(target)}"><span class="icon-bubble">${icon(ic)}</span><span class="grow"><strong>${esc(label)}</strong><small>${esc(detail)}</small></span>${icon('ChevronRight')}</button>`;
const field=(label,value='',type='text',readonly=false)=>`<label class="field">${esc(label)}${type==='textarea'?`<textarea name="${esc(label)}" ${readonly?'readonly':''}>${esc(value)}</textarea>`:`<input name="${esc(label)}" type="${type}" value="${esc(value)}" ${readonly?'readonly':''}></label>`}`;
const pick=(label,choices,selected=choices[0])=>`<label class="field">${esc(label)}<select name="${esc(label)}" aria-label="${esc(label)}">${choices.map(v=>`<option ${v===selected?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const toggle=(label,checked)=>`<label class="toggle">${esc(label)}<input name="${esc(label)}" type="checkbox" ${checked?'checked':''}></label>`;
const state=(ic,title,desc,action='')=>`<div class="state">${icon(ic)}<h2>${esc(title)}</h2><p>${esc(desc)}</p>${action}</div>`;
const notice=(title,detail,kind='')=>`<div class="notice ${kind}" role="status"><strong>${esc(title)}</strong><p>${esc(detail)}</p></div>`;
const nav=[
 ['', [['Home','House'],['New chat','SquarePen'],['Search','Search'],['Inbox','Inbox']]],
 ['Workspace',[['Discussions','MessagesSquare'],['Decisions','BookOpen'],['Tasks','ListTodo'],['Initiatives','Flag']]],
 ['Resources',[['Sources','FolderOpen'],['Integrations','Plug'],['Team','Users'],['Analytics','ChartNoAxesColumn']]],
 ['Recent chats',[['Release readiness','History'],['API retry policy','History']]]
];
const settings=[
 ['Settings','Personal info'],
 ['Workspace settings','Workspace'],
 ['Appearance settings','Appearance'],
 ['Themes','Themes'],
 ['Terms','Terms']
];
const profile={...nativeSettings.defaults};
const sets={
 Decisions:{hint:'Find what was decided, who owns it, and what happened next.',tabs:['All decisions','Proposed','Approved'],columns:['Decision','Status','Owner','Updated'],action:'New decision',rows:[['API retry policy','Approved','Priya Rao','Dec 3'],['Release rollback criteria','Proposed','Mateo Silva','Dec 2'],['Webhook replay window','Draft','Bibek Shah','Nov 29'],['Staging access policy','Approved','Hana Lee','Nov 26'],['Legacy endpoint deprecation','Archived','Priya Rao','Nov 18']]},
 Tasks:{hint:'Track owners, priorities, and next steps.',tabs:['All tasks','Assigned to me','Completed'],columns:['Task','Status','Assignee','Priority','Due'],action:'New task',rows:[['Review rollback criteria','In progress','Priya Rao','High','Dec 3'],['Validate webhook replay','In progress','Mateo Silva','High','Dec 4'],['Update release checklist','To do','Bibek Shah','Medium','Dec 7'],['Publish release notes','Blocked','Hana Lee','Medium','Dec 8'],['Retire pilot flags','Done','Priya Rao','Low','Dec 11']]},
 Initiatives:{hint:'Track work that spans tasks, decisions, and people.',tabs:['All initiatives','Active','Completed'],columns:['Initiative','Status','Owner','Updated'],action:'New initiative',rows:[['API release','On track','Priya Rao','Dec 3'],['Incident response','At risk','Hana Lee','Dec 2'],['Platform migration','In progress','Mateo Silva','Nov 30'],['Developer onboarding','Done','Bibek Shah','Nov 22']]},
 Conversations:{hint:'Find and resume previous AI chats.',tabs:['All conversations','Archived'],columns:['Conversation','Status','Workspace','Updated'],action:'New chat',rows:[['Release readiness','Active','Engineering','Dec 3'],['API retry policy','Active','Engineering','Dec 2'],['Incident follow-up','Active','Engineering','Nov 30'],['Draft rollout notes','Archived','Engineering','Nov 27']]},
 Sources:{hint:'Manage files and repositories Omnix can use as context.',tabs:['All sources','Files','GitHub'],columns:['Source','Status','Type','Updated'],action:'Add source',rows:[['Release checklist','Indexed','File','Dec 3'],['API runbook','Indexed','File','Dec 2'],['northstar/api','Syncing','GitHub','Dec 3'],['Incident review','Index failed','File','Nov 28']]},
 Team:{hint:'Manage workspace members, roles, and invitations.',tabs:['Members','Invitations'],columns:['Member','Status','Role','Last active'],action:'Invite member',rows:[['Bibek Shah','Active','Owner','Dec 3'],['Priya Rao','Active','Admin','Dec 3'],['Mateo Silva','Active','Member','Dec 2'],['Hana Lee','Active','Member','Nov 30'],['Sam Rivera','Invited','Member','—']]},
 'GitHub issues':{hint:'Review issues from repositories connected to Engineering.',tabs:['Open','Closed'],columns:['Issue','Status','Repository','Updated'],action:'Open GitHub',rows:[['#142  Confirm rollback dashboard','Open','northstar/api','Dec 3'],['#138  Review retry event logging','Open','northstar/api','Dec 2'],['#125  Bump webhook SDK version','Closed','northstar/platform','Nov 30']]}
};
const create={
 'New decision':['Decisions','Record the decision and why the team chose it.',[['Title','','text'],['Decision','','textarea'],['Rationale','','textarea']],'Create decision'],
 'New task':['Tasks','Add an action item to Engineering.',[['Task','','text'],['Assignee',['Unassigned','Bibek Shah','Priya Rao','Mateo Silva','Hana Lee']],['Due date','','date'],['Priority',['Medium','High','Low']],['Status',['To do','In progress','Blocked','Done']]],'Create task'],
 'New initiative':['Initiatives','Group work around a shared outcome.',[['Initiative','','text'],['Owner',['Priya Rao','Bibek Shah','Mateo Silva','Hana Lee']],['Description','','textarea']],'Create initiative'],
 'New discussion':['Discussions','Start a conversation with your workspace.',[['Title','','text'],['Message','','textarea']],'Post discussion'],
 'Add source':['Sources','Upload a file so Omnix can use it as context.',[['File','','file']],'Upload'],
 'Invite member':['Team','Invite someone to Engineering.',[['Email address','','email'],['Role',['Member','Admin']]],'Send invitation'],
 'Create workspace':['Workspaces','Set up a workspace for your team.',[['Workspace name','','text'],['Description','','textarea']],'Create workspace'],
 'Source upload failed':['Sources','Check the file and try again.',[['File','','file']],'Retry upload']
};
const auth={
 'Desktop sign in':['Sign in to Omnix','Use your Omnix account to open your workspace.',[['Continue with Google','Browser sign in','ExternalLink'],['Sign in with email','Sign in with email','Mail'],['Connection help','Offline','CircleHelp']]],
 'Sign in with email':['Sign in with email','Enter the email and password for your Omnix account.',[['Back to sign in','Desktop sign in','ChevronLeft']]],
 'Browser sign in':['Finish signing in in your browser','Omnix will open your workspace after the browser sends a successful sign-in callback.',[['Open browser again','Browser sign in','ExternalLink'],['Cancel','Sign-in error','X']]],
 'Sign-in error':['Sign-in couldn’t finish','Try the browser again or use email sign-in.',[['Try again','Browser sign in','RefreshCw'],['Sign in with email','Sign in with email','Mail']]],
 'Offline':['Can’t reach your workspace','Check your internet connection, then reload Omnix.',[['Reload workspace','Workspace loading','RefreshCw'],['Connection help','Desktop sign in','CircleHelp']]],
 'Session expired':['Your session expired','Sign in again to open your workspace.',[['Back to sign in','Desktop sign in','ArrowRight']]],
 'Onboarding':['Set up a workspace','Create a workspace or join a team that invited you.',[['Join a workspace','Accept invitation','Users']]],
 'Accept invitation':['Join Engineering','Northstar Labs invited you to join Engineering as a member.',[['Accept invitation','Home','Check'],['Back to sign in','Desktop sign in','ChevronLeft']]]
};
const sample=[['Release readiness','AI chat · Updated 18 min ago','MessagesSquare','Release readiness'],['API retry policy','Decision · Approved yesterday','BookOpen','API retry policy'],['Release checklist','Task · In progress','ListTodo','Review rollback criteria']];
const attention=[['Review rollback criteria','Task · Due today','ListTodo','Review rollback criteria'],['Two mentions in Release planning','Discussion · 14 min ago','Inbox','Discussions'],['Connect a repository','Sources · GitHub','Plug','Integrations']];
const recordTargets={'API retry policy':'API retry policy','API release':'API release','Review rollback criteria':'Review rollback criteria','Release readiness':'Release readiness'};
const categories={}, filters={}, order={}, drafts={};
let collapsed=false, workspace='Engineering', searchQuery='release', activeCitation=1, sourceTab='Evidence', discussion='Release planning', collapseTimer, selectedModel='Auto', selectedContext='Workspace context', unread=true, attached='', returnPage='Home', lastView='';
const current=()=>screens.find(p=>slug(p.title)===location.hash.slice(1))?.title||'Home';
const pageNote=name=>screens.find(p=>p.title===name);
const baseName=name=>name==='Task board'?'Tasks':name;
function jump(dest){
 if (dest==='Platform workspace')workspace='Platform';
 if(dest==='Home'&&current()==='Switch workspace')workspace='Engineering';
 if (current()===dest){render();return;}
 location.hash=slug(dest);
}
function report(message){ feedback.textContent=message;clearTimeout(collapseTimer);collapseTimer=setTimeout(()=>feedback.textContent='',3500); }
function segments(items,key,selected){return `<div class="segments" role="group" aria-label="${esc(key)}">${items.map(i=>`<button type="button" data-action="segment:${esc(key)}:${esc(i)}" aria-pressed="${i===selected}">${esc(i)}</button>`).join('')}</div>`;}
function searchInput(value,placeholder,label,id){return `<div class="search-input">${icon('Search')}<input id="${id}" type="search" aria-label="${esc(label)}" placeholder="${esc(placeholder)}" value="${esc(value)}"></div>`;}
function composer(mode='chat'){
 const title=mode==='reply'?`Reply to ${discussion}…`:mode==='follow'?'Ask a follow-up…':`Ask about ${workspace}…`;
 return `<form class="composer" id="composer"><textarea id="draft" aria-label="${esc(title)}" placeholder="${esc(title)}">${esc(drafts[current()]||'')}</textarea><div class="row spread"><div class="tools">${b('Attach file','attach','Paperclip','plain',true)}${mode==='reply'?'':b(selectedContext,'context','Folder','plain')+b(selectedModel,'model','ChevronDown','plain')}${attached?b('Remove '+attached,'detach','X','plain'):''}</div><button type="submit" class="primary" ${drafts[current()]?.trim()?'':'disabled'}>${icon('ArrowUp')}Send</button></div></form>`;
}
const starters=()=>tools(go('Summarize release readiness','Release readiness'),go('Find a past decision','Decisions'),go('Review open action items','Tasks'));
function home(name){
 return heading(name==='Platform workspace'?'Platform workspace':workspace+' workspace','Pick up a conversation, ask a question, or review what needs your attention.')+composer()+starters()+`<div class="two"><section><h2>Continue working</h2><div class="card record-list">${sample.map(v=>row(...v)).join('')}</div></section><section><h2>Needs attention</h2><div class="card record-list">${attention.map(v=>row(...v)).join('')}</div></section></div>`;
}
function thread(name){
 const inspector=name==='Citation inspector', interrupted=name==='Chat interrupted', generating=name==='Generating response';
 const citation=(i)=>b(String(i),'cite:'+i,'','selected');
 const answer=interrupted?notice('Couldn’t complete the response','Your message is saved. Retry when you’re back online.','error')+go('Retry','Generating response','RefreshCw'):
 generating?notice('Checking workspace sources…','Looking up the release checklist and the latest discussion.')+go('Stop','Chat interrupted','X')+go('Show sample answer','Release readiness'):
 `<p><strong>The release is on track. Two checks are still open before Thursday’s rollout.</strong></p><ol><li><strong>Confirm rollback criteria.</strong> Priya needs to verify the threshold against staging metrics. ${citation(1)}</li><li><strong>Complete webhook replay validation.</strong> Mateo is running the replay check. ${citation(2)}</li></ol>`+tools(b('Release checklist','cite:1','FileText'),go('Release planning','Discussions','MessagesSquare'));
 return `<div class="chat-layout ${inspector?'with-drawer':''}"><main><div><h2>Release readiness</h2><small>${esc(workspace)} · Today</small></div><p class="bubble">${esc(drafts.sent||'Are we ready to release the API update on Thursday?')}</p><div class="message"><div class="row">${mark}<strong>Omnix</strong><small>10:42 AM</small></div>${answer}</div>${composer('follow')}</main>${inspector?`<aside class="inspector" aria-label="Source inspector"><div class="row spread"><h2>Sources</h2>${go('Close sources','Release readiness','X','plain',true)}</div>${segments(['Evidence','All sources'],'citations',sourceTab)}<div class="card"><h3>${activeCitation===1?'Release checklist':'Release planning'}</h3><small>Engineering / API release</small><p>${activeCitation===1?'Verify that the rollback threshold matches staging metrics. Owner: Priya Rao.':'Webhook replay validation is running on staging. Owner: Mateo Silva.'}</p>${go('Open source',activeCitation===1?'Sources':'Discussions','ExternalLink')}</div>${b(activeCitation===1?'Release planning':'Release checklist','cite:'+(activeCitation===1?2:1),'FileText')}</aside>`:''}</div>`;
}
function getData(name){
 const d=sets[name], f=filters[name]||{}, category=categories[name]||d.tabs[0];
 let rows=d.rows.filter(r=>{
  if(category==='Assigned to me'&&r[2]!=='Bibek Shah')return false;
  if(category==='Active'&&r[1]==='Done')return false;
  if((category==='Completed')&&r[1]!=='Done')return false;
  if(category==='Invitations'&&r[1]!=='Invited')return false;
  if(category==='Members'&&r[1]==='Invited')return false;
  if(category==='Files'&&r[2]!=='File')return false;
  if(category==='GitHub'&&r[2]!=='GitHub')return false;
  if(['Proposed','Approved','Archived','Open','Closed'].includes(category)&&r[1]!==category)return false;
  if(category==='All conversations'&&r[1]==='Archived')return false;
  return (!f.status||f.status==='Any'||r[1]===f.status)&&(!f.third||f.third==='Any'||r[2]===f.third);
 });
 const sorted=order[name]||'Default';
 if(sorted==='Name A–Z')rows.sort((a,b)=>a[0].localeCompare(b[0]));
 if(sorted==='Name Z–A')rows.sort((a,b)=>b[0].localeCompare(a[0]));
 if(sorted==='Status')rows.sort((a,b)=>a[1].localeCompare(b[1]));
 const dateText=r=>r.at(-1)==='—'?0:Date.parse(r.at(-1)+' 2026');
 if(sorted==='Newest first')rows.sort((a,b)=>dateText(b)-dateText(a));
 if(sorted==='Oldest first')rows.sort((a,b)=>dateText(a)-dateText(b));
 return rows;
}
function records(screen){
 const name=baseName(screen), d=sets[name], board=screen==='Task board', values=getData(name);
 const filterCount=Object.values(filters[name]||{}).filter(v=>v&&v!=='Any').length;
 const actions=d.action==='Open GitHub'?b(d.action,'github','ExternalLink','primary'):go(d.action,d.action,'Plus','primary');
 const table=`<div class="table-wrap"><table><thead><tr>${d.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${values.map(r=>`<tr><td>${recordTargets[r[0]]?go(r[0],recordTargets[r[0]],'','plain'):b(r[0],'record:'+r[0],'','plain')}</td>${r.slice(1).map((v,i)=>`<td>${i===0?badge(v):esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const lanes=`<div class="board">${['To do','In progress','Blocked','Done'].map(lane=>{const cards=values.filter(r=>r[1]===lane);return `<section class="lane"><div class="row spread"><span class="row">${badge(lane)}<small>${cards.length}</small></span>${b('Add task to '+lane,'lane:'+lane,'Plus','plain',true)}</div>${cards.map(r=>`<button type="button" class="card" data-action="${recordTargets[r[0]]?'go:'+esc(recordTargets[r[0]]):'record:'+esc(r[0])}"><strong>${esc(r[0])}</strong><small>${esc(r[2])} · ${esc(r[4])}</small></button>`).join('')}</section>`;}).join('')}</div>`;
 return heading(name,d.hint,actions)+segments(d.tabs,name,categories[name]||d.tabs[0])+`<div class="row spread">${tools(b(filterCount?'Filter · '+filterCount:'Filter','filter:'+name,'Filter',filterCount?'selected':''),b(order[name]&&order[name]!=='Default'?order[name]:'Sort','sort:'+name,'SlidersHorizontal'))}${name==='Tasks'?tools(go('List','Tasks','List',board?'plain':'selected'),go('Board','Task board','LayoutGrid',board?'selected':'plain')):''}</div>`+(values.length?(board?lanes:table):state('Search','No matching records','Clear filters or switch the selected view.',b('Clear filters','clear:'+name)));
}
function details(name){
 const d={
 'API retry policy':['Decision','Approved','Priya Rao','Use bounded exponential backoff for transient API errors. Retry safe requests only and stop once the retry budget is reached.','Rationale','Reducing bursts of retries helps protect the upstream API during partial outages.','Review rollback criteria'],
 'Review rollback criteria':['Task','In progress','Priya Rao','Verify rollback thresholds against staging metrics before the Thursday rollout.','Activity','Priya moved the task to In progress.','API retry policy'],
 'API release':['Initiative','On track','Priya Rao','Coordinate API release checkpoints and track linked work before rollout.','Linked work','The rollout depends on rollback criteria and webhook replay validation.','Review rollback criteria']
 }[name];
 const latest=Object.values(sets).flatMap(s=>s.rows).find(r=>r[0]===name);
 return heading(name,d[0]+' · '+workspace,tools(b('Edit','edit','SquarePen'),b('Record options','record-options','MoreHorizontal','plain',true)))+`<div class="detail"><section class="stack">${tools(badge(latest?.[1]||d[1]),b('Change status','status','ChevronDown','plain'))}<h2>${d[0]==='Decision'?'Decision':'Overview'}</h2><p>${d[3]}</p><h2>${d[4]}</h2><p>${d[5]}</p>${tools(go('Release readiness','Release readiness','MessagesSquare'),go(d[6],d[6],'BookOpen'))}</section><aside class="card properties"><h3>Properties</h3><dl><div><dt>Owner</dt><dd>${esc(latest?.[2]||d[2])}</dd></div><div><dt>Workspace</dt><dd>${esc(workspace)}</dd></div><div><dt>Updated</dt><dd>Yesterday</dd></div></dl></aside></div>`;
}
function settingsPage(name){
 const labels=settings.map(([dest,label])=>`<button type="button" data-action="go:${esc(dest)}" ${dest===name?'aria-current="page"':''}>${esc(label)}</button>`).join('');
 const tabs=`<nav class="tabs" aria-label="Settings sections">${labels}</nav>`;
 return heading('Settings','Your profile and preferences for this app.')+tabs+
  nativeSettings.panel({section:settings.find(([dest])=>dest===name)[1],data:profile,workspace});
}
const searchRows=[...sample,['Release planning','Discussion · Dec 2','MessagesSquare','Discussions'],['API runbook','Source · Dec 2','FileText','Sources'],['API release','Initiative · Dec 3','Flag','API release']];
function searchResults(){
 const f=filters.Search||{}, term=searchQuery.trim().toLowerCase(), type=categories.Search||'All results';
 const rows=searchRows.filter(([title,detail])=>(!term||(title+' '+detail).toLowerCase().includes(term))&&((!f.type||f.type==='Any')||detail.startsWith(f.type))&&(type==='All results'||detail.startsWith(type.slice(0,-1)))&&(!f.time||f.time==='Any time'||f.time==='Last 7 days'||/Today|ago/i.test(detail)));
 return rows.length?`<div class="card record-list">${rows.map(v=>row(...v)).join('')}</div>`:state('Search',term?`No results for “${searchQuery}”`:'Search this workspace','Try another query or clear your filters.',b('Clear filters','clear:Search'));
}
function search(){
 const options=filters.Search||{};
 return heading('Search '+workspace,'Find discussions, records, and sources in this workspace.')+searchInput(searchQuery,'Search workspace','Search workspace','search')+segments(['All results','Discussions','Decisions','Tasks','Sources'],'Search',categories.Search||'All results')+tools(b(options.type&&options.type!=='Any'?options.type:'Type','filter:Search','Filter'),b(options.time||'Any time','time','Calendar'))+`<div id="search-results">${searchResults()}</div>`;
}
function inbox(isEmpty=false){
 const selected=categories.Inbox||(isEmpty?'Unread':'All activity');
 const records=[['Priya mentioned you in Release planning','Can you confirm the rollout window?','Bell','Discussions'],['Mateo assigned you Update release checklist','API release · Due Dec 7','ListTodo','Tasks'],['Integration needs attention','GitHub could not sync the repository.','CircleAlert','Integrations'],['Hana updated the API retry policy','Decision approved in Engineering.','BookOpen','API retry policy']];
 const visible=selected==='Unread'?(unread&&!isEmpty?records.slice(0,3):[]):selected==='Mentions'?records.slice(0,1):records;
 return heading('Inbox','Review mentions, invitations, and workspace activity.',b('Mark all read','mark-read','Check'))+segments(['All activity','Unread','Mentions'],'Inbox',selected)+(visible.length?`<div class="card record-list">${visible.map(v=>row(...v)).join('')}</div>`:state('Inbox','You’re caught up','There’s no unread activity.',b('All activity','segment:Inbox:All activity')));
}
const discussionList=['Release planning','Incident follow-up','API documentation','Platform migration'];
const demoReplies={};
function discussions(){
 const names=discussionList;
 const messages=[['Priya Rao','10:24 AM','Let’s check the rollback threshold and webhook replay before we approve the rollout.'],['Mateo Silva','10:31 AM','Webhook replay is running on staging. I’ll post the result here.'],['Hana Lee','10:42 AM','I linked the API retry decision so the on-call team has the context.']];
 return `<div class="discussion"><aside><h2>Discussions</h2>${segments(['All','Unread'],'Discussions',categories.Discussions||'All')}<div class="stack">${(categories.Discussions==='Unread'?names.slice(0,1):names).map(n=>b(n,'discussion:'+n,'MessagesSquare',discussion===n?'selected':'plain')).join('')}</div></aside><section class="content">${heading(discussion,'Engineering',go('New discussion','New discussion','Plus','primary'))}<div class="stack">${(discussion==='Release planning'?[...messages,...(demoReplies[discussion]||[])]:demoReplies[discussion]||[]).map(([n,time,text])=>`<div class="row"><span class="avatar">${n.split(' ').map(v=>v[0]).join('')}</span><div><strong>${esc(n)}</strong> <small>${time}</small><p>${esc(text)}</p></div></div>`).join('')}</div>${composer('reply')}</section></div>`;
}
function management(name){
 if(name==='Workspaces')return heading('Workspaces','Choose where to work or manage an existing workspace.',go('Create workspace','Create workspace','Plus','primary'))+`<div class="card record-list">${row('Engineering',workspace==='Engineering'?'Current workspace':'Northstar Labs','Folder','Switch workspace')}${row('Platform',workspace==='Platform'?'Current workspace':'Northstar Labs','Folder','Platform workspace')}${row('Personal','Private workspace','Folder','Workspace access denied')}</div>`;
 if(name==='Integrations')return heading('Integrations','Connect services that provide context for this workspace.')+`<div class="stack"><div class="card row spread"><div class="row"><span class="icon-bubble">${icon('Github')}</span><div><h3>GitHub</h3><p>Sync repositories and review linked issues.</p></div></div>${tools(badge('Connected'),go('GitHub issues','GitHub issues'))}</div><div class="card row spread"><div class="row"><span class="icon-bubble">${icon('MessagesSquare')}</span><div><h3>Slack</h3><p>Get Omnix workspace updates in Slack.</p></div></div>${b('Connect Slack','connect-slack','Plus','primary')}</div></div>${notice('GitHub sync needs attention','The latest sync for northstar/platform failed.','warn')}${b('Retry sync','retry-sync','RefreshCw')}`;
 const period=categories.Analytics||'Last 30 days';
 const values=period==='Last 7 days'?[0,0,0,7]:period==='Last 90 days'?[14,22,18,27]:[5,8,7,7];
 return heading('Analytics','Review activity in '+workspace+'.',b(period,'analytics-time','Calendar'))+`<section class="card"><h2>Tasks completed by week</h2><div class="chart">${values.map((n,i)=>`<div><strong>${n}</strong><i style="height:${n*5}px"></i><small>Week ${i+1}</small></div>`).join('')}</div></section>`;
}
function authPage(name){
 const [title,desc,actions]=auth[name];
 const form=name==='Sign in with email'?field('Email','','email')+field('Password','','password'):name==='Onboarding'?field('Workspace name'):'';
 return `<div class="auth"><section class="card"><div class="row">${mark}<strong>Omnix</strong></div>${heading(title,desc)}${form?`<form class="stack" id="auth-form">${form}<div><button type="submit" class="primary">${name==='Onboarding'?'Create workspace':'Sign in'}</button></div></form>`:''}${name==='Browser sign in'?badge('Waiting for browser'):''}${tools(...actions.map(([l,d,i],j)=>go(l,d,i,j===0&&!form?'primary':'')))}</section></div>`;
}
function sidebar(name){
 const aliases={'Task board':'Tasks','API release':'Initiatives','Review rollback criteria':'Tasks','API retry policy':'Decisions','Citation inspector':'New chat','Chat interrupted':'New chat','Generating response':'New chat','Platform workspace':'Home','No search results':'Search','Inbox empty':'Inbox','Sources empty':'Sources'};
 const effective=aliases[name]||name;
 const links=nav.map(([group,items])=>`<nav class="nav ${group==='Recent chats'?'recent':''}" aria-label="${group||'Main navigation'}">${group?`<h3>${group}</h3>`:''}${items.map(([l,i])=>`<button type="button" class="plain" data-action="go:${esc(l)}" aria-label="${esc(l)}" ${l===effective?'aria-current="page"':''}>${icon(i)}<span>${esc(l)}${l==='Inbox'&&unread?' · 3':''}</span></button>`).join('')}</nav>`);
 return `<aside class="sidebar"><button type="button" class="workspaceButton" data-action="go:Switch workspace" aria-label="Switch workspace">${mark}<span><strong>${esc(workspace)}</strong><small>Northstar Labs</small></span>${icon('ChevronsUpDown')}</button>${links.join('')}<button type="button" class="profile-button plain" data-action="go:Settings" aria-label="Settings"><span class="avatar">BS</span><span class="grow">Bibek Shah</span>${icon('Settings')}</button></aside>`;
}
function windowChrome(body,withSidebar=true,name='Home'){
 const grouped=settings.some(([dest])=>dest===name)?'Settings':baseName(name);
 const toolbar=['Release readiness','Generating response','Chat interrupted','Citation inspector'].includes(name)?tools(go(name==='Citation inspector'?'Hide sources':'Sources',name==='Citation inspector'?'Release readiness':'Citation inspector','PanelRight'),b('Conversation options','chat-options','MoreHorizontal','plain',true)):name==='New chat'?go('Conversations','Conversations','History'):name==='Home'?go('Search','Search','Search'):b('Quick switcher','go:Quick switcher','Command','plain',true);
 return `<div class="window"><header class="titlebar"><div class="row"><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>${withSidebar?b('Toggle navigation','collapse','PanelLeft','plain',true):''}</div><span>Omnix</span></header>${withSidebar?`<div class="shell ${collapsed?'collapsed':''}">${sidebar(name)}<div class="surface"><div class="crumb"><span class="row">${esc(workspace)} ${icon('ChevronRight')} <strong>${esc(grouped)}</strong></span>${toolbar}</div>${body}</div></div>`:body}</div>`;
}
function content(name){
 if(['Home','Platform workspace'].includes(name))return home(name);
 if(name==='New chat')return `<section class="chat-start">${heading('What are you working on?','Ask a question about Engineering or attach a file to add context.')}${composer()}${starters()}</section>`;
 if(['Search','No search results'].includes(name))return search();
 if(['Inbox','Inbox empty'].includes(name))return inbox(name==='Inbox empty');
 if(settings.some(s=>s[0]===name))return settingsPage(name);
 if(sets[baseName(name)])return records(name);
 if(['API retry policy','Review rollback criteria','API release'].includes(name))return details(name);
 if(['Workspaces','Integrations','Analytics'].includes(name))return management(name);
 if(name==='Sources empty')return heading('Sources')+state('FolderOpen','No sources yet','Upload a file or connect a repository.',go('Add source','Add source','Plus','primary'));
 if(name==='Workspace access denied')return state('Shield','You don’t have access to this workspace','Switch to a workspace you can access or ask a workspace owner for an invitation.',go('Switch workspace','Switch workspace','ChevronsUpDown','primary'));
 if(name==='Workspace loading')return state('RefreshCw','Opening workspace…','Loading your workspace and recent conversations.',go('Show workspace','Home'));
 return home('Home');
}
function draw(name){
 if(auth[name])return windowChrome(authPage(name),false,name);
 if(['Release readiness','Generating response','Chat interrupted','Citation inspector'].includes(name))return windowChrome(thread(name),true,name);
 if(name==='Discussions')return windowChrome(discussions(),true,name);
 const bodyName=create[name]?.[0]||(name==='Quick switcher'||name==='Switch workspace'?(returnPage===name?'Home':returnPage):name);
 const css=settings.some(s=>s[0]===bodyName)?' settings':'';
 return windowChrome(`<main id="main" class="content${css}">${content(bodyName)}</main>`,true,bodyName);
}
function render(){
 const name=current();
 const groups=[...new Set(screens.map(x=>x.group))];
 app.innerHTML=`<header class="reviewbar"><strong>Omnix Desktop · Design review</strong><div class="tools"><label class="row">Screen <select id="screen-picker" aria-label="Screen">${groups.map(g=>`<optgroup label="${esc(g)}">${screens.filter(x=>x.group===g).map(x=>`<option ${name===x.title?'selected':''}>${esc(x.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>${b('Screen note','note','FileText')}<a href="mobile.html">Native mobile review</a></div></header>`+draw(name);
 if(cssEsc(name))app.querySelector('.tabs [aria-current=page]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 if(name==='Quick switcher')openQuick();
 if(name==='Switch workspace')openSwitcher();
 if(create[name])openCreate(name);
}
const cssEsc=name=>settings.some(x=>x[0]===name);
let overlayOrigin, closeDestination='', laneDefault='', showQuickItems=[];
function open(title,body,opts={}){
 if(!overlay.open)overlayOrigin=document.activeElement;
 overlay.classList.toggle('anchored',Boolean(opts.anchor));
 if(opts.anchor&&overlayOrigin instanceof HTMLElement){
  const bounds=overlayOrigin.getBoundingClientRect();
  overlay.style.setProperty('--origin-x',Math.max(12,Math.min(bounds.left,innerWidth-334))+'px');
  overlay.style.setProperty('--origin-y',Math.max(12,Math.min(bounds.bottom+7,innerHeight-308))+'px');
 }
 closeDestination=opts.back||'';
 overlay.innerHTML=`<div class="heading"><h2 id="sheet-title">${esc(title)}</h2>${b('Close','close','X','plain',true)}</div>${body}`;
 overlay.setAttribute('aria-labelledby','sheet-title');
 if(!overlay.open)overlay.showModal();
 (overlay.querySelector('[autofocus]')||overlay.querySelector('input:not([readonly]),select,textarea')||overlay.querySelector('button'))?.focus();
}
function close(next){
 const dest=next??closeDestination;
 closeDestination='';
 overlay.close();
 if(dest)jump(dest);else overlayOrigin?.focus();
}
function formDialog(title,body,submit,handler,{back='',secondary='Cancel',anchor=false}={}){
 open(title,`<form id="dialog-form"><div class="stack">${body}</div><div class="dialog-actions">${b(secondary,'close')}<button type="submit" class="primary">${esc(submit)}</button></div></form>`,{back,anchor});
 overlay.querySelector('form').onsubmit=e=>{e.preventDefault();handler(new FormData(e.currentTarget),e.currentTarget);};
}
function menu(title,options,back='',anchor=false){
 open(title,`<div class="menu-list">${options.map(([s,a,i,v])=>b(s,a,i,v||'plain')).join('')}</div>`,{back,anchor});
}
function openQuick(){
 showQuickItems=['New chat','Search','Switch workspace','Decisions','Tasks','Sources','Settings','Inbox'];
 open('Quick switcher',`<div class="stack">${searchInput('','Jump to a page or search…','Find a page','quick-query')}<div class="menu-list" id="quick-items"></div></div>`,{back:returnPage});
 filterQuick('');
}
function filterQuick(query){
 const matches=showQuickItems.filter(s=>s.toLowerCase().includes(query.toLowerCase()));
 overlay.querySelector('#quick-items').innerHTML=matches.length?matches.map((n,i)=>b(n,'go:'+n,'ArrowRight',i===0?'selected':'plain')).join(''):'<p>No destinations found.</p>';
}
function openSwitcher(){
 menu('Switch workspace',[
  ['Engineering'+(workspace==='Engineering'?' · Current':''),'switch:Engineering','Folder',workspace==='Engineering'?'selected':'plain'],
  ['Platform'+(workspace==='Platform'?' · Current':''),'switch:Platform','Folder',workspace==='Platform'?'selected':'plain'],
  ['Personal','go:Workspace access denied','Folder'],
  ['Manage workspaces','go:Workspaces','Settings']
 ],returnPage);
}
function openCreate(name,edit=false){
 const [dest,desc,fields,label]=create[name];
 const record=edit?sets[dest]?.rows.find(r=>r[0]===current()):null;
 const existing=record?{
  Title:record[0],Task:record[0],Initiative:record[0],Status:record[1],Assignee:record[2],Owner:record[2],Priority:record[3]
 }:{};
 const contents=fields.map(([key,value,type])=>Array.isArray(value)?pick(key,value,existing[key]||(key==='Status'&&laneDefault?laneDefault:value[0])):field(key,existing[key]||value,type)).join('');
 formDialog(edit?'Edit '+name.replace('New ',''):name,`<p>${desc}</p>${name==='Source upload failed'?notice('Upload failed','The example file could not be indexed.','error'):''}${contents}`,edit?'Save changes':label,(data,form)=>{
  if(name!=='Source upload failed'&&!form.reportValidity())return;
  if(!edit&&name==='Add source'){close('Source upload failed');return;}
  laneDefault='';
  if(edit&&sets[dest]){
   const record=sets[dest].rows.find(r=>r[0]===current());
   const nextStatus=data.get('Status');
   if(record&&nextStatus)record[1]=nextStatus;
   if(record&&data.get('Assignee'))record[2]=data.get('Assignee');
   if(record&&data.get('Owner'))record[2]=data.get('Owner');
   close('');
   render();
   report('Changes saved in this preview.');
   return;
  }
  const sampleDate='Dec 3';
  if(name==='New decision')sets.Decisions.rows.unshift([data.get('Title'),'Draft','Bibek Shah',sampleDate]);
  if(name==='New task')sets.Tasks.rows.unshift([data.get('Task'),data.get('Status'),data.get('Assignee'),data.get('Priority'),sampleDate]);
  if(name==='New initiative')sets.Initiatives.rows.unshift([data.get('Initiative'),'On track',data.get('Owner'),sampleDate]);
  if(name==='Invite member'){sets.Team.rows.unshift([data.get('Email address'),'Invited',data.get('Role'),'—']);categories.Team='Invitations';}
  if(name==='New discussion'){discussion=data.get('Title');discussionList.unshift(discussion);demoReplies[discussion]=[['Bibek Shah','Just now',data.get('Message')]];}
  if(name==='Create workspace')workspace=data.get('Workspace name').trim();
  close(name==='Create workspace'?'Home':lastView==='Task board'&&dest==='Tasks'?'Task board':dest);
  report(label+' complete in this preview.');
 },{back:edit?'':lastView==='Task board'&&dest==='Tasks'?'Task board':dest});
 const first=overlay.querySelector('input:not([readonly]),textarea,select');
 if(first&&name!=='Source upload failed')first.required=true;
 if(name==='New decision'||name==='New discussion')overlay.querySelectorAll('textarea').forEach(n=>n.required=true);
}
function filterDialog(name){
 const current=filters[name]||{};
 if(name==='Search'){
  formDialog('Filter results',pick('Type',['Any','AI chat','Discussion','Decision','Task','Source','Initiative'],current.type)+pick('Date',['Any time','Today','Last 7 days'],current.time),'Apply filters',data=>{
   filters.Search={type:data.get('Type'),time:data.get('Date')};close();render();
  },{anchor:true});
  return;
 }
 const [_,c1,c2]=sets[name].columns;
 const values=i=>['Any',...new Set(sets[name].rows.map(r=>r[i]))];
 formDialog('Filter '+name.toLowerCase(),pick(c1,values(1),current.status)+pick(c2,values(2),current.third),'Apply filters',data=>{
  filters[name]={status:data.get(c1),third:data.get(c2)};close();render();
 },{anchor:true});
}
function sortDialog(name){
 menu('Sort '+name.toLowerCase(),['Default','Name A–Z','Name Z–A','Newest first','Oldest first','Status'].map(s=>[s,'order:'+name+':'+s,'',s===(order[name]||'Default')?'selected':'plain']),'',true);
}
function confirmAction(title,desc,label,callback){
 formDialog(title,`<p>${esc(desc)}</p>`,label,()=>{close();callback();});
}
function action(raw){
 const [key,arg,extra]=raw.split(':');
 if(key==='go'){
  if(arg==='Quick switcher'||arg==='Switch workspace')returnPage=current();
  if(create[arg])lastView=current();
  if(overlay.open)close('');
  jump(arg);
 }else if(key==='close'){
  close();
 }else if(key==='collapse'){
  collapsed=!collapsed;render();app.querySelector('[data-action=collapse]').focus();
 }else if(key==='note'){
  const p=pageNote(current());open(p.title,`<div class="stack"><p>${esc(p.purpose)}</p><p><strong>Controls</strong> — ${esc(p.controls)}</p><p><strong>Acceptance</strong> — ${esc(p.check)}</p></div>`);
 }else if(key==='switch'){
  workspace=arg; searchQuery=''; Object.keys(filters).forEach(k=>delete filters[k]);
  close(arg==='Platform'?'Platform workspace':'Home');report('Switched to '+arg);
 }else if(key==='segment'){
  if(arg==='citations')sourceTab=extra;else categories[arg]=extra;
  render();[...app.querySelectorAll('[data-action]')].find(n=>n.dataset.action===raw)?.focus();
 }else if(key==='filter')filterDialog(arg);
 else if(key==='sort')sortDialog(arg);
 else if(key==='order'){order[arg]=extra;close();render();}
 else if(key==='clear'){delete filters[arg];delete categories[arg];render();}
 else if(key==='time')menu('Date range',['Any time','Today','Last 7 days'].map(s=>[s,'search-time:'+s,'']));
 else if(key==='search-time'){filters.Search={...filters.Search,time:arg};close();render();}
 else if(key==='analytics-time')menu('Date range',['Last 7 days','Last 30 days','Last 90 days'].map(s=>[s,'period:'+s,'']));
 else if(key==='period'){categories.Analytics=arg;close();render();}
 else if(key==='cite'){activeCitation=Number(arg);jump('Citation inspector');}
 else if(key==='discussion'){discussion=arg;render();}
 else if(key==='mark-read'){unread=false;categories.Inbox='Unread';jump('Inbox empty');}
 else if(key==='lane'){laneDefault=arg;lastView='Task board';jump('New task');}
 else if(key==='attach'){
  formDialog('Attach a file',field('File','','file'),'Attach',(data,form)=>{
   const file=data.get('File');if(!file?.name)return;
   attached=file.name;close();render();
  });overlay.querySelector('input').required=true;
 }else if(key==='detach'){attached='';render();}
 else if(key==='model')menu('Model',['Auto','Workspace default'].map(s=>[s,'set-model:'+s,'',s===selectedModel?'selected':'plain']));
 else if(key==='context')menu('Context',['Workspace context','No workspace context'].map(s=>[s,'set-context:'+s,'',s===selectedContext?'selected':'plain']));
 else if(key==='set-model'||key==='set-context'){if(key==='set-model')selectedModel=arg;else selectedContext=arg;close();render();}
 else if(key==='record'){
  const d=sets[baseName(current())], r=d?.rows.find(v=>v[0]===arg);
  if(r)open(arg,`<div class="stack">${r.slice(1).map((s,i)=>`<p><strong>${esc(d.columns[i+1])}</strong> · ${esc(s)}</p>`).join('')}</div>`);
 }else if(key==='edit')openCreate(current()==='API release'?'New initiative':current()==='Review rollback criteria'?'New task':'New decision',true);
 else if(key==='record-options')menu('Record options',[['Copy link','copy','Copy'],['Close','close','X']]);
 else if(key==='chat-options')menu('Conversation options',[['Copy link','copy','Copy'],['Conversation history','go:Conversations','History'],['Archive conversation','archive','Folder']]);
 else if(key==='copy'){close();navigator.clipboard?.writeText(location.href).then(()=>report('Link copied.'),()=>report('Copy the link from the address bar.'));}
 else if(key==='archive')confirmAction('Archive conversation?','Find this conversation again in Archived.','Archive',()=>{jump('Conversations');report('Conversation archived in this preview.');});
 else if(key==='signout')confirmAction('Sign out?','You can sign back in with your Omnix account.','Sign out',()=>jump('Desktop sign in'));
 else if(key==='revoke')confirmAction('Revoke device access?','The device will need to authorize again.','Revoke',()=>report('Device revoked in this preview.'));
 else if(key==='status'){
  const where=current(), list=where==='API retry policy'?['Draft','Proposed','Approved','Archived']:where==='API release'?['On track','At risk','Done']:['To do','In progress','Blocked','Done'];
  menu('Change status',list.map(s=>[s,'set-status:'+s,'']));
 }else if(key==='set-status'){
  const where=current(), record=Object.values(sets).flatMap(s=>s.rows).find(r=>r[0]===where);
  if(record)record[1]=arg;
  close();render();report('Status updated in this preview.');
 }else if(key==='connect-slack'||key==='connect-cli'||key==='github'||key==='policy'){
  const title={ 'connect-slack':'Connect Slack', 'connect-cli':'Connect a CLI device', github:'Open GitHub', policy:arg}[key];
  open(title,'<p>The production control opens the authorized external destination.</p>'+tools(b('Done','close')));
 }else if(key==='retry-sync'){
  report('Sync requested in this preview.');
 }
}
app.addEventListener('click',e=>{
 const target=e.target.closest('[data-action]');
 if(!target)return;
 if(profile.editing&&target.closest('.tabs')&&target.getAttribute('aria-current')!=='page'){
  confirmAction('Discard unsaved changes?','Leaving this settings tab will discard its edits.','Discard',()=>{profile.editing=false;action(target.dataset.action);});return;
 }
 action(target.dataset.action);
});
overlay.addEventListener('click',e=>{const target=e.target.closest('[data-action]');if(target)action(target.dataset.action);else if(e.target===overlay)close();});
overlay.addEventListener('cancel',e=>{e.preventDefault();close();});
overlay.addEventListener('input',e=>{if(e.target.id==='quick-query')filterQuick(e.target.value);});
app.addEventListener('change',e=>{if(e.target.id==='screen-picker')jump(e.target.value);});
app.addEventListener('input',e=>{
 if(e.target.id==='search'){searchQuery=e.target.value;app.querySelector('#search-results').innerHTML=searchResults();}
 if(e.target.id==='draft'){drafts[current()]=e.target.value;e.target.form.querySelector('button[type=submit]').disabled=!e.target.value.trim();}
});
app.addEventListener('submit',e=>{
 e.preventDefault();
 const form=e.target;
 if(form.id==='composer'){
  if(!form.querySelector('#draft').value.trim())return;
  if(current()==='Discussions'){
   (demoReplies[discussion]||=[]).push(['Bibek Shah','Just now',form.querySelector('#draft').value]);
   delete drafts.Discussions;
   render();report('Reply sent in this preview.');return;
  }
  drafts.sent=form.querySelector('#draft').value;delete drafts[current()];jump('Generating response');
 }else if(form.id==='auth-form'){
  const required=[...form.querySelectorAll('input')];for(const field of required)field.required=true;
  if(form.reportValidity())jump('Home');
 }
});
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(current()!=='Quick switcher')action('go:Quick switcher');}
 if(overlay.open&&current()==='Quick switcher'){
  const choices=[...overlay.querySelectorAll('#quick-items button')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const i=choices.indexOf(document.activeElement);choices[(i+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length]?.focus();}
  if(e.key==='Enter'&&e.target.id==='quick-query'){e.preventDefault();choices[0]?.click();}
 }
});
let prior='';
const navigate=()=>{
 if(overlay.open)close('');
 const next=current();
 if(next==='No search results'&&prior!==next){searchQuery='legacy rollout';delete filters.Search;delete categories.Search;}
 if(next==='Inbox empty')categories.Inbox='Unread';
 if(next==='Platform workspace'&&prior!==next)workspace='Platform';
 render();
 if(next!==prior&&!overlay.open){const h=app.querySelector('h1,main h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
 prior=next;
};
window.addEventListener('hashchange',navigate);
nativeSettings.connect(app,profile,render,report);
navigate();
