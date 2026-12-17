const icons={resize:'<rect x="3" y="4" width="13" height="13"/><path d="M8 20h12V8M7 8h5v5H7z"/>',brief:'<rect x="5" y="3" width="14" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/>',client:'<circle cx="12" cy="8" r="3"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6M18 5l2 2-2 2"/>',research:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M8 10h4M10 8v4"/>',html:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'};
icons.check=icons.brief;
document.querySelector('.filter[data-filter="all"] span').textContent=String(tools.length).padStart(2,'0');
const cards=document.querySelector('#cards'), search=document.querySelector('#search'), count=document.querySelector('#resultCount'),empty=document.querySelector('#empty'),modal=document.querySelector('#modal'); let active='all';
function setFilter(next){
  active=next;
  document.querySelectorAll('.filter').forEach(b=>{
    const on=b.dataset.filter===next;
    b.classList.toggle('active',on);
    b.setAttribute('aria-pressed',String(on));
  });
  render();
}
function render(){const q=search.value.toLowerCase().trim(); const result=tools.filter(x=>(active==='all'||x.category===active)&&[x.title,x.description,x.categoryLabel,x.kind,x.state,x.fmt,x.output].join(' ').toLowerCase().includes(q)); count.textContent=String(result.length).padStart(2,'0'); empty.hidden=result.length>0; cards.innerHTML=result.map(x=>`<article class="card"><div class="card-top"><div class="icon"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">${icons[x.id]}</svg></div><span class="category">${x.categoryLabel}</span></div><div class="tag-row"><span class="tag">${x.kind}</span><span class="state ${x.state.startsWith('Бета')?'beta':'demo'}">${x.state}</span></div><h3>${x.title}</h3><p class="description">${x.description}</p><div class="output"><span class="label">На выходе</span><p>${x.output}</p><div class="card-actions"><button type="button" class="open-card" data-id="${x.id}">${x.id==='brief'?'Открыть демо':'Как начать'} <span aria-hidden="true">+</span></button><a href="${x.file}" class="download" download>Скачать ${x.fmt} ↓</a></div></div></article>`).join('')}
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>setFilter(button.dataset.filter)));
document.querySelectorAll('[data-jump-filter]').forEach(link=>link.addEventListener('click',()=>setFilter(link.dataset.jumpFilter)));
search.addEventListener('input',render);
cards.addEventListener('click',e=>{const b=e.target.closest('.open-card');if(!b)return;const x=tools.find(t=>t.id===b.dataset.id);document.querySelector('#modal-content').innerHTML=`<h2 class="modal-title" id="modal-title">${x.title}</h2>${x.id==='brief'?`<p class="modal-desc">${x.description}</p>`:''}<span class="modal-status">${x.state}</span><p class="modal-desc">${x.status}</p><ol class="modal-steps">${x.steps.map(s=>`<li>${s}</li>`).join('')}</ol><div class="modal-output"><b>На выходе</b>${x.output}</div><div class="modal-actions"><button type="button" id="copyPrompt">${x.id==='check'?'Скопировать список':'Скопировать запрос'}</button><a href="${x.file}" download>Скачать ${x.fmt} ↓</a></div>`;
const field=document.createElement('textarea');
if(x.id==='brief'){
 modal.querySelectorAll('li').forEach(li=>{
 const label=document.createElement('label');
 label.innerHTML='<input type="checkbox"> ';
 label.append(li.textContent);li.replaceChildren(label);
 });
}
{
 const details=document.createElement('details');
 details.innerHTML=`<summary>${x.id==='check'?'Посмотреть чек-лист':'Посмотреть запрос'}</summary>`;
 field.value=x.prompt;field.readOnly=true;field.rows=9;
 field.setAttribute('aria-label','Текст запроса');
 field.style.width='100%';details.append(field);
 modal.querySelector('.modal-actions').before(details);
}
document.querySelector('#copyPrompt').onclick=async()=>{try{await navigator.clipboard.writeText(x.prompt);document.querySelector('#copyPrompt').textContent='Скопировано';const toast=document.querySelector('.toast');toast.textContent='Скопировано';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2500)}catch{if(field.parentElement){field.parentElement.open=true;field.select();document.querySelector('#copyPrompt').textContent='Скопируйте выделенный текст';return}document.querySelector('#copyPrompt').textContent='Не удалось скопировать'}};modal.showModal();modal.scrollTop=0});document.querySelector('.close').addEventListener('click',()=>modal.close());modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});render();
