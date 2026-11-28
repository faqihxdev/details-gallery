(() => {
  'use strict';

  /* ---------- Safe triangle ---------- */

  const GROCERIES = [
    { name: 'Fruit', items: ['Apples', 'Bananas', 'Mangoes', 'Lychees', 'Dragon fruit', 'Passionfruit'] },
    { name: 'Vegetables', items: ['Kai lan', 'Bok choy', 'Carrots', 'Long beans', 'Okra', 'Sweet potato'] },
    { name: 'Bakery', items: ['Sourdough', 'Kaya buns', 'Croissants', 'Bagels', 'Pandan chiffon', 'Focaccia'] },
    { name: 'Dairy', items: ['Milk', 'Yoghurt', 'Butter', 'Cheddar', 'Feta', 'Cream'] },
    { name: 'Pantry', items: ['Jasmine rice', 'Soy sauce', 'Sambal', 'Oats', 'Lentils', 'Olive oil'] },
    { name: 'Frozen', items: ['Dumplings', 'Peas', 'Ice cream', 'Edamame', 'Prawns', 'Berries'] },
  ];
  const TARGET = 'Passionfruit';
  // Pausing this long inside the triangle reads as "I meant the item I'm on".
  const REST_MS = 350;

  const showAimInput = document.getElementById('show-aim');
  const menus = [];
  let uid = 0;

  function menuMarkup(id) {
    const triggers = GROCERIES.map((group, i) => `
      <li><button type="button" class="menu-item" data-index="${i}" aria-expanded="${i === 0}" aria-controls="${id}-sub">
        <span>${group.name}</span>
        <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button></li>`).join('');
    const items = GROCERIES[0].items.map((name) => `<li><button type="button" class="sub-item">${name}</button></li>`).join('');
    return `
      <div class="stage">
        <ul class="menu" aria-label="Groceries">${triggers}</ul>
        <ul class="submenu" id="${id}-sub" aria-label="${GROCERIES[0].name}">${items}</ul>
        <svg class="aim" aria-hidden="true"><polygon class="aim-area"></polygon><circle class="aim-apex" r="3.5"></circle></svg>
      </div>
      <p class="status" aria-live="polite"></p>`;
  }

  function sign(p, a, b) {
    return (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
  }

  function inTriangle(p, t) {
    const d1 = sign(p, t.apex, t.top);
    const d2 = sign(p, t.top, t.bottom);
    const d3 = sign(p, t.bottom, t.apex);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
  }

  function setupMenu(root) {
    const aim = root.dataset.mode === 'aim';
    const id = `menu-${++uid}`;
    root.innerHTML = menuMarkup(id);

    const stage = root.querySelector('.stage');
    const triggers = [...stage.querySelectorAll('.menu-item')];
    const sub = stage.querySelector('.submenu');
    const subItems = [...sub.querySelectorAll('.sub-item')];
    const svg = stage.querySelector('.aim');
    const area = svg.querySelector('.aim-area');
    const apexDot = svg.querySelector('.aim-apex');
    const status = root.querySelector('.status');

    let active = 0;
    let zone = null; // where the pointer was on the last move: 'active', 'sub', 'other' or 'gap'
    let lastPoint = null;
    let grace = null;
    let restTimer = 0;
    let heldIndex = -1;

    const showAim = () => aim && showAimInput.checked;

    function open(i) {
      if (i === active) return;
      active = i;
      triggers.forEach((t, j) => t.setAttribute('aria-expanded', String(j === i)));
      sub.setAttribute('aria-label', GROCERIES[i].name);
      subItems.forEach((b, k) => { b.textContent = GROCERIES[i].items[k]; });
    }

    function toLocal(e) {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function triangleFrom(apex) {
      const s = stage.getBoundingClientRect();
      const r = sub.getBoundingClientRect();
      const x = r.left - s.left;
      return {
        apex: { x: apex.x - 2, y: apex.y },
        top: { x, y: r.top - s.top },
        bottom: { x, y: r.bottom - s.top },
      };
    }

    function setHeld(i) {
      heldIndex = i >= 0 && i !== active ? i : -1;
      triggers.forEach((t, j) => t.classList.toggle('is-held', showAim() && j === heldIndex));
    }

    function endGrace() {
      grace = null;
      clearTimeout(restTimer);
      setHeld(-1);
    }

    function draw() {
      let tri = null;
      if (showAim() && lastPoint) {
        if (grace) tri = grace;
        else if (zone === 'active') tri = triangleFrom(lastPoint);
      }
      svg.classList.toggle('is-visible', Boolean(tri));
      svg.classList.toggle('is-holding', Boolean(grace));
      if (!tri) return;
      area.setAttribute('points', `${tri.apex.x},${tri.apex.y} ${tri.top.x},${tri.top.y} ${tri.bottom.x},${tri.bottom.y}`);
      apexDot.setAttribute('cx', tri.apex.x);
      apexDot.setAttribute('cy', tri.apex.y);
    }

    function zoneFor(index, overSub) {
      if (overSub) return 'sub';
      if (index === active) return 'active';
      return index >= 0 ? 'other' : 'gap';
    }

    function onMove(e) {
      if (e.pointerType === 'touch') return;
      const p = toLocal(e);
      const trigger = e.target.closest('.menu-item');
      const index = trigger ? Number(trigger.dataset.index) : -1;
      const overSub = sub.contains(e.target);

      if (!aim) {
        if (index >= 0) open(index);
        return;
      }

      if (overSub || index === active) {
        endGrace();
      } else if (zone === 'active' && lastPoint) {
        grace = triangleFrom(lastPoint);
      }
      if (grace && !inTriangle(p, grace)) endGrace();

      if (grace) {
        setHeld(index);
        clearTimeout(restTimer);
        restTimer = setTimeout(() => {
          const held = heldIndex;
          endGrace();
          if (held >= 0) open(held);
          zone = zoneFor(held, false);
          draw();
        }, REST_MS);
      } else if (index >= 0) {
        open(index);
      }

      zone = zoneFor(index, overSub);
      lastPoint = p;
      draw();
    }

    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', () => {
      endGrace();
      zone = null;
      lastPoint = null;
      draw();
    });

    triggers.forEach((t, i) => {
      t.addEventListener('click', () => open(i));
      t.addEventListener('focus', () => open(i));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (step) {
          e.preventDefault();
          triggers[(i + step + triggers.length) % triggers.length].focus();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          subItems[0].focus();
        }
      });
    });

    subItems.forEach((b, k) => {
      b.addEventListener('click', () => {
        const name = b.textContent;
        const hit = name === TARGET;
        status.textContent = hit ? `Picked ${name}.` : `Picked ${name} instead of ${TARGET}.`;
        status.classList.toggle('is-hit', hit);
        status.classList.toggle('is-miss', !hit);
      });
      b.addEventListener('keydown', (e) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (step) {
          e.preventDefault();
          subItems[(k + step + subItems.length) % subItems.length].focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
          e.preventDefault();
          triggers[active].focus();
        }
      });
    });

    return { refresh() { setHeld(heldIndex); draw(); } };
  }

  document.querySelectorAll('.menu-demo').forEach((root) => menus.push(setupMenu(root)));
  showAimInput.addEventListener('change', () => menus.forEach((m) => m.refresh()));

  /* ---------- Optimistic updates ---------- */

  const net = { delay: 1200, fail: false };
  const delayInput = document.getElementById('net-delay');
  const delayOutput = document.getElementById('net-delay-value');
  const failInput = document.getElementById('net-fail');

  function formatDelay(ms) {
    return ms === 0 ? 'None' : `${(ms / 1000).toFixed(1)} s`;
  }

  delayInput.addEventListener('input', () => {
    net.delay = Number(delayInput.value);
    delayOutput.textContent = formatDelay(net.delay);
    delayInput.setAttribute('aria-valuetext', formatDelay(net.delay));
  });
  failInput.addEventListener('change', () => { net.fail = failInput.checked; });

  function fakeRequest() {
    const { delay, fail } = net;
    return new Promise((resolve, reject) => {
      setTimeout(() => (fail ? reject(new Error('Request failed')) : resolve()), delay);
    });
  }

  const POST = {
    author: 'Mira Tan',
    initials: 'MT',
    when: '2 hours ago',
    body: 'Finished the reading nook at last. Cushions from the flea market, lamp from my grandmother’s flat.',
    likes: 128,
  };

  function postMarkup() {
    return `
      <article class="post">
        <div class="post-head">
          <span class="avatar" aria-hidden="true">${POST.initials}</span>
          <div><p class="author">${POST.author}</p><p class="when">${POST.when}</p></div>
        </div>
        <p>${POST.body}</p>
        <div class="post-actions">
          <button type="button" class="like" aria-pressed="false">
            <span class="like-icon" aria-hidden="true">
              <svg class="heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/></svg>
              <span class="spinner"></span>
            </span>
            Like
          </button>
          <span class="like-count">${POST.likes} likes</span>
        </div>
        <p class="post-error" aria-live="polite"></p>
      </article>`;
  }

  function setupLike(root) {
    const optimistic = root.dataset.mode === 'optimistic';
    root.innerHTML = postMarkup();
    const button = root.querySelector('.like');
    const count = root.querySelector('.like-count');
    const error = root.querySelector('.post-error');

    let confirmed = false;
    let shown = false;
    let pending = false;
    let latest = 0;

    function render(liked) {
      shown = liked;
      button.setAttribute('aria-pressed', String(liked));
      count.textContent = `${POST.likes + (liked ? 1 : 0)} likes`;
    }

    function pop() {
      button.classList.remove('is-popping');
      void button.offsetWidth;
      button.classList.add('is-popping');
    }

    function showError(message, retryWith) {
      error.textContent = message;
      if (retryWith === undefined) return;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'retry';
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => {
        render(retryWith);
        if (retryWith) pop();
        send(retryWith);
        button.focus();
      });
      error.append(retry);
    }

    function send(want) {
      error.textContent = '';
      const id = ++latest;
      fakeRequest().then(
        () => { confirmed = want; },
        () => {
          if (id !== latest) return;
          render(confirmed);
          showError('That didn’t save, so the post is back to how it was.', want);
        },
      );
    }

    button.addEventListener('click', () => {
      if (optimistic) {
        render(!shown);
        if (shown) pop();
        send(shown);
        return;
      }
      if (pending) return;
      pending = true;
      const want = !confirmed;
      error.textContent = '';
      button.classList.add('is-pending');
      button.setAttribute('aria-busy', 'true');
      fakeRequest()
        .then(() => {
          confirmed = want;
          render(want);
        }, () => showError('That didn’t save. Check your connection and try again.'))
        .finally(() => {
          pending = false;
          button.classList.remove('is-pending');
          button.removeAttribute('aria-busy');
        });
    });
  }

  document.querySelectorAll('.like-demo').forEach(setupLike);

  /* ---------- Forgiving inputs ---------- */

  function readPhone(raw) {
    const value = raw.trim();
    if (!value) return { error: 'Enter a phone number.' };
    if (/[^\d\s\-().+]/.test(value)) return { error: 'Use digits only. Spaces, dashes and +65 are fine.' };
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('0065')) digits = digits.slice(4);
    else if (value.startsWith('+') && digits.startsWith('65')) digits = digits.slice(2);
    else if (digits.length === 10 && digits.startsWith('65')) digits = digits.slice(2);
    if (digits.length !== 8) {
      const n = digits.length;
      return { error: `That’s ${n} ${n === 1 ? 'digit' : 'digits'}. Singapore numbers have 8.` };
    }
    if (!/^[3689]/.test(digits)) return { error: 'Singapore numbers start with 3, 6, 8 or 9.' };
    return { formatted: `${digits.slice(0, 4)} ${digits.slice(4)}` };
  }

  function setError(input, errorEl, message) {
    errorEl.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  // Without: strict pattern, hard length limit, error on every keystroke.
  const strictForm = document.getElementById('phone-strict-form');
  const strictInput = document.getElementById('phone-strict');
  const strictError = document.getElementById('phone-strict-error');
  const strictResult = strictForm.querySelector('.form-result');
  const strictValid = () => /^\d{8}$/.test(strictInput.value);

  function checkStrict() {
    strictResult.textContent = '';
    setError(strictInput, strictError, strictValid() ? '' : 'Invalid phone number');
  }

  strictInput.addEventListener('input', checkStrict);
  strictForm.addEventListener('submit', (e) => {
    e.preventDefault();
    checkStrict();
    if (strictValid()) strictResult.textContent = `Saved ${strictInput.value}.`;
  });

  // With: any common format, errors after leaving the field, cleared as soon as fixed.
  const goodForm = document.getElementById('phone-good-form');
  const goodInput = document.getElementById('phone-good');
  const goodError = document.getElementById('phone-good-error');
  const goodResult = goodForm.querySelector('.form-result');
  let goodShowing = false;

  function settleGood() {
    goodResult.textContent = '';
    if (!goodInput.value.trim()) {
      goodShowing = false;
      setError(goodInput, goodError, '');
      return null;
    }
    const result = readPhone(goodInput.value);
    goodShowing = Boolean(result.error);
    setError(goodInput, goodError, result.error || '');
    if (result.formatted) goodInput.value = result.formatted;
    return result;
  }

  goodInput.addEventListener('blur', settleGood);
  goodInput.addEventListener('input', () => {
    goodResult.textContent = '';
    if (!goodInput.value.trim()) {
      goodShowing = false;
      setError(goodInput, goodError, '');
      return;
    }
    if (!goodShowing) return;
    const result = readPhone(goodInput.value);
    setError(goodInput, goodError, result.error || '');
    goodShowing = Boolean(result.error);
  });
  goodForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const result = readPhone(goodInput.value);
    if (result.error) {
      goodShowing = true;
      setError(goodInput, goodError, result.error);
      goodInput.focus();
      return;
    }
    goodInput.value = result.formatted;
    setError(goodInput, goodError, '');
    goodShowing = false;
    goodResult.textContent = `Saved as +65 ${result.formatted}.`;
  });

  document.querySelectorAll('.sample').forEach((button) => {
    button.addEventListener('click', () => {
      const sample = button.dataset.sample;
      // A pasted value is cut at maxlength, so mimic that for the strict field.
      strictInput.value = sample.slice(0, strictInput.maxLength);
      checkStrict();
      goodInput.value = sample;
      settleGood();
    });
  });
})();
