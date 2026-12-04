'use strict';
const $ = (s) => document.querySelector(s);
const menu = $('#menu'), links = $('#navlinks');
menu.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
links.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){links.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus();}});
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelectorAll('.project').forEach(p=>p.hidden=b.dataset.filter!=='all'&&!p.dataset.kind.split(' ').includes(b.dataset.filter));}));
$('#year').textContent=new Date().getFullYear();
const back=$('#backtop');back.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
function update(){const y=window.scrollY,h=document.documentElement.scrollHeight-innerHeight;$('#progress').style.width=(h>0?100*y/h:0)+'%';back.hidden=y<600;let current='';links.querySelectorAll('a').forEach(a=>{const s=$(a.getAttribute('href'));if(s&&s.getBoundingClientRect().top<=140)current=a.getAttribute('href');});links.querySelectorAll('a').forEach(a=>{a.classList.toggle('active',a.getAttribute('href')===current);if(a.getAttribute('href')===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();
const form=$('#service-form');
// PHP submits normally: never intercept its POST.
if(form && form.dataset.mode==='static'){
 form.hidden=false;
 form.addEventListener('submit',e=>{e.preventDefault();const fields=new FormData(form);const desc=form.elements.project_description,phone=form.elements.phone,name=form.elements.full_name;name.setCustomValidity(name.value.trim()?'':'Enter your full name.');desc.setCustomValidity(desc.value.trim().length>=20?'':'Describe the project in at least 20 characters.');phone.setCustomValidity(!phone.value.trim()||(/^[+0-9 ()-]+$/.test(phone.value.trim())&&phone.value.replace(/\D/g,'').length>=8)?'':'Enter a valid phone number.');if(!form.reportValidity())return;const body=Array.from(fields,([k,v])=>k.replaceAll('_',' ')+': '+String(v).trim()).join('\n');const url='mailto:donia.mabrouk@outlook.com?subject='+encodeURIComponent('Portfolio service request')+'&body='+encodeURIComponent(body);const status=$('#form-status');status.replaceChildren(document.createTextNode('Draft ready. Nothing has been sent. '));const a=document.createElement('a');a.href=url;a.textContent='Open email draft ↗';status.append(a);window.location.href=url;});
 form.querySelectorAll('input,textarea').forEach(el=>el.addEventListener('input',()=>el.setCustomValidity('')));
}
