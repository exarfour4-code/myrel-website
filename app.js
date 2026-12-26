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
    if (!/^\d+$/.test(brandId)) {
      $("gameName").textContent = "Game tidak ditemukan";
      grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Link game tidak valid</strong>Kembali ke katalog dan pilih game lagi.</div>';
      return;
    }
    $("gameName").textContent = gameName;
    $("gameSubtitle").textContent = "Pilih salah satu produk yang tersedia untuk " + gameName + ".";
    $("breadcrumbGame").textContent = gameName;
    document.title = gameName + " — MYREL STORE";
    const heroImage = safeImage(params.get("image") || "");
    if (heroImage) $("gameHeroImage").innerHTML = '<img src="' + esc(heroImage) + '" alt="' + esc(gameName) + '">';
    else $("gameHeroImage").innerHTML = '<span class="game-art-fallback">' + esc(initials(gameName)) + '</span>';

    const CODASHOP_PACKS = {
      "5249":[5,12,50,70,140,355,720,1450,2180,3640,7290,36500,73100],
      "1":[5,12,19,28,44,59,85,170,240,296,408,568,875,2010,4830]
    };
    const ML_BONUS = {
      12:"11 + 1 bonus",19:"17 + 2 bonus",28:"25 + 3 bonus",44:"40 + 4 bonus",
      59:"53 + 6 bonus",85:"77 + 8 bonus",170:"154 + 16 bonus",240:"217 + 23 bonus",
      296:"256 + 40 bonus",408:"367 + 41 bonus",568:"503 + 65 bonus",875:"774 + 101 bonus",
      2010:"1.708 + 302 bonus",4830:"4.003 + 827 bonus"
    };
    const codashopPackMode = Object.prototype.hasOwnProperty.call(CODASHOP_PACKS,String(brandId));
    let products = [];
    let offset = 0;
    let hasMore = false;
    let busy = false;
    const limit = codashopPackMode ? 500 : 100;
    const search = $("productSearch");
    const status = $("catalogStatus");
    const loadMore = $("loadMore");
    const dialog = $("productDialog");
    const fieldsArea = $("formFields");
    const form = $("orderForm");
    const formError = $("formError");
    const submitBtn = $("submitOrder");
    let selectedProduct = null;
    let checkoutBusy = false;

    function diamondQuantity(product) {
      const name = String(product.name || "").trim();
      const type = String(product.type_name || "").trim().toLowerCase();
      if (!/diamond/.test(type) || !/^[\d,.]+\s+diamonds?$/i.test(name)) return null;
      const match = name.match(/[\d,.]+/);
      return match ? Number(match[0].replace(/\D/g,"")) : null;
    }
    function productGroups() {
      if (codashopPackMode) {
        const groups = [];
        for (const quantity of CODASHOP_PACKS[String(brandId)]) {
          const matches = products.filter(p => diamondQuantity(p) === quantity);
          const product = matches.reduce((best,p) => !best || Number(p.price) < Number(best.price) ? p : best, null);
          const label = quantity.toLocaleString("en-US") + " Diamonds";
          groups.push({
            key:"diamond-" + quantity,kind:"diamonds",name:label,
            product:product ? {...product,_displayName:label} : null,
            price:product ? Number(product.price) : null,
            bonus:String(brandId) === "1" ? (ML_BONUS[quantity] || "") : "",
            qty:quantity,available:Boolean(product)
          });
        }
        if (String(brandId) === "1") {
          const passes = products.filter(p =>
            String(p.type_name || "").trim().toLowerCase() === "weekly diamond pass" &&
            String(p.name || "").trim().toLowerCase() === "weekly diamond pass"
          );
          const product = passes.reduce((best,p) => !best || Number(p.price) < Number(best.price) ? p : best, null);
          groups.push({
            key:"weekly-pass",kind:"weekly",name:"Weekly Diamond Pass",
            product:product ? {...product,_displayName:"Weekly Diamond Pass"} : null,
            price:product ? Number(product.price) : null,bonus:"",
            available:Boolean(product)
          });
        }
        return groups;
      }
      const grouped = new Map();
      for (const product of products) {
        const name = String(product.name || "").trim();
        const type = String(product.type_name || product.category_name || "Produk").trim();
        if (!name) continue;
        const key = (type + "|" + name).toLowerCase();
        const current = grouped.get(key);
        if (!current) {
          grouped.set(key,{key:key,kind:type.toLowerCase(),name:name,product:product,price:Number(product.price),available:true});
        } else if (Number(product.price) < current.price) {
          current.product = product;
          current.price = Number(product.price);
        }
      }
      return [...grouped.values()].sort((a,b) => a.price - b.price);
    }
    function renderProducts() {
      const query = (search && search.value || "").trim().toLowerCase();
      const groups = productGroups().filter(group =>
        !query || group.name.toLowerCase().includes(query) ||
        String(group.product && group.product.sku_code || "").toLowerCase().includes(query)
      );
      const available = groups.filter(group => group.available).length;
      status.textContent = codashopPackMode
        ? available + " dari " + groups.length + " pilihan tersedia"
        : groups.length + " produk ditampilkan";
      grid.innerHTML = groups.length ? groups.map(group => {
        const ready = Boolean(group.product);
        const category = group.kind === "weekly" ? "Weekly pass" : (group.kind === "diamonds" ? "Diamond" : String(group.product && (group.product.type_name || group.product.category_name) || "Produk game"));
        const detail = group.bonus ? '<div class="product-bonus">' + esc(group.bonus) + '</div>' :
          (ready ? '<div class="product-bonus">' + esc(group.product.sku_code) + '</div>' : '<div class="product-bonus">Belum tersedia dari supplier</div>');
        return '<article class="product-card' + (ready ? '' : ' unavailable') + '">' +
          '<div class="product-icon" aria-hidden="true">' + (group.kind === "diamonds" || group.kind === "weekly" ? '◆' : '◇') + '</div>' +
          '<div class="product-content"><small>' + esc(category) + '</small><h3>' + esc(group.name) + '</h3>' + detail +
          '<strong>' + (ready ? rupiah(group.price) : 'Belum tersedia') + '</strong></div>' +
          '<button class="product-pick" type="button" ' + (ready ? 'data-pick="' + esc(group.product.sku_code) + '"' : 'disabled aria-label="Belum tersedia"') + '>' + (ready ? '+' : '—') + '</button>' +
          '</article>';
      }).join("") : '<div class="state-box" style="grid-column:1/-1"><strong>Produk tidak ditemukan</strong>Coba nama nominal lain.</div>';
      if (loadMore) loadMore.classList.toggle("hidden",!hasMore);
    }
    async function loadCatalog(reset) {
      if (busy) return;
      busy = true;
      if (reset) {
        offset = 0;
        products = [];
        hasMore = false;
        grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Memuat pilihan supplier</strong><span class="loading-dots"><i></i><i></i><i></i></span></div>';
      }
      if (loadMore) { loadMore.disabled = true; loadMore.textContent = "Memuat…"; }
      try {
        let pages = 0;
        const maxPages = codashopPackMode ? 5 : 1;
        do {
          const data = await callApi("melo_catalog","POST",{category:"Game",brand_id:String(brandId),limit:limit,offset:offset});
          const incoming = Array.isArray(data.products) ? data.products : [];
          products = products.concat(incoming);
          offset += incoming.length;
          hasMore = Boolean(data.has_more);
          pages++;
          if (!incoming.length) hasMore = false;
        } while (hasMore && pages < maxPages);
        renderProducts();
        if (!products.length && !codashopPackMode) {
          grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Belum ada produk aktif</strong>Supplier belum menyediakan produk untuk game ini.</div>';
          status.textContent = "0 produk";
        }
      } catch (error) {
        if (!products.length && !codashopPackMode) grid.innerHTML = '<div class="state-box" style="grid-column:1/-1"><strong>Katalog gagal dimuat</strong>' + esc(error.message) + '</div>';
        else status.textContent = "Gagal memuat katalog: " + error.message;
      } finally {
        busy = false;
        if (loadMore) { loadMore.disabled = false; loadMore.textContent = "Muat produk lainnya"; }
      }
    }
    if (search) search.addEventListener("input",renderProducts);
    if (loadMore) loadMore.addEventListener("click",() => loadCatalog(false));
    grid.addEventListener("click",async(event) => {
      const button = event.target.closest("[data-pick]");
      if (!button || checkoutBusy) return;
      const group = productGroups().find(item => item.product && String(item.product.sku_code) === button.dataset.pick);
      if (!group || !group.product) return;
      selectedProduct = {...group.product,_displayName:group.name};
      $("selectedProductName").textContent = selectedProduct._displayName || selectedProduct.name;
      $("selectedProductPrice").textContent = rupiah(selectedProduct.price);
      $("formProductGame").textContent = gameName;
      fieldsArea.innerHTML = '<div class="state-box"><strong>Memuat form tujuan</strong><span class="loading-dots"><i></i><i></i><i></i></span></div>';
      formError.classList.remove("show");
      submitBtn.disabled = true;
      submitBtn.textContent = "Memuat form…";
      if (typeof dialog.showModal === "function") dialog.showModal();
      try {
        const data = await callApi("melo_product_form","POST",{sku_code:selectedProduct.sku_code});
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
            control = '<select id="playerField' + index + '" name="' + esc(key) + '" ' + (required ? "required" : "") + '><option value="">Pilih ' + esc(label) + '</option>' + options.map(option => '<option value="' + esc(option.value) + '">' + esc(option.label) + '</option>').join("") + '</select>';
          } else {
            const type = ["number","email","tel"].includes(String(field.type || "").toLowerCase()) ? String(field.type).toLowerCase() : "text";
            control = '<input id="playerField' + index + '" name="' + esc(key) + '" type="' + type + '" placeholder="' + esc(placeholder || label) + '" ' + (required ? "required" : "") + ' maxlength="255" autocomplete="off">';
          }
          return '<div class="form-field"><label for="playerField' + index + '">' + esc(label) + (required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' + control + '</div>';
        }).join("");
        $("formHelp").textContent = data.notice ? String(data.notice) : "Pastikan ID/server tujuan benar. Pesanan dibuat berdasarkan data yang kamu isi.";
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
    $("closeDialog").addEventListener("click",() => dialog.close());
    dialog.addEventListener("click",(event) => { if (event.target === dialog) dialog.close(); });
    form.addEventListener("submit",async(event) => {
      event.preventDefault();
      if (!selectedProduct || checkoutBusy) return;
      checkoutBusy = true;
      submitBtn.disabled = true;
      submitBtn.textContent = "Membuat pesanan…";
      formError.classList.remove("show");
      const values = {};
      new FormData(form).forEach((value,key) => { values[key] = String(value).trim(); });
      try {
        const requestId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c => { const r = Math.random()*16|0; return (c === "x" ? r : (r&3|8)).toString(16); });
        const result = await callApi("myrel_manual_create_order","POST",{
          sku_code:selectedProduct.sku_code,game_name:gameName,form_values:values,client_request_id:requestId
        });
        const target = new URL(result.payment_page || ("/topup-payment/?order=" + encodeURIComponent(result.order_code)),location.origin);
        if (target.origin !== location.origin) throw new Error("Tautan pembayaran tidak valid.");
        location.href = target.pathname + target.search;
      } catch (error) {
        formError.textContent = error.message;
        formError.classList.add("show");
        submitBtn.disabled = false;
        submitBtn.textContent = "Coba buat pesanan lagi";
        if (String(error.message).toLowerCase().includes("harga supplier")) loadCatalog(true);
      } finally {
        checkoutBusy = false;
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