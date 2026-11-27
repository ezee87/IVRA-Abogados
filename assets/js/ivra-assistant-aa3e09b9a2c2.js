import config from '/assets/js/ivra-config-91cd04e28d03.js';
import { areas, plazos, preferencias, mensaje } from '/assets/js/ivra-consultas-data-22212ef6ae34.mjs';
const triggers = [...document.querySelectorAll('[data-ivra-open]')];
import '/assets/js/ivra-whatsapp-ef1e4ab2d400.js';
for (const a of document.querySelectorAll('[data-ivra-email]')) a.href='mailto:'+config.correo;
const dialog=document.createElement('dialog');
dialog.className='ivra-assistant'; dialog.setAttribute('aria-labelledby','ivra-assistant-title');
dialog.innerHTML='<button type="button" class="ivra-close">Cerrar</button><h2 id="ivra-assistant-title">Cuéntenos su caso</h2><p id="ivra-progress" role="status"></p><form novalidate><div id="ivra-step"></div><p class="ivra-error" aria-live="polite"></p><div class="ivra-actions"><button class="button" type="button" id="ivra-back">Atrás</button><button class="button" type="submit" id="ivra-next">Siguiente</button></div></form>';
document.body.append(dialog);
const form=dialog.querySelector('form'), panel=dialog.querySelector('#ivra-step'), back=dialog.querySelector('#ivra-back'), next=dialog.querySelector('#ivra-next'), error=dialog.querySelector('.ivra-error');
let step=0, opener=null, answers={};
const keys=['area','tipo','plazo','preferencia'];
const titles=['Área','Tipo de asunto','Plazo','Preferencia de contacto'];
function choices(){return [Object.values(areas).map(a=>a[0]), [...(Object.values(areas).find(a=>a[0]===answers.area)?.slice(1)||[]),'Otro asunto del área'], plazos, preferencias][step];}
function render(focus=true){
 error.textContent=''; panel.replaceChildren(); back.hidden=step===0;next.hidden=step===4;
 dialog.querySelector('#ivra-progress').textContent=step===4?'Paso 4 de 4 · Resumen':`Paso ${step+1} de 4`;
 if(step<4){const field=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=titles[step];field.append(legend);
 choices().forEach((value,i)=>{const label=document.createElement('label');label.className='ivra-option';const input=document.createElement('input');input.type='radio';input.name=keys[step];input.value=value;input.required=true;input.checked=answers[keys[step]]===value;label.append(input,document.createTextNode(value));field.append(label);});panel.append(field);
 }else{const dl=document.createElement('dl');keys.forEach((key,i)=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=titles[i];dd.textContent=answers[key];dl.append(dt,dd);});panel.append(dl);
 const notice=document.createElement('p');notice.textContent='Por privacidad, no incluya detalles de su caso en este primer mensaje. Este sitio es una demostración y no presta servicios legales.';panel.append(notice);
 const privacy=document.createElement('a');privacy.href='/aviso-de-privacidad/';privacy.textContent='Aviso de privacidad';panel.append(privacy);
 const actions=document.createElement('div');actions.className='ivra-actions';const body=mensaje(answers);
 for(const [label,url] of [['Abrir WhatsApp','https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(body)],['Enviar por correo','mailto:'+config.correo+'?subject='+encodeURIComponent('Consulta: '+answers.area)+'&body='+encodeURIComponent(body)]]){const a=document.createElement('a');a.className='button';a.textContent=label;a.href=url;if(label==='Abrir WhatsApp'){a.target='_blank';a.rel='noopener';}a.addEventListener('click',()=>{fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...answers,origen:location.pathname}),keepalive:true}).catch(()=>{});});actions.append(a);}panel.append(actions);
 }
 if(focus){const target=panel.querySelector('input:checked')||panel.querySelector('input')||panel.querySelector('a');target?.focus();}
}
function open(trigger,slug){opener=trigger;answers={};step=0;if(areas[slug]){answers.area=areas[slug][0];step=1;}render(false);dialog.showModal();(panel.querySelector('input:checked')||panel.querySelector('input')).focus();}
triggers.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open(a);}));
dialog.querySelector('.ivra-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>opener?.focus());
// Native dialog makes the background inert; wrap Tab explicitly as well.
dialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const nodes=[...dialog.querySelectorAll('button,a[href],input')].filter(n=>!n.hidden&&n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
form.addEventListener('submit',e=>{e.preventDefault();if(step>=4)return;const selected=form.querySelector('input:checked');if(!selected){error.textContent='Seleccione una opción para continuar.';return;}if(step===0&&answers.area!==selected.value)delete answers.tipo;answers[keys[step]]=selected.value;step++;render();});
back.addEventListener('click',()=>{const selected=form.querySelector('input:checked');if(step<4&&selected)answers[keys[step]]=selected.value;step--;render();});
const slug=new URLSearchParams(location.search).get('area');if(location.pathname==='/contacto/'&&areas[slug])open(document.querySelector('.ivra-contact [data-ivra-open]'),slug);
