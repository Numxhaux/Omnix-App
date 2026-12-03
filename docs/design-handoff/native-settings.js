const nativeSettings = (() => {
 const site='https://www.omni-x.co.in';
 const links={
  settings:site+'/settings',
  workspace:site+'/settings/workspace',
  profile:site+'/settings/profile',
  terms:site+'/settings/terms'
 };
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const graphic=name=>icons[name]||'';
 const control=(label,action,icon='',appearance='plain',only=false)=>`<button type="button" class="${appearance}${only?' icon':''}" data-action="${escape(action)}"${only?` aria-label="${escape(label)}" title="${escape(label)}"`:''}>${graphic(icon)}${only?'':escape(label)}</button>`;
 const external=(label,target)=>`<a class="settings-link" href="${links[target]}" target="_blank" rel="noopener noreferrer">${escape(label)}${graphic('ExternalLink')}</a>`;
 const read=(title,help,value,action='')=>`<div class="setting-row"><div class="setting-copy"><h3>${escape(title)}</h3>${help?`<small>${escape(help)}</small>`:''}</div><div class="setting-value">${value}${action}</div></div>`;
 const title=(name,description)=>`<header class="setting-title"><h2>${escape(name)}</h2><p>${escape(description)}</p></header>`;
 const initials=name=>name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
 const themes=['System','Light','Dark'];
 const defaults={name:'Bibek Shah',handle:'@bibek',email:'b••••@••••',photo:'',compact:false,reduce:false,theme:'System'};
 function profile(data){
  const avatar=data.photo?`<img class="profile-picture" alt="" src="${escape(data.photo)}">`:`<span class="profile-picture initials" aria-hidden="true">${escape(initials(data.name))}</span>`;
  const nameValue=data.editing
   ?`<form id="native-name" class="inline-name"><input type="text" id="native-display-name" aria-label="Display name" value="${escape(data.name)}" required maxlength="80"><button type="submit" class="primary">Save</button>${control('Cancel','profile-cancel')}</form>`
   :`<span class="profile-value">${escape(data.name)}</span>`+control('Edit name','profile-edit','SquarePen');
  return title('Your personal info','The details that help people recognize you across Omnix.')+
   `<section class="profile-identity">${avatar}<div class="grow profile-intro"><h3>${escape(data.name)}</h3><p>Your profile is visible to people in your workspaces.</p></div><div class="profile-actions">${control('Edit photo','profile-photo','Camera','')}${data.photo?control('Reset photo','profile-reset-photo','RefreshCw','plain',true):''}</div><input id="native-photo" aria-label="Profile photo" type="file" accept="image/*" hidden></section>`+
   `<section class="settings-rows" aria-label="Personal information">${read('Name','How you appear to your teammates',nameValue)}${read('Username','Reserved handle',`<span class="profile-value handle">${escape(data.handle)}</span>`,control('Copy handle','profile-copy','Copy','plain',true))}${read('Email','Your account email',`<span class="profile-value">${escape(data.email)}</span>`)}</section>`;
 }
 function workspace(name){
  return title('Workspace','See the workspace you’re currently using in Omnix.')+
   `<section class="settings-rows" aria-label="Current workspace"><div class="setting-row workspace-identity"><span class="icon-bubble">${graphic('Folder')}</span><div class="grow"><h3>${escape(name)}</h3><p>Northstar Labs</p></div><span class="badge info">Current workspace</span></div>${read('Manage workspace','Workspace details and access also appear on the web.',external('Open workspace settings','workspace'))}</section>`;
 }
 function appearance(data){
  const toggle=(label,key)=>`<input type="checkbox" class="setting-switch" role="switch" aria-label="${label}" data-native-pref="${key}" ${data[key]?'checked':''}>`;
  return title('Appearance','Choose how the app feels on this device.')+
   `<section class="settings-rows" aria-label="Interface preferences">${read('Compact chat history','Use less space in the conversation list.',toggle('Compact chat history','compact'))}${read('Reduce motion','Use instant transitions throughout Omnix.',toggle('Reduce motion','reduce'))}</section>`;
 }
 function theme(data){
  return title('Themes','Choose a color theme for this device.')+`<fieldset class="theme-options"><legend class="visually-hidden">Color theme</legend>${themes.map(name=>`<label class="theme-option"><input type="radio" name="native-theme" value="${name}" ${name===data.theme?'checked':''}><span class="theme-preview ${name.toLowerCase()}" aria-hidden="true"><i></i><span><i></i><i></i></span></span><span class="row">${name===data.theme?graphic('Check'):graphic(name==='System'?'Monitor':name==='Light'?'Sun':'Moon')}${name}</span></label>`).join('')}</fieldset><p class="settings-caption">System follows your device’s light or dark appearance.</p>`;
 }
 function terms(){
  return title('Terms','Read Omnix policies and acceptable use.')+`<section class="settings-rows" aria-label="Terms">${read('Terms & policies','Account access, workspace data, AI responses, and acceptable use.',external('Read on the web','terms'))}</section>`;
 }
 function panel({section,data,workspace:workspaceName}){
  const pages={'Personal info':()=>profile(data),Workspace:()=>workspace(workspaceName),Appearance:()=>appearance(data),Themes:()=>theme(data),Terms:terms};
  return `<section class="native-settings-panel">${pages[section]()}<footer class="settings-website">${external('Manage other settings on the web','settings')}</footer></section>`;
 }
 function useTheme(theme){
  document.documentElement.dataset.nativeTheme=theme==='System'?(matchMedia('(prefers-color-scheme: dark)').matches?'Dark':'Light'):theme;
 }
 function saveAvatar(file,data,notify,render){
  if(!file)return;
  if(!file.type.startsWith('image/')||file.size>4*1024*1024){notify('Choose an image under 4 MB.');return;}
  const reader=new FileReader();
  reader.onload=()=>{
   const image=new Image();
   image.onload=()=>{
    const scale=Math.min(1,512/Math.max(image.width,image.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.width*scale));
    canvas.height=Math.max(1,Math.round(image.height*scale));
    const context=canvas.getContext('2d');
    context.drawImage(image,0,0,canvas.width,canvas.height);
    data.photo=canvas.toDataURL('image/jpeg',0.84);
    render();
    notify('Profile photo updated in this preview.');
   };
   image.onerror=()=>notify('This image could not be opened.');
   image.src=String(reader.result);
  };
  reader.onerror=()=>notify('This image could not be opened.');
  reader.readAsDataURL(file);
 }
 function connect(root,data,render,notify){
  const refresh=(focusSelector)=>{
   render();
   root.querySelector(focusSelector)?.focus({preventScroll:true});
  };
  const motion=matchMedia('(prefers-color-scheme: dark)');
  motion.addEventListener('change',()=>{if(data.theme==='System')useTheme(data.theme);});
  useTheme(data.theme);
  root.addEventListener('click',event=>{
   const button=event.target.closest('[data-action^="profile-"]');
   if(!button)return;
   const action=button.dataset.action;
   if(action==='profile-edit'){data.editing=true;refresh('#native-display-name');}
   if(action==='profile-cancel'){data.editing=false;refresh('[data-action="profile-edit"]');}
   if(action==='profile-photo')root.querySelector('#native-photo').click();
   if(action==='profile-reset-photo'){data.photo='';refresh('[data-action="profile-photo"]');notify('Profile photo reset in this preview.');}
   if(action==='profile-copy'){
    if(!navigator.clipboard){notify('Copy is unavailable. Select the username to copy it.');return;}
    navigator.clipboard.writeText(data.handle).then(()=>notify('Username copied.'),()=>notify('Copy is unavailable. Select the username to copy it.'));
   }
  });
  root.addEventListener('change',event=>{
   const target=event.target;
   if(target.id==='native-photo'){saveAvatar(target.files[0],data,notify,()=>refresh('[data-action="profile-photo"]'));target.value='';}
   if(target.dataset.nativePref){
    data[target.dataset.nativePref]=target.checked;
    document.documentElement.classList.toggle('native-compact',data.compact);
    document.documentElement.classList.toggle('native-reduce',data.reduce);
    notify('Preference saved in this preview.');
   }
   if(target.name==='native-theme'){
    data.theme=target.value;
    useTheme(data.theme);
    refresh('[name="native-theme"]:checked');
    notify(data.theme+' theme selected.');
   }
  });
  root.addEventListener('submit',event=>{
   if(event.target.id!=='native-name')return;
   event.preventDefault();
   const input=root.querySelector('#native-display-name');
   if(!input.value.trim()){input.setCustomValidity('Enter a display name.');input.reportValidity();return;}
   data.name=input.value.trim();data.editing=false;
   refresh('[data-action="profile-edit"]');notify('Name updated in this preview.');
  });
  root.addEventListener('input',event=>{if(event.target.id==='native-display-name')event.target.setCustomValidity('');});
 }
 return {panel,defaults,connect};
})();
