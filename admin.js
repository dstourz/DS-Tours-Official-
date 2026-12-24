const cfg=window.DS_CONFIG||{};
const ready=()=>cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.includes("PASTE_")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_");
const sb=ready()?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(id,msg){$(id).textContent=msg;}
$('google-login').onclick=async()=>{if(!sb){status('login-status','Setup is not complete. Follow SETUP-GUIDE.txt first.');return;}const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.href}});if(error)status('login-status',error.message);};
$('logout').onclick=async()=>{await sb.auth.signOut();location.reload();};
async function checkUser(){if(!sb){status('login-status','Add your Supabase project URL and anon key in config.js.');return;}const {data:{session}}=await sb.auth.getSession();if(session)showDashboard(session.user);else{$('login-panel').hidden=false;$('dashboard').hidden=true;}}
async function showDashboard(user){
 if((user.email||'').toLowerCase()!==(cfg.ADMIN_EMAIL||'').toLowerCase()){status('login-status','This Google account is not authorized as the DS Tours admin.');await sb.auth.signOut();return;}
 $('login-panel').hidden=true;$('dashboard').hidden=false;status('signed-in','Signed in as '+user.email);await Promise.all([loadReviews('pending','pending-reviews',true),loadReviews('approved','approved-reviews',false),loadGallery()]);
}
async function loadReviews(state,target,actions){
 const {data,error}=await sb.from('reviews').select('*').eq('status',state).order('created_at',{ascending:false});const el=$(target);
 if(error){el.textContent='Could not load reviews: '+error.message;return;}
 if(!data?.length){el.innerHTML='<p class="muted">No '+state+' reviews.</p>';return;}
 el.innerHTML=data.map(r=>`<article class="admin-review"><div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><b>${esc(r.name)}</b> · ${esc(r.country)}<p>${esc(r.review)}</p><small>${esc(r.tour)}</small>${actions?`<div class="action-row"><button data-approve="${r.id}" class="button small">Approve</button><button data-reject="${r.id}" class="button small danger">Reject</button></div>`:''}</article>`).join('');
 el.querySelectorAll('[data-approve]').forEach(b=>b.onclick=()=>changeReview(b.dataset.approve,'approved'));
 el.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>changeReview(b.dataset.reject,'rejected'));
}
async function changeReview(id,newStatus){const {error}=await sb.from('reviews').update({status:newStatus}).eq('id',id);if(error)alert(error.message);else await Promise.all([loadReviews('pending','pending-reviews',true),loadReviews('approved','approved-reviews',false)]);}
$('photo-form').onsubmit=async e=>{e.preventDefault();const files=[...$('photo-files').files];if(!files.length)return;status('photo-status','Uploading…');
 for(const file of files){const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');const path=`${crypto.randomUUID()}.${ext}`;const {error}=await sb.storage.from('gallery').upload(path,file,{upsert:false,contentType:file.type});if(error){status('photo-status','Upload failed: '+error.message);return;}const {data}=sb.storage.from('gallery').getPublicUrl(path);const {error:dbError}=await sb.from('gallery').insert({image_url:data.publicUrl,caption:$('photo-caption').value.trim()});if(dbError){status('photo-status','Photo uploaded but could not save its caption: '+dbError.message);return;}}
 $('photo-form').reset();status('photo-status','Photos uploaded successfully.');await loadGallery();
};
async function loadGallery(){const {data,error}=await sb.from('gallery').select('*').order('created_at',{ascending:false});const el=$('admin-gallery');if(error){el.textContent=error.message;return;}el.innerHTML=data?.length?data.map(p=>`<figure><img src="${esc(p.image_url)}" alt=""><figcaption>${esc(p.caption||'')} <button class="text-button" data-delete="${p.id}" data-url="${esc(p.image_url)}">Delete</button></figcaption></figure>`).join(''):'<p class="muted">No photos uploaded yet.</p>';el.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this photo?'))return;const url=new URL(b.dataset.url);const path=url.pathname.split('/storage/v1/object/public/gallery/')[1];if(path)await sb.storage.from('gallery').remove([decodeURIComponent(path)]);const {error}=await sb.from('gallery').delete().eq('id',b.dataset.delete);if(error)alert(error.message);else loadGallery();});}
if(sb)sb.auth.onAuthStateChange((_event,session)=>{if(session)showDashboard(session.user);else{$('login-panel').hidden=false;$('dashboard').hidden=true;}});
checkUser();