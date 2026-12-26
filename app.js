(() => {
  "use strict";
  const SUPABASE_URL = "https://rwstrfuugsmsczkpuoey.supabase.co";
  const SUPABASE_KEY = "sb_publishable_afcByuN5moVm0LarYIYjpA_kShaGVw0";
  const API = SUPABASE_URL + "/functions/v1/";
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rupiah = (value) => new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value) || 0);
  const safeImage = (value) => {
    try { const url = new URL(String(value || "")); return ["https:","http:"].includes(url.protocol) ? url.href : ""; }
    catch (_) { return ""; }
  };
  async function callApi(name, method, payload) {
    const options = {method:method || "POST", headers:{"apikey":SUPABASE_KEY,"Content-Type":"application/json"}};
    if (payload !== undefined) options.body = JSON.stringify(payload);
    const response = await fetch(API + name, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.error || "Layanan MYREL sedang tidak tersedia. Coba lagi.");
    return data;
  }
  function initials(value) {
    return String(value || "MY").split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();
  }
  function renderGameCard(brand) {
    const image = safeImage(brand.image);
    const params = new URLSearchParams({brand_id:String(brand.brand_id),name:String(brand.name || "Game"),slug:String(brand.slug || brand.game_key || ""),image:safeImage(brand.image)});
    return '<a class="game-card" href="/game.html?' + params.toString() + '">' +
      '<div class="game-card-art">' + (image ? '<img src="' + esc(image) + '" alt="' + esc(brand.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' : '<span class="game-art-fallback">' + esc(initials(brand.name)) + '</span>') + '</div>' +
      '<div class="game-card-body"><small>' + esc(brand.type || brand.category || "Game digital") + '</small><h3>' + esc(brand.name) + '</h3><p>Pilih nominal top up</p>' +
      '<div class="game-card-foot"><span>Lihat produk</span><span class="card-arrow">↗</span></div></div></a>';
  }
  async function initHome() {
    const grid = $("gameGrid");
    if (!grid) return;
    const search = $("gameSearch");
    const count = $("gameCount");
    const state = $("gameState");
    let brands = [];
    function render() {
      const q = (search && search.value || "").trim().toLowerCase();
      const shown = brands.filter((b) => String(b.name || "").toLowerCase().includes(q) || String(b.type || "").toLowerCase().includes(q));
      count.textContent = String(shown.length) + " game";
      grid.innerHTML = shown.length ? shown.map(renderGameCard).join("") : '<div class="state-box" style="grid-column:1/-1"><strong>Game tidak ditemukan</strong>Coba kata pencarian lain.</div>';
    }
    if (search) search.addEventListener("input", render);
    try {
      const data = await callApi("melo_public_game_brands", "GET");
      brands = Array.isArray(data.brands) ? data.brands : [];
      brands.sort((a,b) => String(a.name || "").localeCompare(String(b.name || ""),"id"));
      if (!brands.length) {
        grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Belum ada game yang bisa ditampilkan</strong>Katalog supplier belum mengirim daftar game aktif.</div>';
        count.textContent = "0 game";
        return;
      }
      render();
    } catch (error) {
      count.textContent = "Tidak tersedia";
      grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Katalog belum dapat dimuat</strong>' + esc(error.message) + '</div>';
      if (state) { state.classList.remove("hidden"); state.innerHTML = '<strong>Periksa koneksi atau coba kembali.</strong>MYREL tidak menampilkan daftar produk contoh ketika katalog supplier gagal diakses.'; }
    }
    const year = $("year");
    if (year) year.textContent = String(new Date().getFullYear());
    const quick = $("quickTrack");
    if (quick) quick.addEventListener("submit", (event) => {
      event.preventDefault();
      const code = String(($("quickTrackCode") || {}).value || "").trim().toUpperCase();
      if (code) location.href = "/lacak.html?order=" + encodeURIComponent(code);
    });
  }

  async function initGame() {
    const grid = $("productGrid");
    if (!grid) return;
    const params = new URLSearchParams(location.search);
    const brandId = params.get("brand_id") || "";
    const gameName = params.get("name") || "Game";
    const brandSlug = params.get("slug") || "";
    if (!/^\d+$/.test(brandId)) {
      $("gameName").textContent = "Game tidak ditemukan";
      grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Link game tidak valid</strong>Kembali ke katalog dan pilih game lagi.</div>';
      return;
    }
    $("gameName").textContent = gameName;
    $("gameSubtitle").textContent = "Pilih salah satu produk yang tersedia untuk " + gameName + ".";
    $("breadcrumbGame").textContent = gameName;
    const heroImage = safeImage(params.get("image") || "");
    if (heroImage) $("gameHeroImage").innerHTML = '<img src="' + esc(heroImage) + '" alt="' + esc(gameName) + '">';
    else $("gameHeroImage").innerHTML = '<span class="game-art-fallback">' + esc(initials(gameName)) + '</span>';
    let products = [];
    let offset = 0;
    let hasMore = false;
    const limit = 100;
    const search = $("productSearch");
    const status = $("catalogStatus");
    const loadMore = $("loadMore");
    const dialog = $("productDialog");
    const fieldsArea = $("formFields");
    const form = $("orderForm");
    const formError = $("formError");
    const submitBtn = $("submitOrder");
    let selectedProduct = null;
    let busy = false;

    function renderProducts() {
      const q = (search && search.value || "").trim().toLowerCase();
      const shown = products.filter(p => String(p.name || "").toLowerCase().includes(q));
      status.textContent = shown.length + " produk ditampilkan";
      grid.innerHTML = shown.length ? shown.map((p) =>
        '<article class="product-card"><div class="product-icon" aria-hidden="true">◆</div><div class="product-content"><small>' + esc(p.category_name || "Produk game") + '</small><h3>' + esc(p.name) + '</h3><strong>' + rupiah(p.price) + '</strong></div><button class="product-pick" type="button" data-pick="' + esc(p.sku_code) + '" aria-label="Pilih ' + esc(p.name) + '">+</button></article>'
      ).join("") : '<div class="state-box" style="grid-column:1/-1"><strong>Produk tidak ditemukan</strong>Coba nama nominal lain.</div>';
      if (loadMore) loadMore.classList.toggle("hidden", !hasMore);
    }
    async function loadCatalog(reset) {
      if (reset) { offset = 0; products = []; grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Memuat produk supplier</strong><span class="loading-dots"><i></i><i></i><i></i></span></div>'; }
      if (loadMore) { loadMore.disabled = true; loadMore.textContent = "Memuat…"; }
      try {
        const data = await callApi("melo_catalog", "POST", {category:"Game",brand_id:brandId,limit:limit,offset:offset});
        const incoming = Array.isArray(data.products) ? data.products : [];
        products = products.concat(incoming);
        offset += incoming.length;
        hasMore = Boolean(data.has_more);
        if (!products.length) {
          grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Belum ada produk aktif</strong>Supplier belum menyediakan produk untuk game ini.</div>';
          status.textContent = "0 produk";
        } else renderProducts();
      } catch (error) {
        if (!products.length) grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Katalog gagal dimuat</strong>' + esc(error.message) + '</div>';
        else status.textContent = "Gagal memuat halaman berikutnya: " + error.message;
      } finally {
        if (loadMore) { loadMore.disabled = false; loadMore.textContent = "Muat produk lainnya"; }
      }
    }
    if (search) search.addEventListener("input", renderProducts);
    if (loadMore) loadMore.addEventListener("click", () => loadCatalog(false));
    grid.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-pick]");
      if (!button) return;
      selectedProduct = products.find(p => String(p.sku_code) === button.dataset.pick);
      if (!selectedProduct || busy) return;
      $("selectedProductName").textContent = selectedProduct.name;
      $("selectedProductPrice").textContent = rupiah(selectedProduct.price);
      $("formProductGame").textContent = gameName;
      fieldsArea.innerHTML = '<div class="state-box"><strong>Memuat form tujuan</strong><span class="loading-dots"><i></i><i></i><i></i></span></div>';
      formError.classList.remove("show");
      submitBtn.disabled = true;
      submitBtn.textContent = "Memuat form…";
      if (typeof dialog.showModal === "function") dialog.showModal();
      try {
        const data = await callApi("melo_product_form", "POST", {sku_code:selectedProduct.sku_code});
        const fields = Array.isArray(data.fields) ? data.fields : [];
        if (!fields.length) throw new Error("Form ID/tujuan untuk produk ini belum tersedia. Produk belum bisa dipesan.");
        fieldsArea.innerHTML = fields.map((field,index) => {
          const key = String(field.key || field.name || "field_" + index);
          const label = String(field.label || field.name || "Data pemain");
          const placeholder = String(field.placeholder || "");
          const required = Boolean(field.required) || index === 0;
          const options = Array.isArray(field.options) ? field.options : [];
          let control = "";
          if (options.length) {
            control = '<select id="playerField' + index + '" name="' + esc(key) + '" ' + (required ? "required" : "") + '><option value="">Pilih ' + esc(label) + '</option>' + options.map(opt => '<option value="' + esc(opt.value) + '">' + esc(opt.label) + '</option>').join("") + '</select>';
          } else {
            const type = ["number","email","tel"].includes(String(field.type).toLowerCase()) ? String(field.type).toLowerCase() : "text";
            control = '<input id="playerField' + index + '" name="' + esc(key) + '" type="' + type + '" placeholder="' + esc(placeholder || label) + '" ' + (required ? "required" : "") + ' maxlength="255" autocomplete="off">';
          }
          return '<div class="form-field"><label for="playerField' + index + '">' + esc(label) + (required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' + control + '</div>';
        }).join("");
        if (data.notice) $("formHelp").textContent = String(data.notice);
        else $("formHelp").textContent = "Pastikan ID/server tujuan benar. Pesanan akan dibuat berdasarkan data yang kamu isi.";
        submitBtn.disabled = false;
        submitBtn.textContent = "Buat pesanan";
      } catch (error) {
        fieldsArea.innerHTML = "";
        formError.textContent = error.message;
        formError.classList.add("show");
        submitBtn.disabled = true;
        submitBtn.textContent = "Produk belum bisa dipesan";
      }
    });
    $("closeDialog").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!selectedProduct || busy) return;
      busy = true;
      submitBtn.disabled = true;
      submitBtn.textContent = "Membuat pesanan…";
      formError.classList.remove("show");
      const formValues = {};
      new FormData(form).forEach((value,key) => { if (key !== "submit") formValues[key] = String(value).trim(); });
      try {
        const requestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ("xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c === "x" ? r : (r&3|8)).toString(16); }));
        const result = await callApi("myrel_manual_create_order", "POST", {
          sku_code:selectedProduct.sku_code,
          game_name:gameName,
          form_values:formValues,
          client_request_id:requestId
        });
        const target = new URL(result.payment_page || ("/topup-payment/?order=" + encodeURIComponent(result.order_code)), location.origin);
        if (target.origin !== location.origin) throw new Error("Tautan pembayaran tidak valid.");
        location.href = target.pathname + target.search;
      } catch (error) {
        formError.textContent = error.message;
        formError.classList.add("show");
        submitBtn.disabled = false;
        submitBtn.textContent = "Coba buat pesanan lagi";
        if (error.message.toLowerCase().includes("harga supplier")) loadCatalog(true);
      } finally {
        busy = false;
      }
    });
    await loadCatalog(true);
  }

  function paymentStatusLabel(value) {
    return ({pending:"Menunggu pembayaran",paid:"Pembayaran diterima",failed:"Pembayaran gagal",expired:"Kedaluwarsa",refunded:"Dana dikembalikan",not_configured:"Menunggu instruksi pembayaran"})[value] || value || "Belum diketahui";
  }
  function orderStatusLabel(value) {
    return ({pending:"Menunggu pembayaran",awaiting_payment:"Menunggu pembayaran",processing:"Sedang diproses",completed:"Selesai",success:"Selesai",failed:"Gagal",cancelled:"Dibatalkan",refunded:"Dikembalikan"})[value] || value || "Menunggu pembaruan";
  }
  async function fetchTrack(code) {
    return callApi("melo_public_track", "POST", {order_code:code});
  }
  function renderTrackResult(data, container) {
    const pStatus = data.payment_status || "not_configured";
    const oStatus = data.status || "pending";
    const statusClass = pStatus === "paid" ? (["completed","success"].includes(oStatus) ? "completed" : "paid") : (["failed","expired","refunded"].includes(pStatus) ? "failed" : "");
    const created = data.created_at ? new Date(data.created_at).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}) : "—";
    container.innerHTML =
      '<div class="result-top"><div class="order-code">' + esc(data.order_code) + '</div><span class="status-pill ' + statusClass + '">' + esc(paymentStatusLabel(pStatus)) + '</span></div>' +
      '<div class="result-grid">' +
      '<div class="result-item"><small>Game</small><strong>' + esc(data.game || "—") + '</strong></div>' +
      '<div class="result-item"><small>Produk</small><strong>' + esc(data.package_name || "—") + '</strong></div>' +
      '<div class="result-item"><small>Status pesanan</small><strong>' + esc(orderStatusLabel(oStatus)) + '</strong></div>' +
      '<div class="result-item"><small>Dibuat</small><strong>' + esc(created) + '</strong></div>' +
      '<div class="result-item total"><small>Total</small><strong>' + rupiah(data.price) + '</strong></div></div>' +
      '<div class="result-actions"><a class="btn" href="/topup-payment/?order=' + encodeURIComponent(data.order_code) + '">Buka halaman pembayaran</a><button class="btn btn-light" type="button" data-copy-order="' + esc(data.order_code) + '">Salin kode pesanan</button></div>';
  }
  async function initTrack() {
    const form = $("trackForm");
    if (!form) return;
    const input = $("trackCode");
    const result = $("trackResult");
    const errorBox = $("trackError");
    const button = $("trackSubmit");
    const params = new URLSearchParams(location.search);
    if (params.get("order")) input.value = params.get("order");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const code = String(input.value || "").trim().toUpperCase();
      if (!/^MYR-[A-Z0-9-]{8,40}$/.test(code)) {
        errorBox.textContent = "Format kode pesanan belum benar.";
        errorBox.classList.remove("hidden");
        result.classList.add("hidden");
        return;
      }
      button.disabled = true;
      button.textContent = "Memeriksa…";
      errorBox.classList.add("hidden");
      result.classList.add("hidden");
      try {
        const data = await fetchTrack(code);
        renderTrackResult(data,result);
        result.classList.remove("hidden");
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove("hidden");
      } finally {
        button.disabled = false;
        button.textContent = "Lacak pesanan";
      }
    });
    if (input.value) form.requestSubmit();
  }
  async function initPayment() {
    const code = new URLSearchParams(location.search).get("order") || "";
    $("paymentCode").textContent = code || "Kode pesanan tidak tersedia";
    const refreshButton = $("paymentRefresh");
    const errorBox = $("paymentError");
    const qr = $("paymentQr");
    const link = $("paymentLink");
    let busy = false;
    if (!/^MYR-[A-Z0-9-]{8,40}$/.test(code)) {
      $("paymentTitle").textContent = "Kode pesanan tidak valid";
      $("paymentText").textContent = "Buka halaman ini melalui proses checkout MYREL.";
      refreshButton.disabled = true;
      return;
    }
    async function refresh() {
      if (busy) return;
      busy = true;
      refreshButton.disabled = true;
      refreshButton.textContent = "Memeriksa…";
      errorBox.classList.add("hidden");
      qr.classList.add("hidden");
      link.classList.add("hidden");
      try {
        const data = await fetchTrack(code);
        const paymentStatus = data.payment_status || "not_configured";
        const orderStatus = data.status || "pending";
        $("paymentBadge").textContent = paymentStatusLabel(paymentStatus);
        $("paymentBadge").className = "status-pill" + (paymentStatus === "paid" ? " paid" : (["failed","expired","refunded"].includes(paymentStatus) ? " failed" : ""));
        $("paymentGame").textContent = data.game || "—";
        $("paymentProduct").textContent = data.package_name || "—";
        $("paymentAmount").textContent = rupiah(data.price);
        $("paymentOrderStatus").textContent = orderStatusLabel(orderStatus);
        $("paymentCreated").textContent = data.created_at ? new Date(data.created_at).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}) : "—";
        if (paymentStatus === "paid") {
          $("paymentTitle").textContent = "Pembayaran sudah diterima";
          $("paymentText").textContent = ["completed","success"].includes(orderStatus) ? "Top up telah ditandai selesai." : "Pembayaran terverifikasi. Pesanan sedang diproses atau menunggu pembaruan status.";
          $("paymentNotice").textContent = "Jangan melakukan pembayaran ulang. Gunakan kode pesanan ini untuk memeriksa pembaruan status.";
        } else if (["failed","expired","refunded"].includes(paymentStatus)) {
          $("paymentTitle").textContent = "Instruksi pembayaran tidak aktif";
          $("paymentText").textContent = "Jangan lakukan transfer baru menggunakan instruksi yang sudah tidak aktif.";
          $("paymentNotice").textContent = "Apabila kamu merasa sudah membayar, simpan bukti transaksi dan hubungi admin melalui kanal konsultasi resmi.";
        } else if (typeof data.payment_qr_url === "string" && data.payment_qr_url.startsWith(SUPABASE_URL + "/storage/v1/object/public/myrel-jb-images/topup-qris/")) {
          $("paymentTitle").textContent = "QRIS GoPay Merchant siap";
          $("paymentText").textContent = "Scan QRIS menggunakan aplikasi yang mendukung QRIS. Bayar dengan nominal persis seperti total pesanan.";
          qr.src = data.payment_qr_url;
          qr.classList.remove("hidden");
          $("paymentNotice").textContent = "Pastikan merchant dan nominal sesuai. Simpan bukti pembayaran. Pesanan diproses setelah admin memeriksa transaksi di GoPay Merchant.";
        } else if (typeof data.payment_url === "string" && data.payment_url.startsWith("https://gateway.emypedia.my.id/")) {
          $("paymentTitle").textContent = "Lanjutkan pembayaran";
          $("paymentText").textContent = "Gunakan tautan pembayaran resmi berikut.";
          link.href = data.payment_url;
          link.classList.remove("hidden");
          $("paymentNotice").textContent = "Selesaikan pembayaran melalui halaman provider. Jangan membagikan kode OTP atau kata sandi.";
        } else {
          $("paymentTitle").textContent = "Menunggu QRIS dari admin";
          $("paymentText").textContent = "Pesanan sudah tersimpan. QRIS belum dipasang admin. Jangan transfer ke rekening atau QR lain. Perbarui halaman ini setelah instruksi tersedia.";
          $("paymentNotice").textContent = "Pembayaran MYREL saat ini diperiksa manual melalui GoPay Merchant. Pesanan tidak dikirim ke supplier sebelum pembayaran diverifikasi.";
        }
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove("hidden");
        $("paymentTitle").textContent = "Belum dapat memuat pesanan";
        $("paymentText").textContent = "Periksa koneksi lalu coba perbarui status.";
      } finally {
        busy = false;
        refreshButton.disabled = false;
        refreshButton.textContent = "Perbarui status";
      }
    }
    refreshButton.addEventListener("click",refresh);
    $("copyPaymentCode").addEventListener("click",async()=>{
      try { await navigator.clipboard.writeText(code); $("copyPaymentCode").textContent="Tersalin"; }
      catch (_) { $("copyPaymentCode").textContent="Salin manual: " + code; }
    });
    await refresh();
    window.setInterval(refresh,20000);
  }
  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-copy-order]");
    if (!btn) return;
    const value = btn.getAttribute("data-copy-order");
    try { await navigator.clipboard.writeText(value); btn.textContent = "Tersalin"; }
    catch (_) { btn.textContent = value; }
  });
  const yearNode = $("year");
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());
  const page = document.body && document.body.dataset.page;
  if (page === "home") initHome();
  if (page === "game") initGame();
  if (page === "track") initTrack();
  if (page === "payment") initPayment();
})();