const games = [
  {name:'Free Fire',category:'Mobile',tag:'BERTAHAN HIDUP',mark:'FF',desc:'Informasi diamond akan tersedia setelah pemasok siap.'},
  {name:'Mobile Legends',category:'Mobile',tag:'ARENA PERTARUNGAN',mark:'ML',desc:'Informasi diamond akan tersedia setelah pemasok siap.'},
  {name:'PUBG Mobile',category:'Mobile',tag:'BERTAHAN HIDUP',mark:'PUBG',desc:'Informasi UC akan tersedia setelah pemasok siap.'},
  {name:'Roblox',category:'Mobile',tag:'DUNIA KREASI',mark:'R',desc:'Informasi Robux akan tersedia setelah pemasok siap.'},
  {name:'Genshin Impact',category:'Lainnya',tag:'PETUALANGAN RPG',mark:'GI',desc:'Informasi Genesis Crystal akan tersedia setelah pemasok siap.'},
  {name:'Call of Duty Mobile',category:'Mobile',tag:'TEMBAK-MENEMBAK',mark:'COD',desc:'Informasi CP akan tersedia setelah pemasok siap.'}
];
let activeFilter = 'Semua';
const grid = document.getElementById('gameGrid');
const search = document.getElementById('searchInput');
const toast = document.getElementById('toast');
function renderGames(){
  const q = search.value.trim().toLowerCase();
  const shown = games.filter(g => (activeFilter==='Semua'||g.category===activeFilter) && g.name.toLowerCase().includes(q));
  document.getElementById('gameCount').textContent = String(shown.length).padStart(2,'0');
  grid.innerHTML = shown.length ? shown.map(g => `<article class="game-card"><div class="game-icon" aria-hidden="true">${g.mark}</div><div class="game-info"><small>${g.tag}</small><h3>${g.name}</h3><p>${g.desc}</p><button type="button" data-game="${g.name}">LIHAT DAFTAR PRODUK ↗</button></div></article>`).join('') : '<div class="empty">Game tidak ditemukan. Coba kata pencarian lain.</div>';
}
document.getElementById('filters').addEventListener('click', e => {
  const btn = e.target.closest('[data-filter]'); if(!btn) return;
  activeFilter = btn.dataset.filter;
  document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===btn)); renderGames();
});
search.addEventListener('input',renderGames);
grid.addEventListener('click',e=>{
  const btn=e.target.closest('[data-game]'); if(!btn) return;
  toast.textContent = `${btn.dataset.game}: daftar produk dan pemesanan akan tersedia setelah MYREL terhubung dengan pemasok.`;
  toast.classList.add('show'); clearTimeout(window.myrelToastTimer); window.myrelToastTimer=setTimeout(()=>toast.classList.remove('show'),3500);
});
document.getElementById('year').textContent = new Date().getFullYear();
renderGames();
