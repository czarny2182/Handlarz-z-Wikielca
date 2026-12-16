/* Handlowiec — łatanie DOM zamiast innerHTML: nic nie skacze, animacje nie restartują się */
'use strict';

const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(.2,.9,.25,1)';
const EASE_IN = 'cubic-bezier(.4,0,.2,1)';

const DOM = {
  // wstaw nowy HTML do kontenera, zmieniając tylko to, co się różni
  patch(root, html, animate) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    this.children(root, tpl.content, animate);
  },

  isLeaving(n) { return n.nodeType === 1 && n.classList.contains('leaving'); },
  keyOf(n) { return n.nodeType === 1 ? n.getAttribute('data-key') : null; },

  children(from, to, animate) {
    const keyed = new Map();
    for (const c of from.children) {
      const k = this.keyOf(c);
      if (k && !this.isLeaving(c)) keyed.set(k, c);
    }
    let cur = from.firstChild;
    const skip = () => { while (cur && this.isLeaving(cur)) cur = cur.nextSibling; };
    for (const n of [...to.childNodes]) {
      skip();
      const key = this.keyOf(n);
      let match = null;
      if (key) { match = keyed.get(key) || null; if (match) keyed.delete(key); }
      else if (cur && !this.keyOf(cur) && cur.nodeType === n.nodeType && (n.nodeType !== 1 || cur.tagName === n.tagName)) match = cur;
      if (match) {
        if (match === cur) cur = cur.nextSibling;
        else from.insertBefore(match, cur);
        this.node(match, n, animate);
      } else {
        from.insertBefore(n, cur);
        if (key && animate) this.enter(n);
      }
    }
    while (cur) {
      const next = cur.nextSibling;
      if (!this.isLeaving(cur)) {
        if (this.keyOf(cur) && animate) this.leave(cur); else cur.remove();
      }
      cur = next;
    }
    keyed.forEach(el => { if (el.parentNode === from) animate ? this.leave(el) : el.remove(); });
  },

  node(a, b, animate) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    // wartości sterowane na żywo (style pasków, tekst liczników) zostawiamy w spokoju
    const live = a.hasAttribute('data-smooth') || a.hasAttribute('data-live-bar');
    for (const { name } of [...a.attributes]) {
      if (!b.hasAttribute(name) && !(live && name === 'style') && !(name === 'disabled' && (a.hasAttribute('data-cost') || a.dataset.act === 'sms'))) a.removeAttribute(name);
    }
    for (const { name, value } of [...b.attributes]) {
      if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    }
    if (a.hasAttribute('data-live') || a.hasAttribute('data-buff')) return;
    this.children(a, b, animate);
  },

  inSlot(el) { return el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('slot'); },

  enter(el) {
    if (REDUCED || !el.animate) return;
    if (this.inSlot(el)) { // w slocie nic się nie rozsuwa: tylko płynna podmiana treści
      el.animate([{ opacity: 0, transform: 'translateY(10px) scale(.98)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 380, easing: EASE_OUT });
      return;
    }
    const cs = getComputedStyle(el), h = el.offsetHeight;
    if (!h) return;
    el.style.overflow = 'hidden';
    const a = el.animate([
      { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, transform: 'scale(.98)' },
      { height: h + 'px', minHeight: cs.minHeight, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: 'none' }
    ], { duration: 380, easing: EASE_OUT });
    a.onfinish = a.oncancel = () => { el.style.overflow = ''; };
  },

  leave(el) {
    el.classList.add('leaving');
    if (REDUCED || !el.animate) { el.remove(); return; }
    if (this.inSlot(el)) {
      el.style.pointerEvents = 'none';
      const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(.98)' }], { duration: 220, easing: EASE_IN, fill: 'forwards' });
      a.onfinish = () => el.remove();
      return;
    }
    const cs = getComputedStyle(el), h = el.offsetHeight;
    el.style.overflow = 'hidden';
    el.style.pointerEvents = 'none';
    const a = el.animate([
      { height: h + 'px', minHeight: cs.minHeight, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 },
      { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
    ], { duration: 300, easing: EASE_IN, fill: 'forwards' });
    a.onfinish = () => el.remove();
  },

  pop(el) {
    if (REDUCED || !el || !el.animate) return;
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', color: '#30d158' }, { transform: 'scale(1)' }], { duration: 520, easing: EASE_OUT });
  }
};
