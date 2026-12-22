const cfg=window.DS_CONFIG||{};
const ready=()=>cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.includes("PASTE_")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("PASTE_");
const sb=ready()?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
document.getElementById('year').textContent=new Date().getFullYear();
async function loadPublic(){
 if(!sb)return;
 const {data:reviews}=await sb.from('reviews').select('name,country,tour,rating,review,created_at').eq('status','approved').order('created_at',{ascending:false});
 const rbox=document.getElementById('public-reviews');
 rbox.innerHTML=reviews?.length?reviews.map(r=>`<article class="review"><div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div><b>${esc(r.name)}</b> · ${esc(r.country)}<p>${esc(r.review)}</p><small>${esc(r.tour)}</small></article>`).join(''):'<p class="muted">No published reviews yet.</p>';
 const {data:photos}=await sb.from('gallery').select('image_url,caption').order('created_at',{ascending:false});
 const gbox=document.getElementById('public-gallery');
 gbox.innerHTML=photos?.length?photos.map(p=>`<figure><img src="${attr(p.image_url)}" alt="${attr(p.caption||'DS Tours gallery photo')}"><figcaption>${esc(p.caption||'DS Tours')}</figcaption></figure>`).join(''):'<p class="muted">Gallery photos will appear here.</p>';
}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function attr(s=''){return esc(s);}
const form=document.getElementById('review-form');
form.addEventListener('submit',async e=>{
 e.preventDefault();const status=document.getElementById('review-status');
 if(!sb){status.textContent='Website setup is not finished yet. Please try again later.';return;}
 const f=new FormData(form);const row={name:f.get('name').trim(),country:f.get('country').trim(),tour:f.get('tour').trim(),rating:Number(f.get('rating')),review:f.get('review').trim(),status:'pending'};
 const {error}=await sb.from('reviews').insert(row);
 status.textContent=error?'Sorry, the review could not be submitted. Please try again.':'Thank you! Your review was submitted and is waiting for approval.';
 if(!error)form.reset();
});
loadPublic();