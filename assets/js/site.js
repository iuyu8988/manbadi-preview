(() => {
  const html = document.documentElement;
  html.classList.remove('no-js');
  html.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* Header stuck state via sentinel */
  const header = $('.site-header');
  const sentinel = $('.scroll-sentinel');
  if (header && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-stuck', !entry.isIntersecting);
    }, { rootMargin: '-1px 0px 0px 0px' }).observe(sentinel);
  }

  /* Dropdown menus */
  const dropdowns = $$('.nav-dropdown');
  document.addEventListener('click', (e) => {
    dropdowns.forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') dropdowns.forEach((d) => { if (d.open) { d.open = false; d.querySelector('summary')?.focus(); } });
  });

  /* Scroll reveal */
  const revealEls = $$('.reveal, .reveal-img');
  if (revealEls.length && 'IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* Hero pointer parallax */
  const heroVisual = $('.hero-visual');
  if (heroVisual && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    const frameImg = $('.hero-frame img', heroVisual);
    const floatCard = $('.hero-float', heroVisual);
    let raf = null;
    heroVisual.addEventListener('pointermove', (e) => {
      const r = heroVisual.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (frameImg) frameImg.style.transform = `scale(1.035) translate3d(${x * -8}px, ${y * -8}px, 0)`;
        if (floatCard) floatCard.style.transform = `translate3d(${x * 10}px, ${y * 10}px, 0)`;
      });
    });
    heroVisual.addEventListener('pointerleave', () => {
      if (frameImg) frameImg.style.transform = '';
      if (floatCard) floatCard.style.transform = '';
    });
  }

  /* Mobile menu */
  const mobileMenu = $('.mobile-menu');
  const menuToggles = $$('[data-menu-open]');
  const menuClose = $('[data-menu-close]');
  function setMenu(open) {
    if (!mobileMenu) return;
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('no-scroll', open);
    if (open) { menuClose?.focus(); } else { menuToggles[0]?.focus(); }
  }
  menuToggles.forEach((b) => b.addEventListener('click', () => setMenu(true)));
  menuClose?.addEventListener('click', () => setMenu(false));
  $$('.mobile-menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu?.classList.contains('is-open')) setMenu(false);
  });

  /* Cart */
  const CART_KEY = 'manbadi_cart_v1';
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  const overlay = $('.cart-overlay');
  const drawer = $('.cart');
  const cartItemsEl = $('.cart-items');
  const cartSubtotalEl = $('[data-cart-subtotal]');
  const cartCountEls = $$('[data-cart-count]');
  const cartTitle = $('[data-cart-title]');
  let lastFocus = null;

  function money(n) { return '$' + Number(n).toFixed(2).replace(/\.00$/, ''); }
  function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }
  function cartCount() { return cart.reduce((sum, item) => sum + (item.qty || 1), 0); }
  function cartSubtotal() { return cart.reduce((sum, item) => sum + Number(item.price) * (item.qty || 1), 0); }

  function renderCart() {
    const count = cartCount();
    cartCountEls.forEach((el) => { el.textContent = String(count); });
    if (cartTitle) cartTitle.textContent = `Your bag (${count})`;
    if (!cartItemsEl) return;
    if (!cart.length) {
      cartItemsEl.innerHTML = '<p class="cart-empty">Your bag is empty. Start with a piece you will layer every day.</p>';
    } else {
      cartItemsEl.innerHTML = cart.map((item) => `
        <article class="cart-item" data-cart-id="${item.id}">
          <img src="${item.image}" alt="${item.name}" loading="lazy">
          <div>
            <h3 class="cart-item-name">${item.name}</h3>
            <p class="cart-item-meta">${item.meta || ''}${item.qty > 1 ? ` / Qty ${item.qty}` : ''}</p>
            <div class="cart-item-row">
              <span class="product-price">${money(item.price * (item.qty || 1))}</span>
              <button class="cart-remove" type="button" data-remove-id="${item.id}">Remove</button>
            </div>
          </div>
        </article>`).join('');
    }
    if (cartSubtotalEl) cartSubtotalEl.textContent = money(cartSubtotal());
  }

  function openCart() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.add('is-open');
    overlay?.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    $('.cart-close', drawer)?.focus();
  }
  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    overlay?.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    lastFocus?.focus?.();
  }
  function addToCart(item) {
    const found = cart.find((c) => c.id === item.id);
    if (found) found.qty = (found.qty || 1) + (item.qty || 1);
    else cart.push({ ...item, qty: item.qty || 1 });
    saveCart(); renderCart(); openCart();
  }
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      e.preventDefault();
      const d = addBtn.dataset;
      addToCart({ id: d.id || 'piece-' + d.name, name: d.name, meta: d.meta || '', price: Number(d.price), image: d.image, qty: Number(d.qty || 1) });
    }
    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      cart = cart.filter((c) => c.id !== removeBtn.dataset.removeId);
      saveCart(); renderCart();
    }
    if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openCart(); }
    if (e.target.closest('[data-cart-close]')) closeCart();
    if (e.target.closest('[data-checkout]')) {
      const note = $('.cart-note');
      if (note) note.textContent = 'Checkout is disabled in this preview. In WordPress this button opens the WooCommerce checkout.';
    }
  });
  overlay?.addEventListener('click', closeCart);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('is-open')) closeCart();
  });
  renderCart();

  /* Product rail */
  $$('[data-rail]').forEach((wrap) => {
    const rail = $('.rail', wrap) || wrap;
    const prev = $('[data-rail-prev]', wrap);
    const next = $('[data-rail-next]', wrap);
    const bar = $('.rail-progress span', wrap);
    function update() {
      const max = rail.scrollWidth - rail.clientWidth;
      if (bar) {
        const ratio = rail.clientWidth / rail.scrollWidth;
        bar.style.width = Math.max(8, ratio * 100) + '%';
        const x = max > 0 ? rail.scrollLeft / max : 0;
        bar.style.transform = `translateX(${x * (100 / Math.max(ratio, 0.08) - 100)}%)`;
      }
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max - 2;
    }
    prev?.addEventListener('click', () => rail.scrollBy({ left: -Math.max(240, rail.clientWidth * 0.72), behavior: reduceMotion ? 'auto' : 'smooth' }));
    next?.addEventListener('click', () => rail.scrollBy({ left: Math.max(240, rail.clientWidth * 0.72), behavior: reduceMotion ? 'auto' : 'smooth' }));
    let ticking = false;
    rail.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* Stack Lab */
  const lab = $('[data-lab]');
  if (lab) {
    const imgBase = lab.dataset.base || 'assets/img/';
    const groups = {
      base: [
        { id: 'torino', name: 'Torino Twisted', price: 64, image: imgBase + 'bracelet-silver-twist.webp', meta: 'Silver finish / 16 + 3 cm' },
        { id: 'capri', name: 'Capri Rope', price: 58, image: imgBase + 'bracelet-two-tone.webp', meta: 'Two-tone finish / 16 + 3 cm' },
        { id: 'siena', name: 'Siena Tennis', price: 96, image: imgBase + 'bracelet-tennis.webp', meta: 'Silver finish / 17 + 2 cm' }
      ],
      layer: [
        { id: 'amalfi', name: 'Amalfi Stack', price: 72, image: imgBase + 'bracelet-stack-silver.webp', meta: 'Silver finish / set of 3' },
        { id: 'verona', name: 'Verona Gold Stack', price: 74, image: imgBase + 'bracelet-gold-stack.webp', meta: 'Gold finish / 16 + 3 cm' },
        { id: 'bologna', name: 'Bologna Chain', price: 52, image: imgBase + 'bracelet-beaded.webp', meta: 'Silver finish / 16 + 3 cm' }
      ],
      finish: [
        { id: 'roma', name: 'Roma Medallion', price: 76, image: imgBase + 'necklace-medallion.webp', meta: 'Gold finish / 42 + 5 cm' },
        { id: 'milano', name: 'Milano Chain', price: 88, image: imgBase + 'necklace-chain.webp', meta: 'Gold finish / 40 + 5 cm' },
        { id: 'verona-n', name: 'Verona Pendant', price: 92, image: imgBase + 'necklace-charms.webp', meta: 'Silver finish / 42 + 5 cm' }
      ]
    };
    const chosen = { base: 0, layer: 0, finish: 0 };
    const map = [[2, 3, 4], [2, 3, 4], [2, 3, 4]];
    const imgs = {
      base: $('.lab-img-base img', lab),
      layer: $('.lab-img-layer img', lab),
      finish: $('.lab-img-finish img', lab)
    };
    const nameEls = { base: $('[data-lab-name="base"]', lab), layer: $('[data-lab-name="layer"]', lab), finish: $('[data-lab-name="finish"]', lab) };
    const totalEl = $('[data-lab-total]', lab);
    const addBtn = $('[data-lab-add]', lab);

    function renderLab(groupKey, animate) {
      const item = groups[groupKey][chosen[groupKey]];
      const img = imgs[groupKey];
      const wrap = img?.closest('.lab-img');
      if (nameEls[groupKey]) nameEls[groupKey].textContent = `${item.name} / ${money(item.price)}`;
      const apply = () => { if (img) { img.src = item.image; img.alt = item.name; } };
      if (animate && wrap && !reduceMotion) {
        wrap.classList.add('is-swapping');
        setTimeout(() => { apply(); wrap.classList.remove('is-swapping'); }, 170);
      } else { apply(); }
      const total = groups.base[chosen.base].price + groups.layer[chosen.layer].price + groups.finish[chosen.finish].price;
      if (totalEl) totalEl.textContent = money(total);
      if (addBtn) {
        addBtn.dataset.id = `stack-${groups.base[chosen.base].id}-${groups.layer[chosen.layer].id}-${groups.finish[chosen.finish].id}`;
        addBtn.dataset.name = `The ${groups.base[chosen.base].name} Stack`;
        addBtn.dataset.meta = `${groups.base[chosen.base].name} / ${groups.layer[chosen.layer].name} / ${groups.finish[chosen.finish].name}`;
        addBtn.dataset.price = String(total);
        addBtn.dataset.image = groups.base[chosen.base].image;
      }
    }
    $$('.lab-option', lab).forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.group;
        const i = Number(btn.dataset.index);
        if (!groups[g] || !groups[g][i]) return;
        chosen[g] = i;
        $$(`.lab-option[data-group="${g}"]`, lab).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderLab(g, true);
      });
    });
    ['base', 'layer', 'finish'].forEach((g) => renderLab(g, false));
  }

  /* Collection filters and sort */
  const catalog = $('[data-catalog]');
  if (catalog) {
    const cards = $$('.product-card', catalog);
    const filterBtns = $$('[data-filter-finish]');
    const sortSelect = $('[data-sort]');
    const countEl = $('[data-catalog-count]');
    const emptyEl = $('[data-catalog-empty]');
    let activeFinish = 'all';
    function apply() {
      let visible = 0;
      const items = cards.map((card, index) => ({ card, index, price: Number(card.dataset.price || 0), name: card.dataset.name || '' }));
      const sort = sortSelect ? sortSelect.value : 'featured';
      if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
      if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
      if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
      if (sort === 'featured') items.sort((a, b) => a.index - b.index);
      const frag = document.createDocumentFragment();
      items.forEach(({ card }) => {
        const show = activeFinish === 'all' || card.dataset.finish === activeFinish;
        card.hidden = !show;
        if (show) {
          visible++;
          card.classList.add('is-in');
          card.style.opacity = '0'; card.style.transform = 'translateY(10px)';
          requestAnimationFrame(() => { card.style.transition = 'opacity .5s, transform .5s'; card.style.opacity = '1'; card.style.transform = 'none'; });
        }
        frag.appendChild(card);
      });
      catalog.appendChild(frag);
      if (countEl) countEl.textContent = `${visible} ${visible === 1 ? 'piece' : 'pieces'}`;
      if (emptyEl) emptyEl.hidden = visible !== 0;
    }
    filterBtns.forEach((btn) => btn.addEventListener('click', () => {
      activeFinish = btn.dataset.filterFinish;
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      apply();
    }));
    sortSelect?.addEventListener('change', apply);
    $$('[data-filter-reset]').forEach((b) => b.addEventListener('click', () => {
      activeFinish = 'all'; filterBtns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filterFinish === 'all')));
      if (sortSelect) sortSelect.value = 'featured'; apply();
    }));
    apply();
  }

  /* Product page */
  const productPage = $('[data-product]');
  if (productPage) {
    const mainImg = $('[data-product-main-img]');
    const thumbs = $$('[data-thumb]');
    thumbs.forEach((btn) => btn.addEventListener('click', () => {
      thumbs.forEach((b) => b.setAttribute('aria-current', String(b === btn)));
      if (!mainImg) return;
      mainImg.classList.add('is-swapping');
      setTimeout(() => {
        mainImg.src = btn.dataset.src;
        mainImg.alt = btn.dataset.alt || '';
        mainImg.classList.remove('is-swapping');
      }, reduceMotion ? 0 : 150);
    }));
    const finishBtns = $$('[data-finish]', productPage);
    finishBtns.forEach((btn) => btn.addEventListener('click', () => {
      finishBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const label = $('[data-finish-label]', productPage);
      if (label) label.textContent = btn.dataset.finishLabel || btn.textContent.trim();
    }));
    let qty = 1;
    const qtyEl = $('[data-qty]', productPage);
    $$('[data-qty-minus]', productPage).forEach((b) => b.addEventListener('click', () => { qty = Math.max(1, qty - 1); if (qtyEl) qtyEl.textContent = String(qty); }));
    $$('[data-qty-plus]', productPage).forEach((b) => b.addEventListener('click', () => { qty = Math.min(9, qty + 1); if (qtyEl) qtyEl.textContent = String(qty); }));
    const productAdd = $('[data-product-add]', productPage);
    productAdd?.addEventListener('click', () => {
      const chosenFinish = $('[data-finish][aria-pressed="true"]', productPage);
      const finishLabel = chosenFinish?.dataset.finishLabel || '';
      addToCart({
        id: productAdd.dataset.id + (finishLabel ? '-' + finishLabel : ''),
        name: productAdd.dataset.name,
        meta: [finishLabel, productAdd.dataset.meta].filter(Boolean).join(' / '),
        price: Number(productAdd.dataset.price), image: productAdd.dataset.image, qty
      });
    });
    $$('.accordion-trigger', productPage).forEach((trigger) => {
      const panel = document.getElementById(trigger.getAttribute('aria-controls'));
      trigger.addEventListener('click', () => {
        const open = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', String(!open));
        if (panel) panel.hidden = open;
      });
    });
  }

  /* Newsletter */
  $$('[data-newsletter]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('input[type="email"]', form);
      const msg = $('.form-success', form);
      const note = $('.form-note', form);
      if (!input || !input.value || !input.checkValidity()) { input?.focus(); return; }
      if (note) note.hidden = true;
      if (msg) { msg.hidden = false; msg.textContent = 'You are on the list. Watch your inbox for the first note.'; }
      input.value = '';
    });
  });

  /* Guide table of contents */
  const tocLinks = $$('.guide-toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const id = a.getAttribute('href')?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (target) map.set(target, a);
    });
    const tocObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove('is-active'));
          map.get(entry.target)?.classList.add('is-active');
        }
      });
    }, { rootMargin: '-18% 0px -70% 0px' });
    map.forEach((_, target) => tocObserver.observe(target));
  }
})();
