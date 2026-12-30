const bn = "button:enabled,summary,select:enabled,input:enabled:not([type=hidden]),textarea:enabled,[tabindex='0']";
class xn {
  constructor() {
    this.returnTo = /* @__PURE__ */ new WeakMap();
  }
  capture(i) {
    const n = i.activeElement;
    this.source = n?.closest(".menu-wrap")?.querySelector("button.icon") ?? n ?? void 0;
  }
  update(i) {
    const n = Array.from(i.querySelectorAll(".overlay > .dialog")), r = n.at(-1);
    if (this.active === r) return;
    const s = this.active;
    this.active = r;
    for (const l of n) l.inert = l !== r;
    const a = s && this.returnTo.get(s);
    if (s && !s.isConnected && (this.returnTo.delete(s), a?.isConnected && (!r || r.contains(a)))) {
      a.focus({ preventScroll: !0 });
      return;
    }
    r ? (this.source && this.returnTo.set(r, this.source), (r.querySelector("input[name=name], input[name=date], input[name=minutes]") ?? r.querySelector("header button") ?? r).focus({ preventScroll: !0 })) : i.querySelector(".create-actions .primary")?.focus({ preventScroll: !0 });
  }
  handleKey(i, n) {
    const r = this.active;
    if (!r || i.defaultPrevented) return;
    const s = i.composedPath();
    if (s.includes(r)) {
      if (i.key === "Escape") {
        if (s.some(
          (a) => a instanceof Element && a.matches(
            "[role=combobox][aria-expanded=true], [popover]:popover-open, ha-dialog, ha-picker-combo-box"
          )
        ))
          return;
        i.preventDefault(), i.stopPropagation(), n();
      } else if (i.key === "Tab") {
        const a = Array.from(r.querySelectorAll(bn)).filter(
          (m) => m.getClientRects().length > 0 && !m.closest("[inert]")
        ), l = a[0], d = a.at(-1);
        !l || !d ? (i.preventDefault(), r.focus()) : i.shiftKey && s.includes(l) ? (i.preventDefault(), d.focus()) : !i.shiftKey && s.includes(d) && (i.preventDefault(), l.focus());
      }
    }
  }
}
const rt = globalThis, Wt = rt.ShadowRoot && (rt.ShadyCSS === void 0 || rt.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Zt = /* @__PURE__ */ Symbol(), ri = /* @__PURE__ */ new WeakMap();
let Ji = class {
  constructor(i, n, r) {
    if (this._$cssResult$ = !0, r !== Zt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = i, this.t = n;
  }
  get styleSheet() {
    let i = this.o;
    const n = this.t;
    if (Wt && i === void 0) {
      const r = n !== void 0 && n.length === 1;
      r && (i = ri.get(n)), i === void 0 && ((this.o = i = new CSSStyleSheet()).replaceSync(this.cssText), r && ri.set(n, i));
    }
    return i;
  }
  toString() {
    return this.cssText;
  }
};
const wn = (t) => new Ji(typeof t == "string" ? t : t + "", void 0, Zt), $n = (t, ...i) => {
  const n = t.length === 1 ? t[0] : i.reduce((r, s, a) => r + ((l) => {
    if (l._$cssResult$ === !0) return l.cssText;
    if (typeof l == "number") return l;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + l + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + t[a + 1], t[0]);
  return new Ji(n, t, Zt);
}, _n = (t, i) => {
  if (Wt) t.adoptedStyleSheets = i.map((n) => n instanceof CSSStyleSheet ? n : n.styleSheet);
  else for (const n of i) {
    const r = document.createElement("style"), s = rt.litNonce;
    s !== void 0 && r.setAttribute("nonce", s), r.textContent = n.cssText, t.appendChild(r);
  }
}, oi = Wt ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((i) => {
  let n = "";
  for (const r of i.cssRules) n += r.cssText;
  return wn(n);
})(t) : t;
const { is: An, defineProperty: kn, getOwnPropertyDescriptor: Sn, getOwnPropertyNames: Cn, getOwnPropertySymbols: En, getPrototypeOf: Tn } = Object, lt = globalThis, si = lt.trustedTypes, Fn = si ? si.emptyScript : "", Dn = lt.reactiveElementPolyfillSupport, Me = (t, i) => t, st = { toAttribute(t, i) {
  switch (i) {
    case Boolean:
      t = t ? Fn : null;
      break;
    case Object:
    case Array:
      t = t == null ? t : JSON.stringify(t);
  }
  return t;
}, fromAttribute(t, i) {
  let n = t;
  switch (i) {
    case Boolean:
      n = t !== null;
      break;
    case Number:
      n = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        n = JSON.parse(t);
      } catch {
        n = null;
      }
  }
  return n;
} }, Qt = (t, i) => !An(t, i), ai = { attribute: !0, type: String, converter: st, reflect: !1, useDefault: !1, hasChanged: Qt };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), lt.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let we = class extends HTMLElement {
  static addInitializer(i) {
    this._$Ei(), (this.l ??= []).push(i);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(i, n = ai) {
    if (n.state && (n.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(i) && ((n = Object.create(n)).wrapped = !0), this.elementProperties.set(i, n), !n.noAccessor) {
      const r = /* @__PURE__ */ Symbol(), s = this.getPropertyDescriptor(i, r, n);
      s !== void 0 && kn(this.prototype, i, s);
    }
  }
  static getPropertyDescriptor(i, n, r) {
    const { get: s, set: a } = Sn(this.prototype, i) ?? { get() {
      return this[n];
    }, set(l) {
      this[n] = l;
    } };
    return { get: s, set(l) {
      const d = s?.call(this);
      a?.call(this, l), this.requestUpdate(i, d, r);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(i) {
    return this.elementProperties.get(i) ?? ai;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Me("elementProperties"))) return;
    const i = Tn(this);
    i.finalize(), i.l !== void 0 && (this.l = [...i.l]), this.elementProperties = new Map(i.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Me("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Me("properties"))) {
      const n = this.properties, r = [...Cn(n), ...En(n)];
      for (const s of r) this.createProperty(s, n[s]);
    }
    const i = this[Symbol.metadata];
    if (i !== null) {
      const n = litPropertyMetadata.get(i);
      if (n !== void 0) for (const [r, s] of n) this.elementProperties.set(r, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [n, r] of this.elementProperties) {
      const s = this._$Eu(n, r);
      s !== void 0 && this._$Eh.set(s, n);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(i) {
    const n = [];
    if (Array.isArray(i)) {
      const r = new Set(i.flat(1 / 0).reverse());
      for (const s of r) n.unshift(oi(s));
    } else i !== void 0 && n.push(oi(i));
    return n;
  }
  static _$Eu(i, n) {
    const r = n.attribute;
    return r === !1 ? void 0 : typeof r == "string" ? r : typeof i == "string" ? i.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((i) => this.enableUpdating = i), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((i) => i(this));
  }
  addController(i) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(i), this.renderRoot !== void 0 && this.isConnected && i.hostConnected?.();
  }
  removeController(i) {
    this._$EO?.delete(i);
  }
  _$E_() {
    const i = /* @__PURE__ */ new Map(), n = this.constructor.elementProperties;
    for (const r of n.keys()) this.hasOwnProperty(r) && (i.set(r, this[r]), delete this[r]);
    i.size > 0 && (this._$Ep = i);
  }
  createRenderRoot() {
    const i = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return _n(i, this.constructor.elementStyles), i;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((i) => i.hostConnected?.());
  }
  enableUpdating(i) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((i) => i.hostDisconnected?.());
  }
  attributeChangedCallback(i, n, r) {
    this._$AK(i, r);
  }
  _$ET(i, n) {
    const r = this.constructor.elementProperties.get(i), s = this.constructor._$Eu(i, r);
    if (s !== void 0 && r.reflect === !0) {
      const a = (r.converter?.toAttribute !== void 0 ? r.converter : st).toAttribute(n, r.type);
      this._$Em = i, a == null ? this.removeAttribute(s) : this.setAttribute(s, a), this._$Em = null;
    }
  }
  _$AK(i, n) {
    const r = this.constructor, s = r._$Eh.get(i);
    if (s !== void 0 && this._$Em !== s) {
      const a = r.getPropertyOptions(s), l = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : st;
      this._$Em = s;
      const d = l.fromAttribute(n, a.type);
      this[s] = d ?? this._$Ej?.get(s) ?? d, this._$Em = null;
    }
  }
  requestUpdate(i, n, r, s = !1, a) {
    if (i !== void 0) {
      const l = this.constructor;
      if (s === !1 && (a = this[i]), r ??= l.getPropertyOptions(i), !((r.hasChanged ?? Qt)(a, n) || r.useDefault && r.reflect && a === this._$Ej?.get(i) && !this.hasAttribute(l._$Eu(i, r)))) return;
      this.C(i, n, r);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(i, n, { useDefault: r, reflect: s, wrapped: a }, l) {
    r && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(i) && (this._$Ej.set(i, l ?? n ?? this[i]), a !== !0 || l !== void 0) || (this._$AL.has(i) || (this.hasUpdated || r || (n = void 0), this._$AL.set(i, n)), s === !0 && this._$Em !== i && (this._$Eq ??= /* @__PURE__ */ new Set()).add(i));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (n) {
      Promise.reject(n);
    }
    const i = this.scheduleUpdate();
    return i != null && await i, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [s, a] of this._$Ep) this[s] = a;
        this._$Ep = void 0;
      }
      const r = this.constructor.elementProperties;
      if (r.size > 0) for (const [s, a] of r) {
        const { wrapped: l } = a, d = this[s];
        l !== !0 || this._$AL.has(s) || d === void 0 || this.C(s, void 0, a, d);
      }
    }
    let i = !1;
    const n = this._$AL;
    try {
      i = this.shouldUpdate(n), i ? (this.willUpdate(n), this._$EO?.forEach((r) => r.hostUpdate?.()), this.update(n)) : this._$EM();
    } catch (r) {
      throw i = !1, this._$EM(), r;
    }
    i && this._$AE(n);
  }
  willUpdate(i) {
  }
  _$AE(i) {
    this._$EO?.forEach((n) => n.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(i)), this.updated(i);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(i) {
    return !0;
  }
  update(i) {
    this._$Eq &&= this._$Eq.forEach((n) => this._$ET(n, this[n])), this._$EM();
  }
  updated(i) {
  }
  firstUpdated(i) {
  }
};
we.elementStyles = [], we.shadowRootOptions = { mode: "open" }, we[Me("elementProperties")] = /* @__PURE__ */ new Map(), we[Me("finalized")] = /* @__PURE__ */ new Map(), Dn?.({ ReactiveElement: we }), (lt.reactiveElementVersions ??= []).push("2.1.2");
const Vt = globalThis, li = (t) => t, at = Vt.trustedTypes, ci = at ? at.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, Wi = "$lit$", ce = `lit$${Math.random().toFixed(9).slice(2)}$`, Zi = "?" + ce, On = `<${Zi}>`, fe = document, Le = () => fe.createComment(""), Ie = (t) => t === null || typeof t != "object" && typeof t != "function", Xt = Array.isArray, Mn = (t) => Xt(t) || typeof t?.[Symbol.iterator] == "function", xt = `[ \t
\f\r]`, Oe = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ui = /-->/g, di = />/g, de = RegExp(`>|${xt}(?:([^\\s"'>=/]+)(${xt}*=${xt}*(?:[^ \t
\f\r"'\`<>=]|("|')|))|$)`, "g"), hi = /'/g, pi = /"/g, Qi = /^(?:script|style|textarea|title)$/i, Rn = (t) => (i, ...n) => ({ _$litType$: t, strings: i, values: n }), k = Rn(1), $e = /* @__PURE__ */ Symbol.for("lit-noChange"), T = /* @__PURE__ */ Symbol.for("lit-nothing"), fi = /* @__PURE__ */ new WeakMap(), pe = fe.createTreeWalker(fe, 129);
function Vi(t, i) {
  if (!Xt(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return ci !== void 0 ? ci.createHTML(i) : i;
}
const Ln = (t, i) => {
  const n = t.length - 1, r = [];
  let s, a = i === 2 ? "<svg>" : i === 3 ? "<math>" : "", l = Oe;
  for (let d = 0; d < n; d++) {
    const m = t[d];
    let c, p, y = -1, S = 0;
    for (; S < m.length && (l.lastIndex = S, p = l.exec(m), p !== null); ) S = l.lastIndex, l === Oe ? p[1] === "!--" ? l = ui : p[1] !== void 0 ? l = di : p[2] !== void 0 ? (Qi.test(p[2]) && (s = RegExp("</" + p[2], "g")), l = de) : p[3] !== void 0 && (l = de) : l === de ? p[0] === ">" ? (l = s ?? Oe, y = -1) : p[1] === void 0 ? y = -2 : (y = l.lastIndex - p[2].length, c = p[1], l = p[3] === void 0 ? de : p[3] === '"' ? pi : hi) : l === pi || l === hi ? l = de : l === ui || l === di ? l = Oe : (l = de, s = void 0);
    const I = l === de && t[d + 1].startsWith("/>") ? " " : "";
    a += l === Oe ? m + On : y >= 0 ? (r.push(c), m.slice(0, y) + Wi + m.slice(y) + ce + I) : m + ce + (y === -2 ? d : I);
  }
  return [Vi(t, a + (t[n] || "<?>") + (i === 2 ? "</svg>" : i === 3 ? "</math>" : "")), r];
};
class Pe {
  constructor({ strings: i, _$litType$: n }, r) {
    let s;
    this.parts = [];
    let a = 0, l = 0;
    const d = i.length - 1, m = this.parts, [c, p] = Ln(i, n);
    if (this.el = Pe.createElement(c, r), pe.currentNode = this.el.content, n === 2 || n === 3) {
      const y = this.el.content.firstChild;
      y.replaceWith(...y.childNodes);
    }
    for (; (s = pe.nextNode()) !== null && m.length < d; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const y of s.getAttributeNames()) if (y.endsWith(Wi)) {
          const S = p[l++], I = s.getAttribute(y).split(ce), q = /([.?@])?(.*)/.exec(S);
          m.push({ type: 1, index: a, name: q[2], strings: I, ctor: q[1] === "." ? Pn : q[1] === "?" ? Nn : q[1] === "@" ? qn : ct }), s.removeAttribute(y);
        } else y.startsWith(ce) && (m.push({ type: 6, index: a }), s.removeAttribute(y));
        if (Qi.test(s.tagName)) {
          const y = s.textContent.split(ce), S = y.length - 1;
          if (S > 0) {
            s.textContent = at ? at.emptyScript : "";
            for (let I = 0; I < S; I++) s.append(y[I], Le()), pe.nextNode(), m.push({ type: 2, index: ++a });
            s.append(y[S], Le());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Zi) m.push({ type: 2, index: a });
      else {
        let y = -1;
        for (; (y = s.data.indexOf(ce, y + 1)) !== -1; ) m.push({ type: 7, index: a }), y += ce.length - 1;
      }
      a++;
    }
  }
  static createElement(i, n) {
    const r = fe.createElement("template");
    return r.innerHTML = i, r;
  }
}
function _e(t, i, n = t, r) {
  if (i === $e) return i;
  let s = r !== void 0 ? n._$Co?.[r] : n._$Cl;
  const a = Ie(i) ? void 0 : i._$litDirective$;
  return s?.constructor !== a && (s?._$AO?.(!1), a === void 0 ? s = void 0 : (s = new a(t), s._$AT(t, n, r)), r !== void 0 ? (n._$Co ??= [])[r] = s : n._$Cl = s), s !== void 0 && (i = _e(t, s._$AS(t, i.values), s, r)), i;
}
class In {
  constructor(i, n) {
    this._$AV = [], this._$AN = void 0, this._$AD = i, this._$AM = n;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(i) {
    const { el: { content: n }, parts: r } = this._$AD, s = (i?.creationScope ?? fe).importNode(n, !0);
    pe.currentNode = s;
    let a = pe.nextNode(), l = 0, d = 0, m = r[0];
    for (; m !== void 0; ) {
      if (l === m.index) {
        let c;
        m.type === 2 ? c = new Ne(a, a.nextSibling, this, i) : m.type === 1 ? c = new m.ctor(a, m.name, m.strings, this, i) : m.type === 6 && (c = new Un(a, this, i)), this._$AV.push(c), m = r[++d];
      }
      l !== m?.index && (a = pe.nextNode(), l++);
    }
    return pe.currentNode = fe, s;
  }
  p(i) {
    let n = 0;
    for (const r of this._$AV) r !== void 0 && (r.strings !== void 0 ? (r._$AI(i, r, n), n += r.strings.length - 2) : r._$AI(i[n])), n++;
  }
}
class Ne {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(i, n, r, s) {
    this.type = 2, this._$AH = T, this._$AN = void 0, this._$AA = i, this._$AB = n, this._$AM = r, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let i = this._$AA.parentNode;
    const n = this._$AM;
    return n !== void 0 && i?.nodeType === 11 && (i = n.parentNode), i;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(i, n = this) {
    i = _e(this, i, n), Ie(i) ? i === T || i == null || i === "" ? (this._$AH !== T && this._$AR(), this._$AH = T) : i !== this._$AH && i !== $e && this._(i) : i._$litType$ !== void 0 ? this.$(i) : i.nodeType !== void 0 ? this.T(i) : Mn(i) ? this.k(i) : this._(i);
  }
  O(i) {
    return this._$AA.parentNode.insertBefore(i, this._$AB);
  }
  T(i) {
    this._$AH !== i && (this._$AR(), this._$AH = this.O(i));
  }
  _(i) {
    this._$AH !== T && Ie(this._$AH) ? this._$AA.nextSibling.data = i : this.T(fe.createTextNode(i)), this._$AH = i;
  }
  $(i) {
    const { values: n, _$litType$: r } = i, s = typeof r == "number" ? this._$AC(i) : (r.el === void 0 && (r.el = Pe.createElement(Vi(r.h, r.h[0]), this.options)), r);
    if (this._$AH?._$AD === s) this._$AH.p(n);
    else {
      const a = new In(s, this), l = a.u(this.options);
      a.p(n), this.T(l), this._$AH = a;
    }
  }
  _$AC(i) {
    let n = fi.get(i.strings);
    return n === void 0 && fi.set(i.strings, n = new Pe(i)), n;
  }
  k(i) {
    Xt(this._$AH) || (this._$AH = [], this._$AR());
    const n = this._$AH;
    let r, s = 0;
    for (const a of i) s === n.length ? n.push(r = new Ne(this.O(Le()), this.O(Le()), this, this.options)) : r = n[s], r._$AI(a), s++;
    s < n.length && (this._$AR(r && r._$AB.nextSibling, s), n.length = s);
  }
  _$AR(i = this._$AA.nextSibling, n) {
    for (this._$AP?.(!1, !0, n); i !== this._$AB; ) {
      const r = li(i).nextSibling;
      li(i).remove(), i = r;
    }
  }
  setConnected(i) {
    this._$AM === void 0 && (this._$Cv = i, this._$AP?.(i));
  }
}
class ct {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(i, n, r, s, a) {
    this.type = 1, this._$AH = T, this._$AN = void 0, this.element = i, this.name = n, this._$AM = s, this.options = a, r.length > 2 || r[0] !== "" || r[1] !== "" ? (this._$AH = Array(r.length - 1).fill(new String()), this.strings = r) : this._$AH = T;
  }
  _$AI(i, n = this, r, s) {
    const a = this.strings;
    let l = !1;
    if (a === void 0) i = _e(this, i, n, 0), l = !Ie(i) || i !== this._$AH && i !== $e, l && (this._$AH = i);
    else {
      const d = i;
      let m, c;
      for (i = a[0], m = 0; m < a.length - 1; m++) c = _e(this, d[r + m], n, m), c === $e && (c = this._$AH[m]), l ||= !Ie(c) || c !== this._$AH[m], c === T ? i = T : i !== T && (i += (c ?? "") + a[m + 1]), this._$AH[m] = c;
    }
    l && !s && this.j(i);
  }
  j(i) {
    i === T ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, i ?? "");
  }
}
class Pn extends ct {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(i) {
    this.element[this.name] = i === T ? void 0 : i;
  }
}
class Nn extends ct {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(i) {
    this.element.toggleAttribute(this.name, !!i && i !== T);
  }
}
class qn extends ct {
  constructor(i, n, r, s, a) {
    super(i, n, r, s, a), this.type = 5;
  }
  _$AI(i, n = this) {
    if ((i = _e(this, i, n, 0) ?? T) === $e) return;
    const r = this._$AH, s = i === T && r !== T || i.capture !== r.capture || i.once !== r.once || i.passive !== r.passive, a = i !== T && (r === T || s);
    s && this.element.removeEventListener(this.name, this, r), a && this.element.addEventListener(this.name, this, i), this._$AH = i;
  }
  handleEvent(i) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, i) : this._$AH.handleEvent(i);
  }
}
class Un {
  constructor(i, n, r) {
    this.element = i, this.type = 6, this._$AN = void 0, this._$AM = n, this.options = r;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(i) {
    _e(this, i);
  }
}
const Yn = Vt.litHtmlPolyfillSupport;
Yn?.(Pe, Ne), (Vt.litHtmlVersions ??= []).push("3.3.3");
const Hn = (t, i, n) => {
  const r = n?.renderBefore ?? i;
  let s = r._$litPart$;
  if (s === void 0) {
    const a = n?.renderBefore ?? null;
    r._$litPart$ = s = new Ne(i.insertBefore(Le(), a), a, void 0, n ?? {});
  }
  return s._$AI(t), s;
};
const ei = globalThis;
class Re extends we {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const i = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= i.firstChild, i;
  }
  update(i) {
    const n = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(i), this._$Do = Hn(n, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return $e;
  }
}
Re._$litElement$ = !0, Re.finalized = !0, ei.litElementHydrateSupport?.({ LitElement: Re });
const Bn = ei.litElementPolyfillSupport;
Bn?.({ LitElement: Re });
(ei.litElementVersions ??= []).push("4.2.2");
const zn = (t) => (i, n) => {
  n !== void 0 ? n.addInitializer(() => {
    customElements.define(t, i);
  }) : customElements.define(t, i);
};
const Kn = { attribute: !0, type: String, converter: st, reflect: !1, hasChanged: Qt }, jn = (t = Kn, i, n) => {
  const { kind: r, metadata: s } = n;
  let a = globalThis.litPropertyMetadata.get(s);
  if (a === void 0 && globalThis.litPropertyMetadata.set(s, a = /* @__PURE__ */ new Map()), r === "setter" && ((t = Object.create(t)).wrapped = !0), a.set(n.name, t), r === "accessor") {
    const { name: l } = n;
    return { set(d) {
      const m = i.get.call(this);
      i.set.call(this, d), this.requestUpdate(l, m, t, !0, d);
    }, init(d) {
      return d !== void 0 && this.C(l, void 0, t, d), d;
    } };
  }
  if (r === "setter") {
    const { name: l } = n;
    return function(d) {
      const m = this[l];
      i.call(this, d), this.requestUpdate(l, m, t, !0, d);
    };
  }
  throw Error("Unsupported decorator location: " + r);
};
function ti(t) {
  return (i, n) => typeof n == "object" ? jn(t, i, n) : ((r, s, a) => {
    const l = s.hasOwnProperty(a);
    return s.constructor.createProperty(a, r), l ? Object.getOwnPropertyDescriptor(s, a) : void 0;
  })(t, i, n);
}
function L(t) {
  return ti({ ...t, state: !0, attribute: !1 });
}
function Gn(t) {
  return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
}
var j = {}, et = {}, le = {}, mi;
function qe() {
  if (mi) return le;
  mi = 1;
  function t(l) {
    return typeof l > "u" || l === null;
  }
  function i(l) {
    return typeof l == "object" && l !== null;
  }
  function n(l) {
    return Array.isArray(l) ? l : t(l) ? [] : [l];
  }
  function r(l, d) {
    if (d) {
      const m = Object.keys(d);
      for (let c = 0, p = m.length; c < p; c += 1) {
        const y = m[c];
        l[y] = d[y];
      }
    }
    return l;
  }
  function s(l, d) {
    let m = "";
    for (let c = 0; c < d; c += 1)
      m += l;
    return m;
  }
  function a(l) {
    return l === 0 && Number.NEGATIVE_INFINITY === 1 / l;
  }
  return le.isNothing = t, le.isObject = i, le.toArray = n, le.repeat = s, le.isNegativeZero = a, le.extend = r, le;
}
var wt, gi;
function Ue() {
  if (gi) return wt;
  gi = 1;
  function t(n, r) {
    let s = "";
    const a = n.reason || "(unknown reason)";
    return n.mark ? (n.mark.name && (s += 'in "' + n.mark.name + '" '), s += "(" + (n.mark.line + 1) + ":" + (n.mark.column + 1) + ")", !r && n.mark.snippet && (s += `

` + n.mark.snippet), a + " " + s) : a;
  }
  function i(n, r) {
    Error.call(this), this.name = "YAMLException", this.reason = n, this.mark = r, this.message = t(this, !1), Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = new Error().stack || "";
  }
  return i.prototype = Object.create(Error.prototype), i.prototype.constructor = i, i.prototype.toString = function(r) {
    return this.name + ": " + t(this, r);
  }, wt = i, wt;
}
var $t, yi;
function Jn() {
  if (yi) return $t;
  yi = 1;
  const t = qe();
  function i(s, a, l, d, m) {
    let c = "", p = "";
    const y = Math.floor(m / 2) - 1;
    return d - a > y && (c = " ... ", a = d - y + c.length), l - d > y && (p = " ...", l = d + y - p.length), {
      str: c + s.slice(a, l).replace(/\t/g, "→") + p,
      pos: d - a + c.length
      // relative position
    };
  }
  function n(s, a) {
    return t.repeat(" ", a - s.length) + s;
  }
  function r(s, a) {
    if (a = Object.create(a || null), !s.buffer) return null;
    a.maxLength || (a.maxLength = 79), typeof a.indent != "number" && (a.indent = 1), typeof a.linesBefore != "number" && (a.linesBefore = 3), typeof a.linesAfter != "number" && (a.linesAfter = 2);
    const l = /\r?\n|\r|\0/g, d = [0], m = [];
    let c, p = -1;
    for (; c = l.exec(s.buffer); )
      m.push(c.index), d.push(c.index + c[0].length), s.position <= c.index && p < 0 && (p = d.length - 2);
    p < 0 && (p = d.length - 1);
    let y = "";
    const S = Math.min(s.line + a.linesAfter, m.length).toString().length, I = a.maxLength - (a.indent + S + 3);
    for (let N = 1; N <= a.linesBefore && !(p - N < 0); N++) {
      const Y = i(
        s.buffer,
        d[p - N],
        m[p - N],
        s.position - (d[p] - d[p - N]),
        I
      );
      y = t.repeat(" ", a.indent) + n((s.line - N + 1).toString(), S) + " | " + Y.str + `
` + y;
    }
    const q = i(s.buffer, d[p], m[p], s.position, I);
    y += t.repeat(" ", a.indent) + n((s.line + 1).toString(), S) + " | " + q.str + `
`, y += t.repeat("-", a.indent + S + 3 + q.pos) + `^
`;
    for (let N = 1; N <= a.linesAfter && !(p + N >= m.length); N++) {
      const Y = i(
        s.buffer,
        d[p + N],
        m[p + N],
        s.position - (d[p] - d[p + N]),
        I
      );
      y += t.repeat(" ", a.indent) + n((s.line + N + 1).toString(), S) + " | " + Y.str + `
`;
    }
    return y.replace(/\n$/, "");
  }
  return $t = r, $t;
}
var _t, vi;
function G() {
  if (vi) return _t;
  vi = 1;
  const t = Ue(), i = [
    "kind",
    "multi",
    "resolve",
    "construct",
    "instanceOf",
    "predicate",
    "represent",
    "representName",
    "defaultStyle",
    "styleAliases"
  ], n = [
    "scalar",
    "sequence",
    "mapping"
  ];
  function r(a) {
    const l = {};
    return a !== null && Object.keys(a).forEach(function(d) {
      a[d].forEach(function(m) {
        l[String(m)] = d;
      });
    }), l;
  }
  function s(a, l) {
    if (l = l || {}, Object.keys(l).forEach(function(d) {
      if (i.indexOf(d) === -1)
        throw new t('Unknown option "' + d + '" is met in definition of "' + a + '" YAML type.');
    }), this.options = l, this.tag = a, this.kind = l.kind || null, this.resolve = l.resolve || function() {
      return !0;
    }, this.construct = l.construct || function(d) {
      return d;
    }, this.instanceOf = l.instanceOf || null, this.predicate = l.predicate || null, this.represent = l.represent || null, this.representName = l.representName || null, this.defaultStyle = l.defaultStyle || null, this.multi = l.multi || !1, this.styleAliases = r(l.styleAliases || null), n.indexOf(this.kind) === -1)
      throw new t('Unknown kind "' + this.kind + '" is specified for "' + a + '" YAML type.');
  }
  return _t = s, _t;
}
var At, bi;
function Xi() {
  if (bi) return At;
  bi = 1;
  const t = Ue(), i = G();
  function n(a, l) {
    const d = [];
    return a[l].forEach(function(m) {
      let c = d.length;
      d.forEach(function(p, y) {
        p.tag === m.tag && p.kind === m.kind && p.multi === m.multi && (c = y);
      }), d[c] = m;
    }), d;
  }
  function r() {
    const a = {
      scalar: {},
      sequence: {},
      mapping: {},
      fallback: {},
      multi: {
        scalar: [],
        sequence: [],
        mapping: [],
        fallback: []
      }
    };
    function l(d) {
      d.multi ? (a.multi[d.kind].push(d), a.multi.fallback.push(d)) : a[d.kind][d.tag] = a.fallback[d.tag] = d;
    }
    for (let d = 0, m = arguments.length; d < m; d += 1)
      arguments[d].forEach(l);
    return a;
  }
  function s(a) {
    return this.extend(a);
  }
  return s.prototype.extend = function(l) {
    let d = [], m = [];
    if (l instanceof i)
      m.push(l);
    else if (Array.isArray(l))
      m = m.concat(l);
    else if (l && (Array.isArray(l.implicit) || Array.isArray(l.explicit)))
      l.implicit && (d = d.concat(l.implicit)), l.explicit && (m = m.concat(l.explicit));
    else
      throw new t("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    d.forEach(function(p) {
      if (!(p instanceof i))
        throw new t("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      if (p.loadKind && p.loadKind !== "scalar")
        throw new t("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
      if (p.multi)
        throw new t("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
    }), m.forEach(function(p) {
      if (!(p instanceof i))
        throw new t("Specified list of YAML types (or a single Type object) contains a non-Type object.");
    });
    const c = Object.create(s.prototype);
    return c.implicit = (this.implicit || []).concat(d), c.explicit = (this.explicit || []).concat(m), c.compiledImplicit = n(c, "implicit"), c.compiledExplicit = n(c, "explicit"), c.compiledTypeMap = r(c.compiledImplicit, c.compiledExplicit), c;
  }, At = s, At;
}
var kt, xi;
function en() {
  if (xi) return kt;
  xi = 1;
  const t = G();
  return kt = new t("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(i) {
      return i !== null ? i : "";
    }
  }), kt;
}
var St, wi;
function tn() {
  if (wi) return St;
  wi = 1;
  const t = G();
  return St = new t("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(i) {
      return i !== null ? i : [];
    }
  }), St;
}
var Ct, $i;
function nn() {
  if ($i) return Ct;
  $i = 1;
  const t = G();
  return Ct = new t("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(i) {
      return i !== null ? i : {};
    }
  }), Ct;
}
var Et, _i;
function rn() {
  if (_i) return Et;
  _i = 1;
  const t = Xi();
  return Et = new t({
    explicit: [
      en(),
      tn(),
      nn()
    ]
  }), Et;
}
var Tt, Ai;
function on() {
  if (Ai) return Tt;
  Ai = 1;
  const t = G();
  function i(s) {
    if (s === null) return !0;
    const a = s.length;
    return a === 1 && s === "~" || a === 4 && (s === "null" || s === "Null" || s === "NULL");
  }
  function n() {
    return null;
  }
  function r(s) {
    return s === null;
  }
  return Tt = new t("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: i,
    construct: n,
    predicate: r,
    represent: {
      canonical: function() {
        return "~";
      },
      lowercase: function() {
        return "null";
      },
      uppercase: function() {
        return "NULL";
      },
      camelcase: function() {
        return "Null";
      },
      empty: function() {
        return "";
      }
    },
    defaultStyle: "lowercase"
  }), Tt;
}
var Ft, ki;
function sn() {
  if (ki) return Ft;
  ki = 1;
  const t = G();
  function i(s) {
    if (s === null) return !1;
    const a = s.length;
    return a === 4 && (s === "true" || s === "True" || s === "TRUE") || a === 5 && (s === "false" || s === "False" || s === "FALSE");
  }
  function n(s) {
    return s === "true" || s === "True" || s === "TRUE";
  }
  function r(s) {
    return Object.prototype.toString.call(s) === "[object Boolean]";
  }
  return Ft = new t("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: i,
    construct: n,
    predicate: r,
    represent: {
      lowercase: function(s) {
        return s ? "true" : "false";
      },
      uppercase: function(s) {
        return s ? "TRUE" : "FALSE";
      },
      camelcase: function(s) {
        return s ? "True" : "False";
      }
    },
    defaultStyle: "lowercase"
  }), Ft;
}
var Dt, Si;
function an() {
  if (Si) return Dt;
  Si = 1;
  const t = qe(), i = G();
  function n(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function r(c) {
    return c >= 48 && c <= 55;
  }
  function s(c) {
    return c >= 48 && c <= 57;
  }
  function a(c) {
    if (c === null) return !1;
    const p = c.length;
    let y = 0, S = !1;
    if (!p) return !1;
    let I = c[y];
    if ((I === "-" || I === "+") && (I = c[++y]), I === "0") {
      if (y + 1 === p) return !0;
      if (I = c[++y], I === "b") {
        for (y++; y < p; y++) {
          if (I = c[y], I !== "0" && I !== "1") return !1;
          S = !0;
        }
        return S && isFinite(l(c));
      }
      if (I === "x") {
        for (y++; y < p; y++) {
          if (!n(c.charCodeAt(y))) return !1;
          S = !0;
        }
        return S && isFinite(l(c));
      }
      if (I === "o") {
        for (y++; y < p; y++) {
          if (!r(c.charCodeAt(y))) return !1;
          S = !0;
        }
        return S && isFinite(l(c));
      }
    }
    for (; y < p; y++) {
      if (!s(c.charCodeAt(y)))
        return !1;
      S = !0;
    }
    return S ? isFinite(l(c)) : !1;
  }
  function l(c) {
    let p = c, y = 1, S = p[0];
    if ((S === "-" || S === "+") && (S === "-" && (y = -1), p = p.slice(1), S = p[0]), p === "0") return 0;
    if (S === "0") {
      if (p[1] === "b") return y * parseInt(p.slice(2), 2);
      if (p[1] === "x") return y * parseInt(p.slice(2), 16);
      if (p[1] === "o") return y * parseInt(p.slice(2), 8);
    }
    return y * parseInt(p, 10);
  }
  function d(c) {
    return l(c);
  }
  function m(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && c % 1 === 0 && !t.isNegativeZero(c);
  }
  return Dt = new i("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: a,
    construct: d,
    predicate: m,
    represent: {
      binary: function(c) {
        return c >= 0 ? "0b" + c.toString(2) : "-0b" + c.toString(2).slice(1);
      },
      octal: function(c) {
        return c >= 0 ? "0o" + c.toString(8) : "-0o" + c.toString(8).slice(1);
      },
      decimal: function(c) {
        return c.toString(10);
      },
      hexadecimal: function(c) {
        return c >= 0 ? "0x" + c.toString(16).toUpperCase() : "-0x" + c.toString(16).toUpperCase().slice(1);
      }
    },
    defaultStyle: "decimal",
    styleAliases: {
      binary: [2, "bin"],
      octal: [8, "oct"],
      decimal: [10, "dec"],
      hexadecimal: [16, "hex"]
    }
  }), Dt;
}
var Ot, Ci;
function ln() {
  if (Ci) return Ot;
  Ci = 1;
  const t = qe(), i = G(), n = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  ), r = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function s(c) {
    return c === null || !n.test(c) ? !1 : isFinite(parseFloat(c, 10)) ? !0 : r.test(c);
  }
  function a(c) {
    let p = c.toLowerCase();
    const y = p[0] === "-" ? -1 : 1;
    return "+-".indexOf(p[0]) >= 0 && (p = p.slice(1)), p === ".inf" ? y === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY : p === ".nan" ? NaN : y * parseFloat(p, 10);
  }
  const l = /^[-+]?[0-9]+e/;
  function d(c, p) {
    if (isNaN(c))
      switch (p) {
        case "lowercase":
          return ".nan";
        case "uppercase":
          return ".NAN";
        case "camelcase":
          return ".NaN";
      }
    else if (Number.POSITIVE_INFINITY === c)
      switch (p) {
        case "lowercase":
          return ".inf";
        case "uppercase":
          return ".INF";
        case "camelcase":
          return ".Inf";
      }
    else if (Number.NEGATIVE_INFINITY === c)
      switch (p) {
        case "lowercase":
          return "-.inf";
        case "uppercase":
          return "-.INF";
        case "camelcase":
          return "-.Inf";
      }
    else if (t.isNegativeZero(c))
      return "-0.0";
    const y = c.toString(10);
    return l.test(y) ? y.replace("e", ".e") : y;
  }
  function m(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && (c % 1 !== 0 || t.isNegativeZero(c));
  }
  return Ot = new i("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: s,
    construct: a,
    predicate: m,
    represent: d,
    defaultStyle: "lowercase"
  }), Ot;
}
var Mt, Ei;
function cn() {
  return Ei || (Ei = 1, Mt = rn().extend({
    implicit: [
      on(),
      sn(),
      an(),
      ln()
    ]
  })), Mt;
}
var Rt, Ti;
function un() {
  return Ti || (Ti = 1, Rt = cn()), Rt;
}
var Lt, Fi;
function dn() {
  if (Fi) return Lt;
  Fi = 1;
  const t = G(), i = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  ), n = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function r(l) {
    return l === null ? !1 : i.exec(l) !== null || n.exec(l) !== null;
  }
  function s(l) {
    let d = 0, m = null, c = i.exec(l);
    if (c === null && (c = n.exec(l)), c === null) throw new Error("Date resolve error");
    const p = +c[1], y = +c[2] - 1, S = +c[3];
    if (!c[4])
      return new Date(Date.UTC(p, y, S));
    const I = +c[4], q = +c[5], N = +c[6];
    if (c[7]) {
      for (d = c[7].slice(0, 3); d.length < 3; )
        d += "0";
      d = +d;
    }
    if (c[9]) {
      const Z = +c[10], B = +(c[11] || 0);
      m = (Z * 60 + B) * 6e4, c[9] === "-" && (m = -m);
    }
    const Y = new Date(Date.UTC(p, y, S, I, q, N, d));
    return m && Y.setTime(Y.getTime() - m), Y;
  }
  function a(l) {
    return l.toISOString();
  }
  return Lt = new t("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: r,
    construct: s,
    instanceOf: Date,
    represent: a
  }), Lt;
}
var It, Di;
function hn() {
  if (Di) return It;
  Di = 1;
  const t = G();
  function i(n) {
    return n === "<<" || n === null;
  }
  return It = new t("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: i
  }), It;
}
var Pt, Oi;
function pn() {
  if (Oi) return Pt;
  Oi = 1;
  const t = G(), i = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=
\r`;
  function n(l) {
    if (l === null) return !1;
    let d = 0;
    const m = l.length, c = i;
    for (let p = 0; p < m; p++) {
      const y = c.indexOf(l.charAt(p));
      if (!(y > 64)) {
        if (y < 0) return !1;
        d += 6;
      }
    }
    return d % 8 === 0;
  }
  function r(l) {
    const d = l.replace(/[\r\n=]/g, ""), m = d.length, c = i;
    let p = 0;
    const y = [];
    for (let I = 0; I < m; I++)
      I % 4 === 0 && I && (y.push(p >> 16 & 255), y.push(p >> 8 & 255), y.push(p & 255)), p = p << 6 | c.indexOf(d.charAt(I));
    const S = m % 4 * 6;
    return S === 0 ? (y.push(p >> 16 & 255), y.push(p >> 8 & 255), y.push(p & 255)) : S === 18 ? (y.push(p >> 10 & 255), y.push(p >> 2 & 255)) : S === 12 && y.push(p >> 4 & 255), new Uint8Array(y);
  }
  function s(l) {
    let d = "", m = 0;
    const c = l.length, p = i;
    for (let S = 0; S < c; S++)
      S % 3 === 0 && S && (d += p[m >> 18 & 63], d += p[m >> 12 & 63], d += p[m >> 6 & 63], d += p[m & 63]), m = (m << 8) + l[S];
    const y = c % 3;
    return y === 0 ? (d += p[m >> 18 & 63], d += p[m >> 12 & 63], d += p[m >> 6 & 63], d += p[m & 63]) : y === 2 ? (d += p[m >> 10 & 63], d += p[m >> 4 & 63], d += p[m << 2 & 63], d += p[64]) : y === 1 && (d += p[m >> 2 & 63], d += p[m << 4 & 63], d += p[64], d += p[64]), d;
  }
  function a(l) {
    return Object.prototype.toString.call(l) === "[object Uint8Array]";
  }
  return Pt = new t("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: n,
    construct: r,
    predicate: a,
    represent: s
  }), Pt;
}
var Nt, Mi;
function fn() {
  if (Mi) return Nt;
  Mi = 1;
  const t = G(), i = Object.prototype.hasOwnProperty, n = Object.prototype.toString;
  function r(a) {
    if (a === null) return !0;
    const l = {}, d = a;
    for (let m = 0, c = d.length; m < c; m += 1) {
      const p = d[m];
      let y = !1;
      if (n.call(p) !== "[object Object]") return !1;
      let S;
      for (S in p)
        if (i.call(p, S))
          if (!y) y = !0;
          else return !1;
      if (!y || i.call(l, S)) return !1;
      Object.defineProperty(l, S, { value: !0 });
    }
    return !0;
  }
  function s(a) {
    return a !== null ? a : [];
  }
  return Nt = new t("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: r,
    construct: s
  }), Nt;
}
var qt, Ri;
function mn() {
  if (Ri) return qt;
  Ri = 1;
  const t = G(), i = Object.prototype.toString;
  function n(s) {
    if (s === null) return !0;
    const a = s, l = new Array(a.length);
    for (let d = 0, m = a.length; d < m; d += 1) {
      const c = a[d];
      if (i.call(c) !== "[object Object]") return !1;
      const p = Object.keys(c);
      if (p.length !== 1) return !1;
      l[d] = [p[0], c[p[0]]];
    }
    return !0;
  }
  function r(s) {
    if (s === null) return [];
    const a = s, l = new Array(a.length);
    for (let d = 0, m = a.length; d < m; d += 1) {
      const c = a[d], p = Object.keys(c);
      l[d] = [p[0], c[p[0]]];
    }
    return l;
  }
  return qt = new t("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: n,
    construct: r
  }), qt;
}
var Ut, Li;
function gn() {
  if (Li) return Ut;
  Li = 1;
  const t = G(), i = Object.prototype.hasOwnProperty;
  function n(s) {
    if (s === null) return !0;
    const a = s;
    for (const l in a)
      if (i.call(a, l) && a[l] !== null)
        return !1;
    return !0;
  }
  function r(s) {
    return s !== null ? s : {};
  }
  return Ut = new t("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: n,
    construct: r
  }), Ut;
}
var Yt, Ii;
function ii() {
  return Ii || (Ii = 1, Yt = un().extend({
    implicit: [
      dn(),
      hn()
    ],
    explicit: [
      pn(),
      fn(),
      mn(),
      gn()
    ]
  })), Yt;
}
var Pi;
function Wn() {
  if (Pi) return et;
  Pi = 1;
  const t = qe(), i = Ue(), n = Jn(), r = ii(), s = Object.prototype.hasOwnProperty, a = 1, l = 2, d = 3, m = 4, c = 1, p = 2, y = 3, S = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, I = /[\x85\u2028\u2029]/, q = /[,\[\]{}]/, N = /^(?:!|!!|![0-9A-Za-z-]+!)$/, Y = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function Z(e) {
    return Object.prototype.toString.call(e);
  }
  function B(e) {
    return e === 10 || e === 13;
  }
  function J(e) {
    return e === 9 || e === 32;
  }
  function K(e) {
    return e === 9 || e === 32 || e === 10 || e === 13;
  }
  function se(e) {
    return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
  }
  function dt(e) {
    if (e >= 48 && e <= 57)
      return e - 48;
    const u = e | 32;
    return u >= 97 && u <= 102 ? u - 97 + 10 : -1;
  }
  function ht(e) {
    return e === 120 ? 2 : e === 117 ? 4 : e === 85 ? 8 : 0;
  }
  function Ye(e) {
    return e >= 48 && e <= 57 ? e - 48 : -1;
  }
  function ke(e) {
    switch (e) {
      case 48:
        return "\0";
      case 97:
        return "\x07";
      case 98:
        return "\b";
      case 116:
        return "	";
      case 9:
        return "	";
      case 110:
        return `
`;
      case 118:
        return "\v";
      case 102:
        return "\f";
      case 114:
        return "\r";
      case 101:
        return "\x1B";
      case 32:
        return " ";
      case 34:
        return '"';
      case 47:
        return "/";
      case 92:
        return "\\";
      case 78:
        return "";
      case 95:
        return " ";
      case 76:
        return "\u2028";
      case 80:
        return "\u2029";
      default:
        return "";
    }
  }
  function pt(e) {
    return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode(
      (e - 65536 >> 10) + 55296,
      (e - 65536 & 1023) + 56320
    );
  }
  function Se(e, u, g) {
    u === "__proto__" ? Object.defineProperty(e, u, {
      configurable: !0,
      enumerable: !0,
      writable: !0,
      value: g
    }) : e[u] = g;
  }
  const He = new Array(256), Ce = new Array(256);
  for (let e = 0; e < 256; e++)
    He[e] = ke(e) ? 1 : 0, Ce[e] = ke(e);
  function z(e, u) {
    this.input = e, this.filename = u.filename || null, this.schema = u.schema || r, this.onWarning = u.onWarning || null, this.legacy = u.legacy || !1, this.json = u.json || !1, this.listener = u.listener || null, this.maxDepth = typeof u.maxDepth == "number" ? u.maxDepth : 100, this.maxTotalMergeKeys = typeof u.maxTotalMergeKeys == "number" ? u.maxTotalMergeKeys : 1e4, this.implicitTypes = this.schema.compiledImplicit, this.typeMap = this.schema.compiledTypeMap, this.length = e.length, this.position = 0, this.line = 0, this.lineStart = 0, this.lineIndent = 0, this.depth = 0, this.totalMergeKeys = 0, this.firstTabInLine = -1, this.documents = [], this.anchorMapTransactions = [];
  }
  function Be(e, u) {
    const g = {
      name: e.filename,
      buffer: e.input.slice(0, -1),
      // omit trailing \0
      position: e.position,
      line: e.line,
      column: e.position - e.lineStart
    };
    return g.snippet = n(g), new i(u, g);
  }
  function F(e, u) {
    throw Be(e, u);
  }
  function me(e, u) {
    e.onWarning && e.onWarning.call(null, Be(e, u));
  }
  function X(e, u, g) {
    const x = e.anchorMapTransactions;
    if (x.length !== 0) {
      const f = x[x.length - 1];
      s.call(f, u) || (f[u] = {
        existed: s.call(e.anchorMap, u),
        value: e.anchorMap[u]
      });
    }
    e.anchorMap[u] = g;
  }
  function ft(e) {
    e.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function ue(e) {
    const u = e.anchorMapTransactions.pop(), g = e.anchorMapTransactions;
    if (g.length === 0) return;
    const x = g[g.length - 1], f = Object.keys(u);
    for (let A = 0, o = f.length; A < o; A += 1) {
      const h = f[A];
      s.call(x, h) || (x[h] = u[h]);
    }
  }
  function mt(e) {
    const u = e.anchorMapTransactions.pop(), g = Object.keys(u);
    for (let x = g.length - 1; x >= 0; x -= 1) {
      const f = u[g[x]];
      f.existed ? e.anchorMap[g[x]] = f.value : delete e.anchorMap[g[x]];
    }
  }
  function Ee(e) {
    return {
      position: e.position,
      line: e.line,
      lineStart: e.lineStart,
      lineIndent: e.lineIndent,
      firstTabInLine: e.firstTabInLine,
      tag: e.tag,
      anchor: e.anchor,
      kind: e.kind,
      result: e.result
    };
  }
  function ge(e, u) {
    e.position = u.position, e.line = u.line, e.lineStart = u.lineStart, e.lineIndent = u.lineIndent, e.firstTabInLine = u.firstTabInLine, e.tag = u.tag, e.anchor = u.anchor, e.kind = u.kind, e.result = u.result;
  }
  const ze = {
    YAML: function(u, g, x) {
      u.version !== null && F(u, "duplication of %YAML directive"), x.length !== 1 && F(u, "YAML directive accepts exactly one argument");
      const f = /^([0-9]+)\.([0-9]+)$/.exec(x[0]);
      f === null && F(u, "ill-formed argument of the YAML directive");
      const A = parseInt(f[1], 10), o = parseInt(f[2], 10);
      A !== 1 && F(u, "unacceptable YAML version of the document"), u.version = x[0], u.checkLineBreaks = o < 2, o !== 1 && o !== 2 && me(u, "unsupported YAML version of the document");
    },
    TAG: function(u, g, x) {
      let f;
      x.length !== 2 && F(u, "TAG directive accepts exactly two arguments");
      const A = x[0];
      f = x[1], N.test(A) || F(u, "ill-formed tag handle (first argument) of the TAG directive"), s.call(u.tagMap, A) && F(u, 'there is a previously declared suffix for "' + A + '" tag handle'), Y.test(f) || F(u, "ill-formed tag prefix (second argument) of the TAG directive");
      try {
        f = decodeURIComponent(f);
      } catch {
        F(u, "tag prefix is malformed: " + f);
      }
      u.tagMap[A] = f;
    }
  };
  function W(e, u, g, x) {
    if (u < g) {
      const f = e.input.slice(u, g);
      if (x)
        for (let A = 0, o = f.length; A < o; A += 1) {
          const h = f.charCodeAt(A);
          h === 9 || h >= 32 && h <= 1114111 || F(e, "expected valid JSON character");
        }
      else S.test(f) && F(e, "the stream contains non-printable characters");
      e.result += f;
    }
  }
  function ae(e, u, g, x) {
    t.isObject(g) || F(e, "cannot merge mappings; the provided source object is unacceptable");
    const f = Object.keys(g);
    for (let A = 0, o = f.length; A < o; A += 1) {
      const h = f[A];
      e.maxTotalMergeKeys !== -1 && ++e.totalMergeKeys > e.maxTotalMergeKeys && F(e, "merge keys exceeded maxTotalMergeKeys (" + e.maxTotalMergeKeys + ")"), s.call(u, h) || (Se(u, h, g[h]), x[h] = !0);
    }
  }
  function ee(e, u, g, x, f, A, o, h, $) {
    if (Array.isArray(f)) {
      f = Array.prototype.slice.call(f);
      for (let v = 0, b = f.length; v < b; v += 1)
        Array.isArray(f[v]) && F(e, "nested arrays are not supported inside keys"), typeof f == "object" && Z(f[v]) === "[object Object]" && (f[v] = "[object Object]");
    }
    if (typeof f == "object" && Z(f) === "[object Object]" && (f = "[object Object]"), f = String(f), u === null && (u = {}), x === "tag:yaml.org,2002:merge")
      if (Array.isArray(A))
        for (let v = 0, b = A.length; v < b; v += 1)
          ae(e, u, A[v], g);
      else
        ae(e, u, A, g);
    else
      !e.json && !s.call(g, f) && s.call(u, f) && (e.line = o || e.line, e.lineStart = h || e.lineStart, e.position = $ || e.position, F(e, "duplicated mapping key")), Se(u, f, A), delete g[f];
    return u;
  }
  function ye(e) {
    const u = e.input.charCodeAt(e.position);
    u === 10 ? e.position++ : u === 13 ? (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++) : F(e, "a line break is expected"), e.line += 1, e.lineStart = e.position, e.firstTabInLine = -1;
  }
  function H(e, u, g) {
    let x = 0, f = e.input.charCodeAt(e.position);
    for (; f !== 0; ) {
      for (; J(f); )
        f === 9 && e.firstTabInLine === -1 && (e.firstTabInLine = e.position), f = e.input.charCodeAt(++e.position);
      if (u && f === 35)
        do
          f = e.input.charCodeAt(++e.position);
        while (f !== 10 && f !== 13 && f !== 0);
      if (B(f))
        for (ye(e), f = e.input.charCodeAt(e.position), x++, e.lineIndent = 0; f === 32; )
          e.lineIndent++, f = e.input.charCodeAt(++e.position);
      else
        break;
    }
    return g !== -1 && x !== 0 && e.lineIndent < g && me(e, "deficient indentation"), x;
  }
  function ve(e) {
    let u = e.position, g = e.input.charCodeAt(u);
    return !!((g === 45 || g === 46) && g === e.input.charCodeAt(u + 1) && g === e.input.charCodeAt(u + 2) && (u += 3, g = e.input.charCodeAt(u), g === 0 || K(g)));
  }
  function te(e, u) {
    u === 1 ? e.result += " " : u > 1 && (e.result += t.repeat(`
`, u - 1));
  }
  function Ke(e, u, g) {
    let x, f, A, o, h, $;
    const v = e.kind, b = e.result;
    let _ = e.input.charCodeAt(e.position);
    if (K(_) || se(_) || _ === 35 || _ === 38 || _ === 42 || _ === 33 || _ === 124 || _ === 62 || _ === 39 || _ === 34 || _ === 37 || _ === 64 || _ === 96)
      return !1;
    if (_ === 63 || _ === 45) {
      const w = e.input.charCodeAt(e.position + 1);
      if (K(w) || g && se(w))
        return !1;
    }
    for (e.kind = "scalar", e.result = "", x = f = e.position, A = !1; _ !== 0; ) {
      if (_ === 58) {
        const w = e.input.charCodeAt(e.position + 1);
        if (K(w) || g && se(w))
          break;
      } else if (_ === 35) {
        const w = e.input.charCodeAt(e.position - 1);
        if (K(w))
          break;
      } else {
        if (e.position === e.lineStart && ve(e) || g && se(_))
          break;
        if (B(_))
          if (o = e.line, h = e.lineStart, $ = e.lineIndent, H(e, !1, -1), e.lineIndent >= u) {
            A = !0, _ = e.input.charCodeAt(e.position);
            continue;
          } else {
            e.position = f, e.line = o, e.lineStart = h, e.lineIndent = $;
            break;
          }
      }
      A && (W(e, x, f, !1), te(e, e.line - o), x = f = e.position, A = !1), J(_) || (f = e.position + 1), _ = e.input.charCodeAt(++e.position);
    }
    return W(e, x, f, !1), e.result ? !0 : (e.kind = v, e.result = b, !1);
  }
  function je(e, u) {
    let g, x, f = e.input.charCodeAt(e.position);
    if (f !== 39)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (f = e.input.charCodeAt(e.position)) !== 0; )
      if (f === 39)
        if (W(e, g, e.position, !0), f = e.input.charCodeAt(++e.position), f === 39)
          g = e.position, e.position++, x = e.position;
        else
          return !0;
      else B(f) ? (W(e, g, x, !0), te(e, H(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ve(e) ? F(e, "unexpected end of the document within a single quoted scalar") : (e.position++, J(f) || (x = e.position));
    F(e, "unexpected end of the stream within a single quoted scalar");
  }
  function Te(e, u) {
    let g, x, f, A = e.input.charCodeAt(e.position);
    if (A !== 34)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (A = e.input.charCodeAt(e.position)) !== 0; ) {
      if (A === 34)
        return W(e, g, e.position, !0), e.position++, !0;
      if (A === 92) {
        if (W(e, g, e.position, !0), A = e.input.charCodeAt(++e.position), B(A))
          H(e, !1, u);
        else if (A < 256 && He[A])
          e.result += Ce[A], e.position++;
        else if ((f = ht(A)) > 0) {
          let o = f, h = 0;
          for (; o > 0; o--)
            A = e.input.charCodeAt(++e.position), (f = dt(A)) >= 0 ? h = (h << 4) + f : F(e, "expected hexadecimal character");
          e.result += pt(h), e.position++;
        } else
          F(e, "unknown escape sequence");
        g = x = e.position;
      } else B(A) ? (W(e, g, x, !0), te(e, H(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ve(e) ? F(e, "unexpected end of the document within a double quoted scalar") : (e.position++, J(A) || (x = e.position));
    }
    F(e, "unexpected end of the stream within a double quoted scalar");
  }
  function Ge(e, u) {
    let g = !0, x, f, A;
    const o = e.tag;
    let h;
    const $ = e.anchor;
    let v, b, _, w;
    const E = /* @__PURE__ */ Object.create(null);
    let C, O, M, P = e.input.charCodeAt(e.position);
    if (P === 91)
      v = 93, w = !1, h = [];
    else if (P === 123)
      v = 125, w = !0, h = {};
    else
      return !1;
    for (e.anchor !== null && X(e, e.anchor, h), P = e.input.charCodeAt(++e.position); P !== 0; ) {
      if (H(e, !0, u), P = e.input.charCodeAt(e.position), P === v)
        return e.position++, e.tag = o, e.anchor = $, e.kind = w ? "mapping" : "sequence", e.result = h, !0;
      if (g ? P === 44 && F(e, "expected the node content, but found ','") : F(e, "missed comma between flow collection entries"), O = C = M = null, b = _ = !1, P === 63) {
        const U = e.input.charCodeAt(e.position + 1);
        K(U) && (b = _ = !0, e.position++, H(e, !0, u));
      }
      x = e.line, f = e.lineStart, A = e.position, ne(e, u, a, !1, !0), O = e.tag, C = e.result, H(e, !0, u), P = e.input.charCodeAt(e.position), (_ || e.line === x) && P === 58 && (b = !0, P = e.input.charCodeAt(++e.position), H(e, !0, u), ne(e, u, a, !1, !0), M = e.result), w ? ee(e, h, E, O, C, M, x, f, A) : b ? h.push(ee(e, null, E, O, C, M, x, f, A)) : h.push(C), H(e, !0, u), P = e.input.charCodeAt(e.position), P === 44 ? (g = !0, P = e.input.charCodeAt(++e.position)) : g = !1;
    }
    F(e, "unexpected end of the stream within a flow collection");
  }
  function Je(e, u) {
    let g, x = c, f = !1, A = !1, o = u, h = 0, $ = !1, v, b = e.input.charCodeAt(e.position);
    if (b === 124)
      g = !1;
    else if (b === 62)
      g = !0;
    else
      return !1;
    for (e.kind = "scalar", e.result = ""; b !== 0; )
      if (b = e.input.charCodeAt(++e.position), b === 43 || b === 45)
        c === x ? x = b === 43 ? y : p : F(e, "repeat of a chomping mode identifier");
      else if ((v = Ye(b)) >= 0)
        v === 0 ? F(e, "bad explicit indentation width of a block scalar; it cannot be less than one") : A ? F(e, "repeat of an indentation width identifier") : (o = u + v - 1, A = !0);
      else
        break;
    if (J(b)) {
      do
        b = e.input.charCodeAt(++e.position);
      while (J(b));
      if (b === 35)
        do
          b = e.input.charCodeAt(++e.position);
        while (!B(b) && b !== 0);
    }
    for (; b !== 0; ) {
      for (ye(e), e.lineIndent = 0, b = e.input.charCodeAt(e.position); (!A || e.lineIndent < o) && b === 32; )
        e.lineIndent++, b = e.input.charCodeAt(++e.position);
      if (!A && e.lineIndent > o && (o = e.lineIndent), B(b)) {
        h++;
        continue;
      }
      if (!A && o === 0 && F(e, "missing indentation for block scalar"), e.lineIndent < o) {
        x === y ? e.result += t.repeat(`
`, f ? 1 + h : h) : x === c && f && (e.result += `
`);
        break;
      }
      g ? J(b) ? ($ = !0, e.result += t.repeat(`
`, f ? 1 + h : h)) : $ ? ($ = !1, e.result += t.repeat(`
`, h + 1)) : h === 0 ? f && (e.result += " ") : e.result += t.repeat(`
`, h) : e.result += t.repeat(`
`, f ? 1 + h : h), f = !0, A = !0, h = 0;
      const _ = e.position;
      for (; !B(b) && b !== 0; )
        b = e.input.charCodeAt(++e.position);
      W(e, _, e.position, !1);
    }
    return !0;
  }
  function ie(e, u) {
    const g = e.tag, x = e.anchor, f = [];
    let A = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && X(e, e.anchor, f);
    let o = e.input.charCodeAt(e.position);
    for (; o !== 0 && (e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, F(e, "tab characters must not be used in indentation")), o === 45); ) {
      const h = e.input.charCodeAt(e.position + 1);
      if (!K(h))
        break;
      if (A = !0, e.position++, H(e, !0, -1) && e.lineIndent <= u) {
        f.push(null), o = e.input.charCodeAt(e.position);
        continue;
      }
      const $ = e.line;
      if (ne(e, u, d, !1, !0), f.push(e.result), H(e, !0, -1), o = e.input.charCodeAt(e.position), (e.line === $ || e.lineIndent > u) && o !== 0)
        F(e, "bad indentation of a sequence entry");
      else if (e.lineIndent < u)
        break;
    }
    return A ? (e.tag = g, e.anchor = x, e.kind = "sequence", e.result = f, !0) : !1;
  }
  function We(e, u, g) {
    let x, f, A, o;
    const h = e.tag, $ = e.anchor, v = {}, b = /* @__PURE__ */ Object.create(null);
    let _ = null, w = null, E = null, C = !1, O = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && X(e, e.anchor, v);
    let M = e.input.charCodeAt(e.position);
    for (; M !== 0; ) {
      !C && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, F(e, "tab characters must not be used in indentation"));
      const P = e.input.charCodeAt(e.position + 1), U = e.line;
      if ((M === 63 || M === 58) && K(P))
        M === 63 ? (C && (ee(e, v, b, _, w, null, f, A, o), _ = w = E = null), O = !0, C = !0, x = !0) : C ? (C = !1, x = !0) : F(e, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line"), e.position += 1, M = P;
      else {
        if (f = e.line, A = e.lineStart, o = e.position, !ne(e, g, l, !1, !0))
          break;
        if (e.line === U) {
          for (M = e.input.charCodeAt(e.position); J(M); )
            M = e.input.charCodeAt(++e.position);
          if (M === 58)
            M = e.input.charCodeAt(++e.position), K(M) || F(e, "a whitespace character is expected after the key-value separator within a block mapping"), C && (ee(e, v, b, _, w, null, f, A, o), _ = w = E = null), O = !0, C = !1, x = !1, _ = e.tag, w = e.result;
          else if (O)
            F(e, "can not read an implicit mapping pair; a colon is missed");
          else
            return e.tag = h, e.anchor = $, !0;
        } else if (O)
          F(e, "can not read a block mapping entry; a multiline key may not be an implicit key");
        else
          return e.tag = h, e.anchor = $, !0;
      }
      if ((e.line === U || e.lineIndent > u) && (C && (f = e.line, A = e.lineStart, o = e.position), ne(e, u, m, !0, x) && (C ? w = e.result : E = e.result), C || (ee(e, v, b, _, w, E, f, A, o), _ = w = E = null), H(e, !0, -1), M = e.input.charCodeAt(e.position)), (e.line === U || e.lineIndent > u) && M !== 0)
        F(e, "bad indentation of a mapping entry");
      else if (e.lineIndent < u)
        break;
    }
    return C && ee(e, v, b, _, w, null, f, A, o), O && (e.tag = h, e.anchor = $, e.kind = "mapping", e.result = v), O;
  }
  function gt(e) {
    let u = !1, g = !1, x, f, A = e.input.charCodeAt(e.position);
    if (A !== 33) return !1;
    e.tag !== null && F(e, "duplication of a tag property"), A = e.input.charCodeAt(++e.position), A === 60 ? (u = !0, A = e.input.charCodeAt(++e.position)) : A === 33 ? (g = !0, x = "!!", A = e.input.charCodeAt(++e.position)) : x = "!";
    let o = e.position;
    if (u) {
      do
        A = e.input.charCodeAt(++e.position);
      while (A !== 0 && A !== 62);
      e.position < e.length ? (f = e.input.slice(o, e.position), A = e.input.charCodeAt(++e.position)) : F(e, "unexpected end of the stream within a verbatim tag");
    } else {
      for (; A !== 0 && !K(A); )
        A === 33 && (g ? F(e, "tag suffix cannot contain exclamation marks") : (x = e.input.slice(o - 1, e.position + 1), N.test(x) || F(e, "named tag handle cannot contain such characters"), g = !0, o = e.position + 1)), A = e.input.charCodeAt(++e.position);
      f = e.input.slice(o, e.position), q.test(f) && F(e, "tag suffix cannot contain flow indicator characters");
    }
    f && !Y.test(f) && F(e, "tag name cannot contain such characters: " + f);
    try {
      f = decodeURIComponent(f);
    } catch {
      F(e, "tag name is malformed: " + f);
    }
    return u ? e.tag = f : s.call(e.tagMap, x) ? e.tag = e.tagMap[x] + f : x === "!" ? e.tag = "!" + f : x === "!!" ? e.tag = "tag:yaml.org,2002:" + f : F(e, 'undeclared tag handle "' + x + '"'), !0;
  }
  function Ze(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 38) return !1;
    e.anchor !== null && F(e, "duplication of an anchor property"), u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !K(u) && !se(u); )
      u = e.input.charCodeAt(++e.position);
    return e.position === g && F(e, "name of an anchor node must contain at least one character"), e.anchor = e.input.slice(g, e.position), !0;
  }
  function Qe(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 42) return !1;
    u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !K(u) && !se(u); )
      u = e.input.charCodeAt(++e.position);
    e.position === g && F(e, "name of an alias node must contain at least one character");
    const x = e.input.slice(g, e.position);
    return s.call(e.anchorMap, x) || F(e, 'unidentified alias "' + x + '"'), e.result = e.anchorMap[x], H(e, !0, -1), !0;
  }
  function yt(e, u, g, x) {
    const f = Ee(e);
    return ft(e), ge(e, u), e.tag = null, e.anchor = null, e.kind = null, e.result = null, We(e, g, x) && e.kind === "mapping" ? (ue(e), !0) : (mt(e), ge(e, f), !1);
  }
  function ne(e, u, g, x, f) {
    let A, o, h = 1, $ = !1, v = !1, b = null, _, w, E;
    e.depth >= e.maxDepth && F(e, "nesting exceeded maxDepth (" + e.maxDepth + ")"), e.depth += 1, e.listener !== null && e.listener("open", e), e.tag = null, e.anchor = null, e.kind = null, e.result = null;
    const C = A = o = m === g || d === g;
    if (x && H(e, !0, -1) && ($ = !0, e.lineIndent > u ? h = 1 : e.lineIndent === u ? h = 0 : e.lineIndent < u && (h = -1)), h === 1)
      for (; ; ) {
        const O = e.input.charCodeAt(e.position), M = Ee(e);
        if ($ && (O === 33 && e.tag !== null || O === 38 && e.anchor !== null) || !gt(e) && !Ze(e))
          break;
        b === null && (b = M), H(e, !0, -1) ? ($ = !0, o = C, e.lineIndent > u ? h = 1 : e.lineIndent === u ? h = 0 : e.lineIndent < u && (h = -1)) : o = !1;
      }
    if (o && (o = $ || f), h === 1 || m === g)
      if (a === g || l === g ? w = u : w = u + 1, E = e.position - e.lineStart, h === 1)
        if (o && (ie(e, E) || We(e, E, w)) || Ge(e, w))
          v = !0;
        else {
          const O = e.input.charCodeAt(e.position);
          b !== null && C && !o && O !== 124 && O !== 62 && yt(
            e,
            b,
            b.position - b.lineStart,
            w
          ) || A && Je(e, w) || je(e, w) || Te(e, w) ? v = !0 : Qe(e) ? (v = !0, (e.tag !== null || e.anchor !== null) && F(e, "alias node should not have any properties")) : Ke(e, w, a === g) && (v = !0, e.tag === null && (e.tag = "?")), e.anchor !== null && X(e, e.anchor, e.result);
        }
      else h === 0 && (v = o && ie(e, E));
    if (e.tag === null)
      e.anchor !== null && X(e, e.anchor, e.result);
    else if (e.tag === "?") {
      e.result !== null && e.kind !== "scalar" && F(e, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + e.kind + '"');
      for (let O = 0, M = e.implicitTypes.length; O < M; O += 1)
        if (_ = e.implicitTypes[O], _.resolve(e.result)) {
          e.result = _.construct(e.result), e.tag = _.tag, e.anchor !== null && X(e, e.anchor, e.result);
          break;
        }
    } else if (e.tag !== "!") {
      if (s.call(e.typeMap[e.kind || "fallback"], e.tag))
        _ = e.typeMap[e.kind || "fallback"][e.tag];
      else {
        _ = null;
        const O = e.typeMap.multi[e.kind || "fallback"];
        for (let M = 0, P = O.length; M < P; M += 1)
          if (e.tag.slice(0, O[M].tag.length) === O[M].tag) {
            _ = O[M];
            break;
          }
      }
      _ || F(e, "unknown tag !<" + e.tag + ">"), e.result !== null && _.kind !== e.kind && F(e, "unacceptable node kind for !<" + e.tag + '> tag; it should be "' + _.kind + '", not "' + e.kind + '"'), _.resolve(e.result, e.tag) ? (e.result = _.construct(e.result, e.tag), e.anchor !== null && X(e, e.anchor, e.result)) : F(e, "cannot resolve a node with !<" + e.tag + "> explicit tag");
    }
    return e.listener !== null && e.listener("close", e), e.depth -= 1, e.tag !== null || e.anchor !== null || v;
  }
  function vt(e) {
    const u = e.position;
    let g = !1, x;
    for (e.version = null, e.checkLineBreaks = e.legacy, e.tagMap = /* @__PURE__ */ Object.create(null), e.anchorMap = /* @__PURE__ */ Object.create(null); (x = e.input.charCodeAt(e.position)) !== 0 && (H(e, !0, -1), x = e.input.charCodeAt(e.position), !(e.lineIndent > 0 || x !== 37)); ) {
      g = !0, x = e.input.charCodeAt(++e.position);
      let f = e.position;
      for (; x !== 0 && !K(x); )
        x = e.input.charCodeAt(++e.position);
      const A = e.input.slice(f, e.position), o = [];
      for (A.length < 1 && F(e, "directive name must not be less than one character in length"); x !== 0; ) {
        for (; J(x); )
          x = e.input.charCodeAt(++e.position);
        if (x === 35) {
          do
            x = e.input.charCodeAt(++e.position);
          while (x !== 0 && !B(x));
          break;
        }
        if (B(x)) break;
        for (f = e.position; x !== 0 && !K(x); )
          x = e.input.charCodeAt(++e.position);
        o.push(e.input.slice(f, e.position));
      }
      x !== 0 && ye(e), s.call(ze, A) ? ze[A](e, A, o) : me(e, 'unknown document directive "' + A + '"');
    }
    if (H(e, !0, -1), e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 ? (e.position += 3, H(e, !0, -1)) : g && F(e, "directives end mark is expected"), ne(e, e.lineIndent - 1, m, !1, !0), H(e, !0, -1), e.checkLineBreaks && I.test(e.input.slice(u, e.position)) && me(e, "non-ASCII line breaks are interpreted as content"), e.documents.push(e.result), e.position === e.lineStart && ve(e)) {
      e.input.charCodeAt(e.position) === 46 && (e.position += 3, H(e, !0, -1));
      return;
    }
    e.position < e.length - 1 && F(e, "end of the stream or a document separator is expected");
  }
  function Ve(e, u) {
    e = String(e), u = u || {}, e.length !== 0 && (e.charCodeAt(e.length - 1) !== 10 && e.charCodeAt(e.length - 1) !== 13 && (e += `
`), e.charCodeAt(0) === 65279 && (e = e.slice(1)));
    const g = new z(e, u), x = e.indexOf("\0");
    for (x !== -1 && (g.position = x, F(g, "null byte is not allowed in input")), g.input += "\0"; g.input.charCodeAt(g.position) === 32; )
      g.lineIndent += 1, g.position += 1;
    for (; g.position < g.length - 1; )
      vt(g);
    return g.documents;
  }
  function Xe(e, u, g) {
    u !== null && typeof u == "object" && typeof g > "u" && (g = u, u = null);
    const x = Ve(e, g);
    if (typeof u != "function")
      return x;
    for (let f = 0, A = x.length; f < A; f += 1)
      u(x[f]);
  }
  function bt(e, u) {
    const g = Ve(e, u);
    if (g.length !== 0) {
      if (g.length === 1)
        return g[0];
      throw new i("expected a single document in the stream, but found more");
    }
  }
  return et.loadAll = Xe, et.load = bt, et;
}
var Ht = {}, Ni;
function Zn() {
  if (Ni) return Ht;
  Ni = 1;
  const t = qe(), i = Ue(), n = ii(), r = Object.prototype.toString, s = Object.prototype.hasOwnProperty, a = 65279, l = 9, d = 10, m = 13, c = 32, p = 33, y = 34, S = 35, I = 37, q = 38, N = 39, Y = 42, Z = 44, B = 45, J = 58, K = 61, se = 62, dt = 63, ht = 64, Ye = 91, ke = 93, pt = 96, Se = 123, He = 124, Ce = 125, z = {};
  z[0] = "\\0", z[7] = "\\a", z[8] = "\\b", z[9] = "\\t", z[10] = "\\n", z[11] = "\\v", z[12] = "\\f", z[13] = "\\r", z[27] = "\\e", z[34] = '\\"', z[92] = "\\\\", z[133] = "\\N", z[160] = "\\_", z[8232] = "\\L", z[8233] = "\\P";
  const Be = [
    "y",
    "Y",
    "yes",
    "Yes",
    "YES",
    "on",
    "On",
    "ON",
    "n",
    "N",
    "no",
    "No",
    "NO",
    "off",
    "Off",
    "OFF"
  ], F = /^[-+]?[0-9_]+(?::[0-9_]+)+(?:\.[0-9_]*)?$/;
  function me(o, h) {
    if (h === null) return {};
    const $ = {}, v = Object.keys(h);
    for (let b = 0, _ = v.length; b < _; b += 1) {
      let w = v[b], E = String(h[w]);
      w.slice(0, 2) === "!!" && (w = "tag:yaml.org,2002:" + w.slice(2));
      const C = o.compiledTypeMap.fallback[w];
      C && s.call(C.styleAliases, E) && (E = C.styleAliases[E]), $[w] = E;
    }
    return $;
  }
  function X(o) {
    let h, $;
    const v = o.toString(16).toUpperCase();
    if (o <= 255)
      h = "x", $ = 2;
    else if (o <= 65535)
      h = "u", $ = 4;
    else if (o <= 4294967295)
      h = "U", $ = 8;
    else
      throw new i("code point within a string may not be greater than 0xFFFFFFFF");
    return "\\" + h + t.repeat("0", $ - v.length) + v;
  }
  const ft = 1, ue = 2;
  function mt(o) {
    this.schema = o.schema || n, this.indent = Math.max(1, o.indent || 2), this.noArrayIndent = o.noArrayIndent || !1, this.skipInvalid = o.skipInvalid || !1, this.flowLevel = t.isNothing(o.flowLevel) ? -1 : o.flowLevel, this.styleMap = me(this.schema, o.styles || null), this.sortKeys = o.sortKeys || !1, this.lineWidth = o.lineWidth || 80, this.noRefs = o.noRefs || !1, this.noCompatMode = o.noCompatMode || !1, this.condenseFlow = o.condenseFlow || !1, this.quotingType = o.quotingType === '"' ? ue : ft, this.forceQuotes = o.forceQuotes || !1, this.replacer = typeof o.replacer == "function" ? o.replacer : null, this.implicitTypes = this.schema.compiledImplicit, this.explicitTypes = this.schema.compiledExplicit, this.tag = null, this.result = "", this.duplicates = [], this.usedDuplicates = null;
  }
  function Ee(o, h) {
    const $ = t.repeat(" ", h);
    let v = 0, b = "";
    const _ = o.length;
    for (; v < _; ) {
      let w;
      const E = o.indexOf(`
`, v);
      E === -1 ? (w = o.slice(v), v = _) : (w = o.slice(v, E + 1), v = E + 1), w.length && w !== `
` && (b += $), b += w;
    }
    return b;
  }
  function ge(o, h) {
    return `
` + t.repeat(" ", o.indent * h);
  }
  function ze(o, h) {
    for (let $ = 0, v = o.implicitTypes.length; $ < v; $ += 1)
      if (o.implicitTypes[$].resolve(h))
        return !0;
    return !1;
  }
  function W(o) {
    return o === c || o === l;
  }
  function ae(o) {
    return o >= 32 && o <= 126 || o >= 161 && o <= 55295 && o !== 8232 && o !== 8233 || o >= 57344 && o <= 65533 && o !== a || o >= 65536 && o <= 1114111;
  }
  function ee(o) {
    return ae(o) && o !== a && // - b-char
    o !== m && o !== d;
  }
  function ye(o, h, $) {
    const v = ee(o), b = v && !W(o);
    return (
      // ns-plain-safe
      ($ ? v : v && // - c-flow-indicator
      o !== Z && o !== Ye && o !== ke && o !== Se && o !== Ce) && // ns-plain-char
      o !== S && // false on '#'
      !(h === J && !b) || // false on ': '
      ee(h) && !W(h) && o === S || // change to true on '[^ ]#'
      h === J && b
    );
  }
  function H(o) {
    return ae(o) && o !== a && !W(o) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    o !== B && o !== dt && o !== J && o !== Z && o !== Ye && o !== ke && o !== Se && o !== Ce && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    o !== S && o !== q && o !== Y && o !== p && o !== He && o !== K && o !== se && o !== N && o !== y && // | “%” | “@” | “`”)
    o !== I && o !== ht && o !== pt;
  }
  function ve(o) {
    return !W(o) && o !== J;
  }
  function te(o, h) {
    const $ = o.charCodeAt(h);
    let v;
    return $ >= 55296 && $ <= 56319 && h + 1 < o.length && (v = o.charCodeAt(h + 1), v >= 56320 && v <= 57343) ? ($ - 55296) * 1024 + v - 56320 + 65536 : $;
  }
  function Ke(o) {
    return /^\n* /.test(o);
  }
  const je = 1, Te = 2, Ge = 3, Je = 4, ie = 5;
  function We(o, h, $, v, b, _, w, E) {
    let C, O = 0, M = null, P = !1, U = !1;
    const ni = v !== -1;
    let Fe = -1, De = H(te(o, 0)) && ve(te(o, o.length - 1));
    if (h || w)
      for (C = 0; C < o.length; O >= 65536 ? C += 2 : C++) {
        if (O = te(o, C), !ae(O))
          return ie;
        De = De && ye(O, M, E), M = O;
      }
    else {
      for (C = 0; C < o.length; O >= 65536 ? C += 2 : C++) {
        if (O = te(o, C), O === d)
          P = !0, ni && (U = U || // Foldable line = too long, and not more-indented.
          C - Fe - 1 > v && o[Fe + 1] !== " ", Fe = C);
        else if (!ae(O))
          return ie;
        De = De && ye(O, M, E), M = O;
      }
      U = U || ni && C - Fe - 1 > v && o[Fe + 1] !== " ";
    }
    return !P && !U ? De && !w && !b(o) ? je : _ === ue ? ie : Te : $ > 9 && Ke(o) ? ie : w ? _ === ue ? ie : Te : U ? Je : Ge;
  }
  function gt(o, h, $, v, b) {
    o.dump = (function() {
      if (h.length === 0)
        return o.quotingType === ue ? '""' : "''";
      if (!o.noCompatMode && (Be.indexOf(h) !== -1 || F.test(h)))
        return o.quotingType === ue ? '"' + h + '"' : "'" + h + "'";
      const _ = o.indent * Math.max(1, $), w = o.lineWidth === -1 ? -1 : Math.max(Math.min(o.lineWidth, 40), o.lineWidth - _), E = v || // No block styles in flow mode.
      o.flowLevel > -1 && $ >= o.flowLevel;
      function C(O) {
        return ze(o, O);
      }
      switch (We(
        h,
        E,
        o.indent,
        w,
        C,
        o.quotingType,
        o.forceQuotes && !v,
        b
      )) {
        case je:
          return h;
        case Te:
          return "'" + h.replace(/'/g, "''") + "'";
        case Ge:
          return "|" + Ze(h, o.indent) + Qe(Ee(h, _));
        case Je:
          return ">" + Ze(h, o.indent) + Qe(Ee(yt(h, w), _));
        case ie:
          return '"' + vt(h) + '"';
        default:
          throw new i("impossible error: invalid scalar style");
      }
    })();
  }
  function Ze(o, h) {
    const $ = Ke(o) ? String(h) : "", v = o[o.length - 1] === `
`, _ = v && (o[o.length - 2] === `
` || o === `
`) ? "+" : v ? "" : "-";
    return $ + _ + `
`;
  }
  function Qe(o) {
    return o[o.length - 1] === `
` ? o.slice(0, -1) : o;
  }
  function yt(o, h) {
    const $ = /(\n+)([^\n]*)/g;
    let v = (function() {
      let E = o.indexOf(`
`);
      return E = E !== -1 ? E : o.length, $.lastIndex = E, ne(o.slice(0, E), h);
    })(), b = o[0] === `
` || o[0] === " ", _, w;
    for (; w = $.exec(o); ) {
      const E = w[1], C = w[2];
      _ = C[0] === " ", v += E + (!b && !_ && C !== "" ? `
` : "") + ne(C, h), b = _;
    }
    return v;
  }
  function ne(o, h) {
    if (o === "" || o[0] === " ") return o;
    const $ = / [^ ]/g;
    let v, b = 0, _, w = 0, E = 0, C = "";
    for (; v = $.exec(o); )
      E = v.index, E - b > h && (_ = w > b ? w : E, C += `
` + o.slice(b, _), b = _ + 1), w = E;
    return C += `
`, o.length - b > h && w > b ? C += o.slice(b, w) + `
` + o.slice(w + 1) : C += o.slice(b), C.slice(1);
  }
  function vt(o) {
    let h = "", $ = 0;
    for (let v = 0; v < o.length; $ >= 65536 ? v += 2 : v++) {
      $ = te(o, v);
      const b = z[$];
      !b && ae($) ? (h += o[v], $ >= 65536 && (h += o[v + 1])) : h += b || X($);
    }
    return h;
  }
  function Ve(o, h, $) {
    let v = "";
    const b = o.tag;
    for (let _ = 0, w = $.length; _ < w; _ += 1) {
      let E = $[_];
      o.replacer && (E = o.replacer.call($, String(_), E)), (g(o, h, E, !1, !1) || typeof E > "u" && g(o, h, null, !1, !1)) && (v !== "" && (v += "," + (o.condenseFlow ? "" : " ")), v += o.dump);
    }
    o.tag = b, o.dump = "[" + v + "]";
  }
  function Xe(o, h, $, v) {
    let b = "";
    const _ = o.tag;
    for (let w = 0, E = $.length; w < E; w += 1) {
      let C = $[w];
      o.replacer && (C = o.replacer.call($, String(w), C)), (g(o, h + 1, C, !0, !0, !1, !0) || typeof C > "u" && g(o, h + 1, null, !0, !0, !1, !0)) && ((!v || b !== "") && (b += ge(o, h)), o.dump && d === o.dump.charCodeAt(0) ? b += "-" : b += "- ", b += o.dump);
    }
    o.tag = _, o.dump = b || "[]";
  }
  function bt(o, h, $) {
    let v = "";
    const b = o.tag, _ = Object.keys($);
    for (let w = 0, E = _.length; w < E; w += 1) {
      let C = "";
      v !== "" && (C += ", "), o.condenseFlow && (C += '"');
      const O = _[w];
      let M = $[O];
      o.replacer && (M = o.replacer.call($, O, M)), g(o, h, O, !1, !1) && (o.dump.length > 1024 && (C += "? "), C += o.dump + (o.condenseFlow ? '"' : "") + ":" + (o.condenseFlow ? "" : " "), g(o, h, M, !1, !1) && (C += o.dump, v += C));
    }
    o.tag = b, o.dump = "{" + v + "}";
  }
  function e(o, h, $, v) {
    let b = "";
    const _ = o.tag, w = Object.keys($);
    if (o.sortKeys === !0)
      w.sort();
    else if (typeof o.sortKeys == "function")
      w.sort(o.sortKeys);
    else if (o.sortKeys)
      throw new i("sortKeys must be a boolean or a function");
    for (let E = 0, C = w.length; E < C; E += 1) {
      let O = "";
      (!v || b !== "") && (O += ge(o, h));
      const M = w[E];
      let P = $[M];
      if (o.replacer && (P = o.replacer.call($, M, P)), !g(o, h + 1, M, !0, !0, !0))
        continue;
      const U = o.tag !== null && o.tag !== "?" || o.dump && o.dump.length > 1024;
      U && (o.dump && d === o.dump.charCodeAt(0) ? O += "?" : O += "? "), O += o.dump, U && (O += ge(o, h)), g(o, h + 1, P, !0, U) && (o.dump && d === o.dump.charCodeAt(0) ? O += ":" : O += ": ", O += o.dump, b += O);
    }
    o.tag = _, o.dump = b || "{}";
  }
  function u(o, h, $) {
    const v = $ ? o.explicitTypes : o.implicitTypes;
    for (let b = 0, _ = v.length; b < _; b += 1) {
      const w = v[b];
      if ((w.instanceOf || w.predicate) && (!w.instanceOf || typeof h == "object" && h instanceof w.instanceOf) && (!w.predicate || w.predicate(h))) {
        if ($ ? w.multi && w.representName ? o.tag = w.representName(h) : o.tag = w.tag : o.tag = "?", w.represent) {
          const E = o.styleMap[w.tag] || w.defaultStyle;
          let C;
          if (r.call(w.represent) === "[object Function]")
            C = w.represent(h, E);
          else if (s.call(w.represent, E))
            C = w.represent[E](h, E);
          else
            throw new i("!<" + w.tag + '> tag resolver accepts not "' + E + '" style');
          o.dump = C;
        }
        return !0;
      }
    }
    return !1;
  }
  function g(o, h, $, v, b, _, w) {
    o.tag = null, o.dump = $, u(o, $, !1) || u(o, $, !0);
    const E = r.call(o.dump), C = v;
    v && (v = o.flowLevel < 0 || o.flowLevel > h);
    const O = E === "[object Object]" || E === "[object Array]";
    let M, P;
    if (O && (M = o.duplicates.indexOf($), P = M !== -1), (o.tag !== null && o.tag !== "?" || P || o.indent !== 2 && h > 0) && (b = !1), P && o.usedDuplicates[M])
      o.dump = "*ref_" + M;
    else {
      if (O && P && !o.usedDuplicates[M] && (o.usedDuplicates[M] = !0), E === "[object Object]")
        v && Object.keys(o.dump).length !== 0 ? (e(o, h, o.dump, b), P && (o.dump = "&ref_" + M + o.dump)) : (bt(o, h, o.dump), P && (o.dump = "&ref_" + M + " " + o.dump));
      else if (E === "[object Array]")
        v && o.dump.length !== 0 ? (o.noArrayIndent && !w && h > 0 ? Xe(o, h - 1, o.dump, b) : Xe(o, h, o.dump, b), P && (o.dump = "&ref_" + M + o.dump)) : (Ve(o, h, o.dump), P && (o.dump = "&ref_" + M + " " + o.dump));
      else if (E === "[object String]")
        o.tag !== "?" && gt(o, o.dump, h, _, C);
      else {
        if (E === "[object Undefined]")
          return !1;
        if (o.skipInvalid) return !1;
        throw new i("unacceptable kind of an object to dump " + E);
      }
      if (o.tag !== null && o.tag !== "?") {
        let U = encodeURI(
          o.tag[0] === "!" ? o.tag.slice(1) : o.tag
        ).replace(/!/g, "%21");
        o.tag[0] === "!" ? U = "!" + U : U.slice(0, 18) === "tag:yaml.org,2002:" ? U = "!!" + U.slice(18) : U = "!<" + U + ">", o.dump = U + " " + o.dump;
      }
    }
    return !0;
  }
  function x(o, h) {
    const $ = [], v = [];
    f(o, $, v);
    const b = v.length;
    for (let _ = 0; _ < b; _ += 1)
      h.duplicates.push($[v[_]]);
    h.usedDuplicates = new Array(b);
  }
  function f(o, h, $) {
    if (o !== null && typeof o == "object") {
      const v = h.indexOf(o);
      if (v !== -1)
        $.indexOf(v) === -1 && $.push(v);
      else if (h.push(o), Array.isArray(o))
        for (let b = 0, _ = o.length; b < _; b += 1)
          f(o[b], h, $);
      else {
        const b = Object.keys(o);
        for (let _ = 0, w = b.length; _ < w; _ += 1)
          f(o[b[_]], h, $);
      }
    }
  }
  function A(o, h) {
    h = h || {};
    const $ = new mt(h);
    $.noRefs || x(o, $);
    let v = o;
    return $.replacer && (v = $.replacer.call({ "": v }, "", v)), g($, 0, v, !0, !0) ? $.dump + `
` : "";
  }
  return Ht.dump = A, Ht;
}
var qi;
function Qn() {
  if (qi) return j;
  qi = 1;
  const t = Wn(), i = Zn();
  function n(r, s) {
    return function() {
      throw new Error("Function yaml." + r + " is removed in js-yaml 4. Use yaml." + s + " instead, which is now safe by default.");
    };
  }
  return j.Type = G(), j.Schema = Xi(), j.FAILSAFE_SCHEMA = rn(), j.JSON_SCHEMA = cn(), j.CORE_SCHEMA = un(), j.DEFAULT_SCHEMA = ii(), j.load = t.load, j.loadAll = t.loadAll, j.dump = i.dump, j.YAMLException = Ue(), j.types = {
    binary: pn(),
    float: ln(),
    map: nn(),
    null: on(),
    pairs: mn(),
    set: gn(),
    timestamp: dn(),
    bool: sn(),
    int: an(),
    merge: hn(),
    omap: fn(),
    seq: tn(),
    str: en()
  }, j.safeLoad = n("safeLoad", "load"), j.safeLoadAll = n("safeLoadAll", "loadAll"), j.safeDump = n("safeDump", "dump"), j;
}
var Vn = Qn();
const Xn = /* @__PURE__ */ Gn(Vn), {
  Type: Fr,
  Schema: Dr,
  FAILSAFE_SCHEMA: Or,
  JSON_SCHEMA: yn,
  CORE_SCHEMA: Mr,
  DEFAULT_SCHEMA: Rr,
  load: er,
  loadAll: Lr,
  dump: tr,
  YAMLException: Ir,
  types: Pr,
  safeLoad: Nr,
  safeLoadAll: qr,
  safeDump: Ur
} = Xn;
function tt(t) {
  return Object.entries(t).some(([i, n]) => i !== "exclude" && (typeof n == "string" || Array.isArray(n)) && n.length > 0);
}
const re = (t) => tr(t, { schema: yn, noRefs: !0, lineWidth: -1 });
function ir(t, i = !1) {
  const n = t.trim() ? er(t, { schema: yn }) : [], s = (Array.isArray(n) ? n : [n]).map((a) => {
    if (i && typeof a == "string" && /{{|{%/.test(a))
      return { condition: "template", value_template: a };
    if (!a || typeof a != "object" || Array.isArray(a))
      throw new Q(
        i ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions."
      );
    return a;
  });
  return ut(s), s;
}
function ut(t) {
  try {
    JSON.stringify(t, (i, n) => {
      if (typeof n == "number") {
        if (!Number.isFinite(n)) throw new TypeError();
        if (Number.isInteger(n) && !Number.isSafeInteger(n))
          throw new Q(
            "This integer exceeds browser precision. Quote long identifiers as text or use an HA action for an exact number."
          );
      }
      return n;
    });
  } catch (i) {
    throw i instanceof Q ? i : new Q("Remove circular references and non-finite numbers from the action or condition.");
  }
}
class Q extends Error {
}
function vn(t, i = 0) {
  if (t instanceof Error) return t.message;
  if (typeof t == "string") return t;
  if (t && typeof t == "object" && i < 3) {
    const n = t, r = vn(n.message ?? n.error ?? n.reason, i + 1), s = typeof n.code == "string" ? n.code : "";
    if (s && r) return `${r} (${s})`;
    if (r || s) return r || s;
    try {
      return JSON.stringify(t);
    } catch {
      return "";
    }
  }
  return "";
}
const nr = (t) => {
  const i = vn(t) || "No details were returned.", n = i.toLowerCase();
  let r = "Home Assistant couldn’t save this deferred action.";
  return /revision/.test(n) ? r = "This action changed elsewhere. Close the editor, reopen it, and try again." : /permission|unauthorized|admin/.test(n) ? r = "You need administrator access to manage deferred actions." : /choose a target|target required|must specify.*(?:entity_id|device_id)/.test(n) ? r = "Select a target in the action before saving." : /job[_ ]key|same key/.test(n) ? r = "Check that the job key is available." : /valid_until/.test(n) ? r = "‘Don’t run after’ must be later than the scheduled time." : /invalid_time|execution time|execute_at/.test(n) ? r = "Check the scheduled time and time zone." : /storage|disk/.test(n) ? r = "Home Assistant couldn’t confirm the save. Check storage before trying again." : /condition/.test(n) ? r = "One or more conditions are incomplete or invalid." : /sequence|action/.test(n) && (r = "The action sequence is incomplete or invalid."), { message: r, details: i };
}, be = (t, i = "save") => {
  if (t instanceof Q) return { message: t.message };
  const n = nr(t);
  return i === "load" && !/permission|unauthorized|admin/i.test(n.details) ? { message: "Couldn’t load the deferred actions queue. Check Home Assistant and reconnect.", details: n.details } : {
    message: n.message,
    ...n.details === n.message ? {} : { details: n.details }
  };
}, Ae = (t, i, n = {}) => ((i === "create" || i === "update") && ut(n), t.callWS({ type: `deferred_actions/${i}`, data: n }));
async function rr(t) {
  const i = (s) => Ae(t, "list", { limit: 200, offset: s }), n = await i(0);
  if (!n.more) return n;
  const r = [...n.jobs];
  for (; r.length < n.count; ) {
    const s = await i(r.length);
    if (!n.snapshot_id || s.snapshot_id !== n.snapshot_id || !s.jobs.length)
      return Ae(t, "list", { limit: null });
    r.push(...s.jobs);
  }
  return { ...n, jobs: r, more: !1 };
}
const or = (t, i) => Ae(t, "create", i), sr = (t, i) => Ae(t, "run_for_options", { target: i }), ar = (t, i) => (ut(i), t.callService("deferred_actions", "run_for", i, void 0, !1, !0)), lr = (t, i) => Ae(t, "update", i), cr = (t, i, n, r = {}) => Ae(t, i, { job_id: n, ...r }), ur = (t, i) => (
  // The HA socket becomes available before custom integrations. Register
  // explicitly once the new instance exposes our panel and WS commands.
  t.connection.subscribeMessage(i, { type: "deferred_actions/subscribe" }, { resubscribe: !1 })
), dr = {
  action: { action: {} },
  condition: { condition: {} },
  target: { target: {} },
  entity: { entity: { multiple: !0 } }
};
async function hr(t, i) {
  if (!t.loadFragmentTranslation) return !1;
  try {
    if (await Promise.all([
      t.loadFragmentTranslation("config"),
      t.loadBackendTranslation?.("services"),
      t.loadBackendTranslation?.("selector")
    ]), i.aborted) return !1;
    if (customElements.get("ha-selector")) return !0;
    const n = customElements.whenDefined("ha-selector");
    return Promise.resolve().then(async () => {
      const r = await window.loadCardHelpers?.();
      r && !i.aborted && !customElements.get("ha-selector") && await r.createCardElement({ type: "entities", entities: [] }).constructor.getConfigElement?.();
    }).catch(() => {
    }), await n, !i.aborted;
  } catch {
    return !1;
  }
}
async function pr(t, i = new AbortController().signal) {
  if (i.aborted) return !1;
  const n = new AbortController(), r = () => n.abort();
  i.addEventListener("abort", r);
  const s = setTimeout(r, 1e4);
  try {
    return await Promise.race([
      hr(t, n.signal),
      new Promise((a) => n.signal.addEventListener("abort", () => a(!1)))
    ]);
  } finally {
    clearTimeout(s), i.removeEventListener("abort", r), r();
  }
}
const ot = /* @__PURE__ */ new WeakMap();
function fr(t) {
  return ot.has(t) || ot.set(t, structuredClone(t)), ot.get(t);
}
function mr(t) {
  const i = structuredClone(t);
  return t && ot.set(i, t), i;
}
function it(t, i, n, r, s) {
  return k`<ha-selector
    .hass=${t}
    .narrow=${s}
    .selector=${dr[i]}
    .name=${i}
    .value=${fr(n)}
    @value-changed=${(a) => {
    a.stopPropagation(), r(mr(a.detail.value));
  }}
  ></ha-selector>`;
}
const gr = (t) => t ? Array.isArray(t) ? t : [t] : [];
function Ui(t, i, n) {
  const r = [
    [
      "entity_id",
      "Entities",
      Object.entries(t.states ?? {}).map(([s, a]) => [s, a.attributes.friendly_name ?? s])
    ],
    [
      "device_id",
      "Devices",
      Object.entries(t.devices ?? {}).map(([s, a]) => [
        s,
        a.name_by_user ?? a.name ?? s
      ])
    ],
    ["area_id", "Areas", Object.entries(t.areas ?? {}).map(([s, a]) => [s, a.name])]
  ];
  return k`<div class="fallback-target">
    ${r.map(([s, a, l]) => {
    const d = gr(i[s]), m = new Map(d.map((c) => [c, c]));
    for (const [c, p] of l) c && p && m.set(c, p);
    return m.size ? k`<label
        >${a}<select
          multiple
          @change=${(c) => {
      const p = Array.from(
        c.currentTarget.selectedOptions,
        (S) => S.value
      ), y = { ...i };
      p.length ? y[s] = p : delete y[s], n(y);
    }}
        >
          ${Array.from(
      m,
      ([c, p]) => k`<option value=${c} .selected=${d.includes(c)}>${p} (${c})</option>`
    )}
        </select></label
      >` : T;
  })}
  </div>`;
}
function Bt(t, i = Date.now()) {
  const n = Math.round((new Date(t).getTime() - i) / 1e3), r = Math.abs(n), [s, a] = r >= 86400 ? [Math.round(r / 86400), "day"] : r >= 3600 ? [Math.round(r / 3600), "hour"] : r >= 60 ? [Math.round(r / 60), "minute"] : [r, "second"];
  return `${n < 0 ? "overdue by" : "in"} ${s} ${a}${s === 1 ? "" : "s"}`;
}
const oe = (t, i) => new Intl.DateTimeFormat(void 0, {
  dateStyle: "medium",
  timeStyle: "short",
  ...i ? { timeZone: i } : {}
}).format(new Date(t)), Yi = (t, i) => {
  const n = i.formatToParts(t), r = (s) => n.find((a) => a.type === s)?.value ?? "";
  return `${r("year")}-${r("month")}-${r("day")}`;
}, yr = (t, i = /* @__PURE__ */ new Date(), n = "UTC") => {
  if (!t.length) return [];
  const r = [...t].sort(Gt), s = new Intl.DateTimeFormat("en-CA", {
    timeZone: n,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }), a = Yi(i, s), [l, d, m] = a.split("-").map(Number), c = new Date(Date.UTC(l, d - 1, m + 1)).toISOString().slice(0, 10);
  let p = !1;
  const y = /* @__PURE__ */ new Map();
  for (const S of r) {
    const I = new Date(S.execute_at);
    let q;
    if (S.status === "executing") q = "Running";
    else if (S.status === "paused") q = "Paused";
    else if (I.getTime() < i.getTime()) q = "Overdue";
    else if (!p)
      q = "Next", p = !0;
    else {
      const Y = Yi(I, s);
      q = Y === a ? "Later today" : Y === c ? "Tomorrow" : "Later";
    }
    const N = y.get(q);
    N ? N.push(S) : y.set(q, [S]);
  }
  return ["Running", "Paused", "Overdue", "Next", "Later today", "Tomorrow", "Later"].flatMap(
    (S) => y.has(S) ? [{ label: S, jobs: y.get(S) }] : []
  );
}, vr = (t, i) => {
  const n = i.trim().toLocaleLowerCase();
  return n ? [
    t.name,
    t.description,
    t.job_key,
    ...t.tags,
    ...t.target_entities,
    ...t.explicit_target_entities
  ].filter(Boolean).some((r) => String(r).toLocaleLowerCase().includes(n)) : !0;
}, Hi = (t) => t.status === "completed" ? t.terminal_reason || "Script finished" : t.status === "cancelled" ? /replac/i.test(t.terminal_reason ?? "") ? "Replaced by another scheduled action" : t.terminal_reason || "Cancelled before it ran" : t.status === "missed" ? t.terminal_reason || "Missed its run window" : t.status === "skipped" ? /condition/i.test(t.terminal_reason ?? "") ? "Skipped because conditions were not met" : t.terminal_reason || "Skipped" : t.status === "expired" ? "Expired after its ‘don’t run after’ time" : t.status === "failed" ? /interrupt|restart|shutdown/i.test(`${t.terminal_reason ?? ""} ${t.last_error ?? ""}`) ? "Interrupted while running" : "Failed while running" : t.status, Bi = (t) => typeof t.action == "string" || typeof t.service == "string" ? "service call" : t.if ? "If / Then" : t.choose ? "Choose" : t.repeat ? "Repeat" : t.parallel ? "Parallel" : t.delay !== void 0 ? "Delay" : t.wait_template ? "Wait for template" : "advanced action", br = (t) => {
  if (!t.length) return "No actions configured";
  if (t.length === 1) {
    const n = t[0], r = n.action ?? n.service;
    return typeof r == "string" ? `Run ${r}` : `Run ${Bi(n)} block`;
  }
  const i = t.map(Bi);
  return `Run ${t.length} steps (${i.slice(0, 3).join(", ")}${i.length > 3 ? ", …" : ""}) in order`;
}, he = (t, i) => `${t} ${Number(t) === 1 ? i.replace(/s$/, "") : i}`, zt = (t) => {
  const i = t.runFor ? `${t.runFor.startLabel}, then ${t.runFor.endLabel.replace(/^./, (s) => s.toLowerCase())} after ${t.runFor.duration}` : br(t.sequence), n = t.hasConditions ? ` Conditions are checked at run time; if unmet, ${t.conditionFailure === "fail" ? "the job fails" : t.conditionFailure === "cancel" ? "the job is cancelled" : "this run is skipped"}.` : "", r = `${t.overdue ? ` ${t.overdue}.` : ""}${t.validUntil ? ` It will not run after ${t.validUntil}.` : ""}`;
  return `${t.when}: ${i}.${n}${r}`;
}, xr = [5, 15, 30, 60], Kt = (t) => t?.explicit_target_entities ?? [], V = (t) => ["completed", "cancelled", "failed", "missed", "skipped", "expired"].includes(t), zi = (t) => {
  const i = t.overdue_policy ? "job override" : "inherited";
  return t.effective_overdue_policy === "execute_within_grace" ? `Run only if at most ${he(t.effective_overdue_grace_minutes, "minutes")} late (${i})` : `${t.effective_overdue_policy === "execute" ? "Run when Home Assistant comes back" : "Don’t run"} (${i})`;
};
function Ki(t, i) {
  const n = Date.parse(t) - Date.parse(i);
  if (n || t === i) return n;
  const r = (s) => Number((s.match(/\.\d{3}(\d{1,3})/)?.[1] ?? "").padEnd(3, "0"));
  return r(t) - r(i);
}
function Gt(t, i) {
  const n = V(t.status), r = V(i.status);
  if (n !== r) return n ? 1 : -1;
  const s = (l) => l.completed_at || l.modified_at || l.execute_at;
  return (n ? Ki(s(i), s(t)) : Ki(t.execute_at, i.execute_at)) || t.id.localeCompare(i.id);
}
const wr = (t) => new Intl.DateTimeFormat("en-GB", {
  timeZone: t,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
}), Jt = (t, i) => {
  const n = wr(i).formatToParts(t), r = (s) => Number(n.find((a) => a.type === s)?.value);
  return { year: r("year"), month: r("month"), day: r("day"), hour: r("hour"), minute: r("minute"), second: r("second") };
}, $r = (t) => {
  const i = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (!i) throw new RangeError("Invalid local date/time");
  const n = { year: Number(i[1]), month: Number(i[2]), day: Number(i[3]), hour: Number(i[4]), minute: Number(i[5]), second: Number(i[6] ?? 0) }, r = new Date(Date.UTC(n.year, n.month - 1, n.day, n.hour, n.minute, n.second));
  if (r.getUTCFullYear() !== n.year || r.getUTCMonth() + 1 !== n.month || r.getUTCDate() !== n.day || r.getUTCHours() !== n.hour || r.getUTCMinutes() !== n.minute || r.getUTCSeconds() !== n.second) throw new RangeError("Invalid local date/time");
  return n;
}, _r = (t, i) => t.year === i.year && t.month === i.month && t.day === i.day && t.hour === i.hour && t.minute === i.minute && t.second === i.second, ji = (t) => Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second), nt = (t) => String(t).padStart(2, "0"), Ar = 3600 * 1e3, kr = (t, i) => {
  const n = ji(t), r = /* @__PURE__ */ new Set();
  for (let s = -48; s <= 48; s += 6) {
    const a = n + s * Ar;
    r.add(ji(Jt(new Date(a), i)) - a);
  }
  return [...new Set([...r].map((s) => n - s).filter((s) => _r(Jt(new Date(s), i), t)))].sort((s, a) => s - a);
}, xe = (t, i) => {
  const n = new Date(t);
  if (Number.isNaN(n.getTime())) throw new RangeError("Invalid timestamp");
  const r = Jt(n, i);
  return `${r.year}-${nt(r.month)}-${nt(r.day)}T${nt(r.hour)}:${nt(r.minute)}`;
}, Gi = (t, i) => {
  const n = kr($r(t), i);
  if (!n.length) throw new RangeError("This wall-clock time does not exist in the selected timezone");
  if (n.length > 1) throw new RangeError("This wall-clock time occurs twice because the clocks change; use an explicit-offset API timestamp to choose the intended occurrence");
  return new Date(n[0]).toISOString();
};
var Sr = Object.defineProperty, Cr = Object.getOwnPropertyDescriptor, R = (t, i, n, r) => {
  for (var s = r > 1 ? void 0 : r ? Cr(i, n) : i, a = t.length - 1, l; a >= 0; a--)
    (l = t[a]) && (s = (r ? l(i, n, s) : l(s)) || s);
  return r && s && Sr(i, n, s), s;
};
const jt = {
  keep_all: "Keep both actions",
  replace_same_key: "Replace the existing action",
  cancel_same_key: "Cancel the existing action",
  reject_same_key: "Do not create this action"
};
let D = class extends Re {
  constructor() {
    super(...arguments), this.jobs = [], this.summary = { pending: 0, paused: 0, failed: 0 }, this.tab = "Active", this.creationKind = "later", this.scheduleMode = "delay", this.narrow = !1, this.visualActions = [], this.resolutionEntities = [], this.actionYaml = "", this.conditionMode = "visual", this.visualConditions = [], this.conditionsYaml = "", this.conditionFailure = "skip", this.overduePolicy = "", this.overdueGraceMinutes = "", this.validUntil = "", this.editTime = "", this.runForTarget = {}, this.runForStart = "", this.runForEnd = "", this.runForPairs = [], this.checkingTarget = !1, this.targetRequest = 0, this.jobKey = "", this.previewDelay = 20, this.previewUnit = "minutes", this.saving = !1, this.draftId = 0, this.draftFields = {}, this.recoverable = !1, this.operations = /* @__PURE__ */ new Set(), this.quarantined = 0, this.storageHealthy = !0, this.refreshAgain = !1, this.waitingForSocket = !1, this.onDisconnected = () => {
      this.socketGeneration++, this.resetSession(), this.waitingForSocket = !0;
    }, this.onReady = () => {
      this.waitingForSocket && (this.waitingForSocket = !1, this.prepareEditors(), this.initialize(this.connectionGeneration));
    }, this.search = "", this.tagFilter = "", this.dialogs = new xn(), this.connectionGeneration = 0, this.socketGeneration = 0, this.refreshing = !1, this.bufferedPush = [], this.dismissOutsideMenu = (t) => {
      if (!this.menuJobId) return;
      const i = this.shadowRoot?.querySelector(".menu")?.parentElement;
      (!i || !t.composedPath().includes(i)) && (this.menuJobId = void 0);
    };
  }
  connectedCallback() {
    super.connectedCallback(), this.panelSize = new ResizeObserver(() => {
      const { left: t, right: i } = this.getBoundingClientRect();
      this.style.setProperty("--panel-left", Math.max(0, t) + "px"), this.style.setProperty(
        "--panel-right",
        Math.max(0, document.documentElement.clientWidth - i) + "px"
      );
    }), this.panelSize.observe(this), document.addEventListener("click", this.dismissOutsideMenu, !0), document.addEventListener("focusin", this.dismissOutsideMenu, !0), this.clock = window.setInterval(() => this.requestUpdate(), 1e3), this.hasUpdated && this.bindConnection();
  }
  disconnectedCallback() {
    this.rememberDraft(), document.removeEventListener("click", this.dismissOutsideMenu, !0), document.removeEventListener("focusin", this.dismissOutsideMenu, !0), this.menuJobId = void 0, this.detachConnection(), this.panelSize?.disconnect(), this.clock && window.clearInterval(this.clock), this.clock = void 0, window.clearTimeout(this.editorTimer), super.disconnectedCallback();
  }
  firstUpdated() {
    this.bindConnection();
  }
  async prepareEditors() {
    if (this.nativeReady || this.editorLoad || !this.isConnected || this.waitingForSocket) return;
    const t = new AbortController();
    this.editorLoad = t;
    const i = await pr(this.hass, t.signal);
    t.signal.aborted || this.editorLoad !== t || (this.editorLoad = void 0, this.nativeReady = i, !this.nativeReady && this.editor && (this.editor = { ...this.editor, mode: "yaml" }, this.conditionMode = "yaml"));
  }
  willUpdate() {
    this.shadowRoot && this.dialogs.capture(this.shadowRoot);
  }
  keyDown(t) {
    if (t.key === "Escape" && this.menuJobId && !this.hasDialog) {
      this.shadowRoot?.querySelector('.menu-wrap button[aria-expanded="true"]')?.focus(), this.menuJobId = void 0, t.stopPropagation();
      return;
    }
    this.dialogs.handleKey(t, () => {
      this.confirmAction ? this.confirmAction = void 0 : this.quickDialog ? this.quickDialog = void 0 : this.editor ? this.editor = void 0 : this.selected = void 0, this.error = void 0, this.errorDetails = void 0;
    });
  }
  get hasDialog() {
    return !!(this.editor || this.selected || this.quickDialog || this.confirmAction);
  }
  updated(t) {
    this.shadowRoot && this.dialogs.update(this.shadowRoot), t.has("hass") && (this.draftOwner && this.hass?.user && this.owner !== this.draftOwner && (this.editor = void 0, this.draftOwner = void 0, this.draftId++), this.trackedConnection !== this.hass?.connection && this.bindConnection()), ["editor", "creationKind", "conditionMode", "nativeReady"].some((i) => t.has(i)) && (window.clearTimeout(this.editorTimer), !(!this.editor || !this.nativeReady) && (this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const i = this.renderRoot.querySelectorAll("ha-selector");
      Array.from(i).some((n) => !customElements.get("ha-selector-" + n.name)) && (this.editor.mode === "visual" && this.switchActionMode(), this.conditionMode === "visual" && this.switchConditionMode(), this.nativeReady = !1);
    }, 1e4)));
  }
  resetSession() {
    this.editorLoad?.abort(), this.editorLoad = void 0, this.connectionGeneration += 1, clearTimeout(this.retryPanel), this.retryPanel = void 0, this.waitingForSocket = !1, this.unsubscribe = void 0, this.refreshing = !1, this.refreshAgain = !1, this.bufferedPush = [];
  }
  detachConnection() {
    this.trackedConnection?.removeEventListener?.("ready", this.onReady), this.trackedConnection?.removeEventListener?.("disconnected", this.onDisconnected), this.trackedConnection = void 0, this.unsubscribe && Promise.resolve(this.unsubscribe()).catch(() => {
    }), this.resetSession();
  }
  bindConnection() {
    this.detachConnection(), !(!this.isConnected || !this.hass?.connection) && (this.trackedConnection = this.hass.connection, this.trackedConnection.addEventListener?.("ready", this.onReady), this.trackedConnection.addEventListener?.("disconnected", this.onDisconnected), this.waitingForSocket = this.trackedConnection.connected === !1, this.waitingForSocket || (this.prepareEditors(), this.initialize(this.connectionGeneration)));
  }
  retrySetup(t, i, n) {
    return i >= 28 ? !1 : (this.retryPanel = setTimeout(() => {
      t === this.connectionGeneration && n();
    }, Math.min(250 * 2 ** i, 5e3)), !0);
  }
  isStarting(t) {
    const i = t?.code;
    return i === "not_loaded" || i === "unknown_command";
  }
  async initialize(t, i = 0) {
    this.refreshing = !0;
    const n = this.hass.connection, r = this.socketGeneration, s = () => this.retrySetup(t, i, () => {
      this.initialize(t, i + 1);
    });
    try {
      const a = await this.hass.callWS({ type: "get_panels" });
      if (t !== this.connectionGeneration) return;
      if (!a["deferred-actions"]) {
        if (s()) return;
        throw new Q("Deferred Actions is unavailable. Check integration setup.");
      }
      const l = await ur(this.hass, (d) => {
        t === this.connectionGeneration && this.handlePush(d);
      });
      if (t !== this.connectionGeneration) {
        r === this.socketGeneration && n.connected !== !1 && await l();
        return;
      }
      this.unsubscribe = l;
    } catch (a) {
      if (t === this.connectionGeneration) {
        if (this.isStarting(a) && s()) return;
        this.refreshing = !1, this.queueError = be(a, "load");
      }
      return;
    }
    this.refreshing = !1, await this.refresh();
  }
  async refresh(t = 0) {
    if (this.waitingForSocket) return;
    if (this.refreshing) {
      this.refreshAgain = !0;
      return;
    }
    clearTimeout(this.retryPanel), this.refreshing = !0;
    const i = this.connectionGeneration;
    try {
      const n = await rr(this.hass);
      if (i !== this.connectionGeneration) return;
      this.queueError = void 0, this.jobs = n.jobs, this.quarantined = n.quarantined ?? 0, this.storageHealthy = n.storage_healthy ?? !0, this.defaultConflict = n.default_conflict_mode, this.checkForDraft(), this.selected && (this.selected = n.jobs.find((r) => r.id === this.selected?.id)), this.recalculate();
    } catch (n) {
      if (i !== this.connectionGeneration || this.isStarting(n) && this.retrySetup(i, t, () => {
        this.refresh(t + 1);
      })) return;
      this.queueError = be(n, "load");
    } finally {
      if (i === this.connectionGeneration) {
        this.refreshing = !1;
        const n = this.bufferedPush.splice(0), r = this.refreshAgain || n.some((s) => s.event === "history_cleaned");
        this.refreshAgain = !1;
        for (const s of n) s.event !== "history_cleaned" && this.applyPush(s);
        r && this.refresh();
      }
    }
  }
  handlePush(t) {
    if (t.event === "queue_reloaded") {
      this.bufferedPush = [], this.refresh();
      return;
    }
    if (this.refreshing) {
      this.bufferedPush.push(t);
      return;
    }
    this.applyPush(t);
  }
  applyPush(t) {
    if (t.event === "history_cleaned") {
      this.refresh();
      return;
    }
    if (t.event === "storage_health" && t.storage_healthy !== void 0) {
      this.storageHealthy = t.storage_healthy;
      return;
    }
    if (t.event === "queue_summary" && t.summary) {
      this.summary = t.summary;
      return;
    }
    if (t.event === "job_deleted" && t.job_id)
      this.jobs = this.jobs.filter((i) => i.id !== t.job_id), this.selected?.id === t.job_id && (this.selected = void 0);
    else if (t.job) {
      const i = this.jobs.findIndex((n) => n.id === t.job?.id);
      if (i >= 0 && this.jobs[i].revision > t.job.revision) return;
      this.jobs = i < 0 ? [...this.jobs, t.job] : this.jobs.map((n) => n.id === t.job?.id ? t.job : n), this.selected?.id === t.job.id && (this.selected = t.job);
    }
    this.recalculate();
  }
  recalculate() {
    this.tagFilter && !this.jobs.some((i) => i.tags.includes(this.tagFilter)) && (this.tagFilter = "");
    const t = this.jobs.filter((i) => i.status === "pending").sort(Gt);
    this.summary = {
      pending: t.length,
      paused: this.jobs.filter((i) => i.status === "paused").length,
      failed: this.jobs.filter((i) => i.status === "failed").length,
      next_job_name: t[0]?.name,
      next_execution_local: t[0]?.execute_at_local
    };
  }
  visibleJobs() {
    return this.jobs.filter(
      (t) => this.tab === "All" || this.tab === "Active" && ["pending", "executing"].includes(t.status) || this.tab === "Paused" && t.status === "paused" || this.tab === "Failed" && t.status === "failed" || this.tab === "History" && V(t.status)
    ).filter((t) => vr(t, this.search)).filter((t) => !this.tagFilter || t.tags.includes(this.tagFilter)).sort(Gt);
  }
  get timeZone() {
    return this.hass?.config?.time_zone ?? "UTC";
  }
  async operate(t, i, n = {}) {
    if (this.menuJobId = void 0, ["cancel", "delete", "execute_now", "stop"].includes(t)) {
      this.error = void 0, this.errorDetails = void 0, this.confirmAction = { operation: t, job: i };
      return;
    }
    await this.performOperation(t, i, n);
  }
  async performOperation(t, i, n = {}) {
    const r = this.quickDialog, s = t + "/" + i.id;
    if (!this.operations.has(s)) {
      this.operations = new Set(this.operations).add(s), this.error = void 0, this.errorDetails = void 0;
      try {
        await cr(this.hass, t, i.id, { ...n, expected_revision: i.revision }), t === "delete" && this.selected?.id === i.id && (this.selected = void 0);
      } catch (a) {
        this.editor || this.confirmAction || r !== this.quickDialog || this.selected && this.selected.id !== i.id ? this.backgroundError = be(a) : this.setError(a);
      } finally {
        const a = new Set(this.operations);
        a.delete(s), this.operations = a;
      }
    }
  }
  setError(t) {
    const i = be(t);
    this.error = i.message, this.errorDetails = i.details;
  }
  get owner() {
    return this.hass?.user?.is_admin ? this.hass.user.id : void 0;
  }
  captureDraft(t) {
    const i = new FormData(t), n = {};
    for (const r of ["name", "description", "tags", "date", "time", "conflict_mode"])
      i.has(r) && (n[r] = String(i.get(r)));
    return structuredClone({
      editor: this.editor,
      draftFields: n,
      creationKind: this.creationKind,
      scheduleMode: this.scheduleMode,
      visualActions: this.visualActions,
      actionYaml: this.editor?.mode === "visual" ? re(this.visualActions) : this.actionYaml,
      conditionMode: this.conditionMode,
      visualConditions: this.visualConditions,
      conditionsYaml: this.conditionMode === "visual" ? re(this.visualConditions) : this.conditionsYaml,
      resolutionEntities: this.resolutionEntities,
      conditionFailure: this.conditionFailure,
      overduePolicy: this.overduePolicy,
      overdueGraceMinutes: this.overdueGraceMinutes,
      validUntil: this.validUntil,
      editTime: this.editTime,
      jobKey: this.jobKey,
      previewDelay: this.previewDelay,
      previewUnit: this.previewUnit,
      runForTarget: this.runForTarget,
      chosenPair: this.chosenPair
    });
  }
  rememberDraft() {
    const t = this.shadowRoot?.querySelector("form.editor-dialog");
    !this.draftOwner || !this.editor || !t || this.saving || (D.pendingDraft = {
      owner: this.draftOwner,
      state: this.captureDraft(t),
      expires: Date.now() + 30 * 6e4
    }, window.clearTimeout(D.expiryTimer), D.expiryTimer = window.setTimeout(() => {
      D.pendingDraft = void 0;
    }, 30 * 6e4));
  }
  checkForDraft() {
    const t = D.pendingDraft;
    if (t) {
      if (t.expires <= Date.now() || t.owner !== this.owner || this.editor) {
        this.discardDraft();
        return;
      }
      this.recoverable = !0;
    }
  }
  discardDraft() {
    window.clearTimeout(D.expiryTimer), D.pendingDraft = void 0, this.recoverable = !1;
  }
  restoreDraft() {
    const t = D.pendingDraft;
    this.discardDraft(), !(!t || t.owner !== this.owner || t.expires <= Date.now()) && (this.openEditor(t.state.editor.job), Object.assign(this, t.state), this.nativeReady === !1 && (this.editor = { ...t.state.editor, mode: "yaml" }, this.conditionMode = "yaml"), tt(this.runForTarget) && this.selectRunForTarget(this.runForTarget));
  }
  openEditor(t) {
    this.prepareEditors(), this.draftOwner = this.owner, this.draftFields = {}, this.draftId++, this.saving = !1;
    const i = t?.sequence ?? [];
    if (this.visualActions = structuredClone(i), this.actionYaml = re(i), this.visualConditions = structuredClone(t?.conditions ?? []), this.conditionMode = this.nativeReady === !1 ? "yaml" : "visual", this.conditionsYaml = t?.conditions.length ? re(t.conditions) : "", this.originalYaml = void 0, t) {
      this.originalYaml = { action: this.actionYaml, condition: this.conditionsYaml, imprecise: !1 };
      try {
        ut([t.sequence, t.conditions]);
      } catch {
        this.originalYaml.imprecise = !0;
      }
    }
    this.runForTarget = {}, this.targetRequest++, this.checkingTarget = !1, this.targetError = void 0, this.chosenPair = void 0, this.runForPairs = [], this.runForStart = this.runForEnd = "", this.resolutionEntities = [...Kt(t)], this.conditionFailure = t?.condition_failure ?? "skip", this.overduePolicy = t?.overdue_policy ?? "", this.overdueGraceMinutes = t?.overdue_grace ? String(t.effective_overdue_grace_minutes) : "", this.validUntil = t?.valid_until ? xe(t.valid_until, this.timeZone) : "", this.editTime = t ? xe(t.execute_at, this.timeZone) : "", this.scheduleMode = t ? "absolute" : "delay", this.creationKind = "later", this.jobKey = t?.job_key ?? "", this.previewDelay = 20, this.previewUnit = "minutes", this.editor = { job: t, mode: this.nativeReady === !1 ? "yaml" : "visual" }, this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0;
  }
  openRunFor() {
    this.openEditor(), this.creationKind = "run_for";
  }
  primaryOperation(t) {
    if (t.status === "executing") return { label: "Stop", icon: "mdi:stop", operation: "stop" };
    if (t.status === "pending") return { label: "Pause", icon: "mdi:pause", operation: "pause" };
    if (t.status === "paused") return { label: "Resume", icon: "mdi:play", operation: "resume" };
    if (["failed", "missed"].includes(t.status))
      return { label: "Run now", icon: "mdi:play", operation: "execute_now" };
    if (["completed", "cancelled", "skipped", "expired"].includes(t.status))
      return { label: "Schedule again", icon: "mdi:calendar-plus", operation: "duplicate" };
  }
  renderMenu(t) {
    return this.menuJobId !== t.id ? T : k`<div class="menu" @click=${(i) => i.stopPropagation()}>
      <button
        @click=${() => {
      this.selected = t, this.menuJobId = void 0;
    }}
      >
        <ha-icon icon="mdi:information-outline"></ha-icon>View details
      </button>
      ${["pending", "paused"].includes(t.status) ? k` <button @click=${() => this.openEditor(t)}>
              <ha-icon icon="mdi:pencil-outline"></ha-icon>Edit
            </button>
            <button
              @click=${() => {
      this.showQuickDialog(t, "reschedule");
    }}
            >
              <ha-icon icon="mdi:calendar-clock"></ha-icon>Reschedule
            </button>
            ${t.status === "pending" ? k`<button
                  @click=${() => {
      this.showQuickDialog(t, "snooze");
    }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Snooze
                </button>` : k`<button
                  @click=${() => {
      this.showQuickDialog(t, "extend");
    }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend
                </button>`}` : T}
      ${["pending", "paused", "failed", "missed"].includes(t.status) ? k`<button @click=${() => this.operate("execute_now", t)}>
            <ha-icon icon="mdi:play"></ha-icon>Run now
          </button>` : T}
      <button
        @click=${() => {
      this.showQuickDialog(t, "duplicate");
    }}
      >
        <ha-icon icon=${V(t.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon
        >${V(t.status) ? "Schedule again" : "Duplicate"}
      </button>
      ${["pending", "paused"].includes(t.status) ? k`<button class="warning" @click=${() => this.operate("cancel", t)}>
            <ha-icon icon="mdi:cancel"></ha-icon>Cancel
          </button>` : T}
      ${t.status !== "executing" ? k`<button class="danger" @click=${() => this.operate("delete", t)}>
            <ha-icon icon="mdi:delete-outline"></ha-icon>Delete
          </button>` : T}
    </div>`;
  }
  renderTime(t) {
    if (t.status === "pending")
      return k`${oe(t.execute_at, this.timeZone)} · ${Bt(t.execute_at)}`;
    if (V(t.status)) {
      const i = t.completed_at || t.modified_at;
      return k`${t.completed_at ? "Finished" : "Last updated"} ${oe(i, this.timeZone)}`;
    }
    return k`Scheduled for ${oe(t.execute_at, this.timeZone)}`;
  }
  renderJob(t) {
    const i = this.primaryOperation(t);
    return k`<article
      class="job"
      @click=${() => {
      this.selected = t;
    }}
    >
      <div class="job-icon">
        <ha-icon icon=${t.status === "failed" ? "mdi:alert-circle-outline" : "mdi:clock-outline"}></ha-icon>
      </div>
      <div class="job-body">
        <div class="job-head">
          <h3><button class="job-title" aria-label=${`View details for ${t.name}`}>${t.name}</button></h3>
          ${t.status !== "pending" ? k`<span class="status ${t.status}">${t.status}</span>` : T}
        </div>
        <div class="time">${this.renderTime(t)}</div>
        ${t.needs_review && ["pending", "paused"].includes(t.status) ? k`<p class="review">Review the actions and save to confirm who should run them.</p>` : T}
        ${t.waiting_for_targets ? k`<p>Waiting for targets to become available</p>` : T}
        <p>${this.jobActionLabel(t)}</p>
        ${V(t.status) || t.status === "failed" ? k`<p class="compact outcome">${Hi(t)}</p>` : t.terminal_reason ? k`<p class="compact">${t.terminal_reason}</p>` : T}
        ${t.last_error ? k`<div class="error compact">${t.last_error}</div>` : T}
      </div>
      <div class="row-actions" @click=${(n) => n.stopPropagation()}>
        ${i ? k`<button
              class="quiet"
              ?disabled=${this.operations.has(i.operation + "/" + t.id)}
              @click=${() => i.operation === "duplicate" ? this.showQuickDialog(t, "duplicate") : this.operate(i.operation, t)}
            >
              <ha-icon icon=${i.icon}></ha-icon>${i.label}
            </button>` : T}
        <div class="menu-wrap">
          <button
            class="icon"
            title="More actions"
            aria-label=${`More actions for ${t.name}`}
            aria-expanded=${String(this.menuJobId === t.id)}
            @click=${() => {
      this.menuJobId = this.menuJobId === t.id ? void 0 : t.id;
    }}
          >
            <ha-icon icon="mdi:dots-vertical"></ha-icon></button
          >${this.renderMenu(t)}
        </div>
      </div>
    </article>`;
  }
  renderDetails(t) {
    return k`<div
      class="overlay"
      @click=${() => {
      this.selected = void 0;
    }}
    >
      <section
        class="dialog wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-details"
        tabindex="-1"
        @click=${(i) => i.stopPropagation()}
      >
        <header>
          <div>
            <h2 id="job-details">${t.name}</h2>
            <span class="status ${t.status}">${t.status}</span>
          </div>
          <button
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
      this.selected = void 0;
    }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        <section class="detail-summary">
          <div>
            <span>Scheduled</span><strong>${oe(t.execute_at, this.timeZone)}</strong
            ><small
              >${t.status === "pending" ? Bt(t.execute_at) : V(t.status) ? this.renderTime(t) : ""}</small
            >
          </div>
          <div>
            <span>Outcome / action</span
            ><strong
              >${V(t.status) || t.status === "failed" ? Hi(t) : this.jobActionLabel(t)}</strong
            >
          </div>
        </section>
        ${!this.editor && !this.quickDialog && !this.confirmAction ? this.renderError() : T}
        <section class="preview">
          <ha-icon icon="mdi:eye-outline"></ha-icon>
          <div>
            <strong>What will happen</strong
            ><span
              >${zt({
      sequence: t.sequence,
      when: `At ${oe(t.execute_at, this.timeZone)}`,
      hasConditions: t.has_conditions,
      conditionFailure: t.condition_failure,
      overdue: zi(t),
      validUntil: t.valid_until ? oe(t.valid_until, this.timeZone) : void 0
    })}</span
            >
          </div>
        </section>
        ${t.description ? k`<p>${t.description}</p>` : T}
        <div class="detail-actions">
          ${t.status === "executing" ? k`<button @click=${() => this.operate("stop", t)}>Stop</button>` : T}
          ${["pending", "paused"].includes(t.status) ? k`<button class="primary" @click=${() => this.openEditor(t)}>Edit action</button
                ><button
                  @click=${() => {
      this.showQuickDialog(t, "reschedule");
    }}
                >
                  Change time
                </button>` : T}
        </div>
        ${t.status === "pending" ? k`<div class="snooze">
              <span>Snooze</span>
              <div class="chips">
                ${xr.map(
      (i) => k`<button @click=${() => this.operate("snooze", t, { duration: { minutes: i } })}>
                      +${i < 60 ? `${i} min` : "1 hour"}
                    </button>`
    )}
              </div>
              <button
                class="link"
                @click=${() => {
      this.showQuickDialog(t, "snooze");
    }}
              >
                Custom
              </button>
            </div>` : T}
        <details>
          <summary>Additional information</summary>
          <dl>
            ${Object.entries({
      "Job ID": t.id,
      Status: t.status,
      "Scheduled UTC": t.execute_at,
      "Don’t run after": t.valid_until ? `${oe(t.valid_until, this.timeZone)} (${t.valid_until})` : "—",
      Conditions: t.has_conditions ? `Yes — ${t.condition_failure === "skip" ? "skip this run" : t.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met` : "None",
      "Overdue behavior": zi(t),
      Created: t.created_at,
      Modified: t.modified_at,
      Completed: t.completed_at || "—",
      Source: t.source,
      "Job key": t.job_key || "—",
      Tags: t.tags.join(", ") || "—",
      "Resolved targets": t.target_entities.join(", ") || "—",
      "Resolution hints": Kt(t).join(", ") || "—",
      Revision: String(t.revision),
      "Terminal reason": t.terminal_reason || "—",
      "Last error": t.last_error || "—"
    }).map(
      ([i, n]) => k`<dt>${i}</dt>
                  <dd>${n}</dd>`
    )}
          </dl>
        </details>
        <details>
          <summary>Action sequence YAML</summary>
          <pre>${re(t.sequence)}</pre>
        </details>
        ${t.has_conditions ? k`<details>
              <summary>Execution conditions YAML</summary>
              <pre>${re(t.conditions)}</pre>
            </details>` : T}
        <details>
          <summary>Attribution and diagnostics</summary>
          <pre>${JSON.stringify(t.attribution, null, 2)}</pre>
          ${Object.keys(t.linkage).length ? k`<pre>${JSON.stringify(t.linkage, null, 2)}</pre>` : T}
        </details>
      </section>
    </div>`;
  }
  editorConditionCount() {
    return this.conditionMode === "visual" ? this.visualConditions.length : this.previewYamlList(this.conditionsYaml, !0)?.length;
  }
  editorActionStatus() {
    if (this.editor?.mode !== "visual") return "YAML";
    const t = this.visualActions.length;
    return `${t} ${t === 1 ? "action" : "actions"}`;
  }
  editorScheduleStatus() {
    return this.scheduleMode === "absolute" ? "Date & time" : `In ${he(this.previewDelay, this.previewUnit)}`;
  }
  renderEditor() {
    const t = this.editor?.job, i = !t && this.creationKind === "run_for";
    return k`<div class="overlay">
      <form
        class="dialog editor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-heading"
        tabindex="-1"
        @submit=${(n) => this.saveEditor(n)}
      >
        <header class="editor-header">
          <h2 id="editor-heading">
            ${t ? "Edit deferred action" : i ? "Run something for a while" : "Do something later"}
          </h2>
          <button
            type="button"
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
      this.editor = void 0;
    }}
          >
            <ha-icon icon="mdi:close"></ha-icon></button
          >${this.renderError()}
        </header>
        <div class="editor-body" ?inert=${this.saving}>
          ${this.originalYaml?.imprecise ? k`<p role="status">Some large numbers may appear rounded in this browser.
                Unchanged actions and conditions keep their exact stored values.
                Use an HA action to edit these numbers.</p>` : T}
          ${this.nativeReady === !1 ? k`<p role="status">
                Home Assistant’s editors are unavailable. Use YAML or select targets below.
                <button type="button" class="link" ?disabled=${!!this.editorLoad || this.waitingForSocket}
                  @click=${() => this.prepareEditors()}>
                  ${this.editorLoad ? "Loading editors…" : "Retry visual editor"}
                </button>
              </p>` : T}
          ${t ? T : k`<div class="segmented creation-kind">
                <button
                  type="button"
                  class=${this.creationKind === "later" ? "active" : ""}
                  @click=${() => {
      this.creationKind = "later";
    }}
                >
                  Do something later</button
                ><button
                  type="button"
                  class=${i ? "active" : ""}
                  @click=${() => {
      this.creationKind = "run_for";
    }}
                >
                  Run something for a while
                </button>
              </div>`}
          <label class="editor-name"
            >Name<input name="name" required .value=${this.draftFields.name ?? t?.name ?? ""} placeholder="Turn off office heater"
          /></label>
          ${i ? this.renderRunForFields() : k`
                ${this.renderScheduleFields()}
                <section class="editor-section action-editor">
                  <div class="section-head">
                    <div>
                      <h3>Actions</h3>
                      <small>What should Home Assistant do?</small>
                    </div>
                    <div class="section-tools">
                      <span class="section-status">${this.editorActionStatus()}</span
                      ><button
                        type="button"
                        class="link editor-mode-toggle"
                        ?disabled=${!this.nativeReady}
                        @click=${() => this.switchActionMode()}
                      >
                        ${this.editor?.mode === "visual" ? "Edit in YAML" : "Use visual editor"}
                      </button>
                    </div>
                  </div>
                  ${this.editor?.mode === "visual" ? this.nativeReady ? it(
      this.hass,
      "action",
      this.visualActions,
      (n) => {
        (!n || Array.isArray(n)) && (this.visualActions = n ?? []);
      },
      this.narrow
    ) : k`<p role="status">Loading Home Assistant editors…</p>` : k`<label
                        >Action sequence YAML<textarea
                          class="yaml"
                          name="yaml"
                          .value=${this.actionYaml}
                          @input=${(n) => {
      this.actionYaml = n.currentTarget.value;
    }}
                        ></textarea
                        ><small
                          >Enter a single action or a list of actions. Unknown fields are kept when switching
                          views.</small
                        ></label
                      >`}
                  ${this.nativeReady === !1 ? this.renderFallbackTargets() : T}
                </section>
                ${this.renderNormalOptions(t)}
              `}
          <details class="editor-disclosure advanced developer-options">
            <summary>
              <span class="disclosure-copy"
                ><strong>Developer and automation options</strong
                ><small>Job key, tags, and resolution hints</small></span
              ><span class="disclosure-meta"
                ><span class="section-status">Advanced</span><ha-icon icon="mdi:chevron-down"></ha-icon
              ></span>
            </summary>
            <div class="disclosure-body">
              <label
                >Job key<input
                  name="job_key"
                  .value=${this.jobKey}
                  @input=${(n) => {
      this.jobKey = n.currentTarget.value;
    }}
                /><small>Optional stable identifier for automations.</small></label
              >
              ${!t && this.jobKey.trim() ? k`<label
                    >When another action has this job key<select name="conflict_mode">
                      <option value="">Integration default${this.defaultConflict && jt[this.defaultConflict] ? ` · ${jt[this.defaultConflict]}` : ""}</option>
                      ${Object.entries(jt).map(([n, r]) => k`<option value=${n}
                        .selected=${n === this.draftFields.conflict_mode}>${r}</option>`)}
                    </select></label
                  >` : T}
              <label
                >Tags<input
                  name="tags"
                  .value=${this.draftFields.tags ?? t?.tags.join(", ") ?? ""}
                  placeholder="heating, office"
                /><small>Separate tags with commas.</small></label
              >
              ${i ? T : k`<div class="hints">
                    Resolution entity hints
                    ${this.nativeReady ? it(
      this.hass,
      "entity",
      this.resolutionEntities,
      (n) => {
        this.resolutionEntities = n ?? [];
      },
      this.narrow
    ) : k`<input
                          aria-label="Resolution entity hints"
                          .value=${this.resolutionEntities.join(", ")}
                          @change=${(n) => {
      this.resolutionEntities = n.currentTarget.value.split(",").map((r) => r.trim()).filter(Boolean);
    }}
                        />`}
                    <small>Use these to find a job without changing its targets.</small>
                  </div>`}
            </div>
          </details>
        </div>
        <footer class="editor-footer">
          <div class="editor-footer-preview">
            <ha-icon icon="mdi:eye-outline"></ha-icon>
            <div><strong>Summary</strong><span>${this.editorPreview(t)}</span></div>
          </div>
          <div class="footer-actions">
            <button
              type="button"
              @click=${() => {
      this.editor = void 0;
    }}
            >
              ${this.saving ? "Close" : "Cancel"}</button
            ><button class="primary" ?disabled=${this.saving || i && this.checkingTarget}>
              ${this.saving ? "Saving…" : t ? "Save" : "Create"}
            </button>
          </div>
        </footer>
      </form>
    </div>`;
  }
  readSchedule(t) {
    if (this.scheduleMode === "absolute") {
      const n = `${String(t.get("date"))}T${String(t.get("time"))}`;
      return { execute_at: this.localWallTimeToIso(n) };
    }
    const i = Number(t.get("delay_value"));
    if (!Number.isFinite(i) || i <= 0)
      throw new Q("Delay must be greater than zero");
    return { delay: { [String(t.get("delay_unit"))]: i } };
  }
  renderScheduleFields() {
    return this.editor?.job ? k`<section class="editor-section schedule-editor">
        <label
          >Scheduled time (${this.timeZone})<input
            name="execute_at"
            type="datetime-local"
            required
            .value=${this.editTime}
            @input=${(t) => {
      this.editTime = t.currentTarget.value;
    }}
        /></label>
      </section>` : k`<section class="editor-section schedule-editor">
      <div class="section-head">
        <div>
          <h3>When</h3>
          <small>Times use Home Assistant’s time zone (${this.timeZone}).</small>
        </div>
        <span class="section-status">${this.editorScheduleStatus()}</span>
      </div>
      <div class="segmented">
        <button
          type="button"
          class=${this.scheduleMode === "delay" ? "active" : ""}
          @click=${() => {
      this.scheduleMode = "delay";
    }}
        >
          After a delay</button
        ><button
          type="button"
          class=${this.scheduleMode === "absolute" ? "active" : ""}
          @click=${() => {
      this.scheduleMode = "absolute";
    }}
        >
          At a date and time
        </button>
      </div>
      ${this.scheduleMode === "delay" ? k`<div class="delay-row">
              <input
                name="delay_value"
                aria-label="Duration"
                type="number"
                min="1"
                .value=${String(this.previewDelay)}
                @input=${(t) => {
      this.previewDelay = Number(t.currentTarget.value);
    }}
              /><select
                name="delay_unit"
                aria-label="Duration unit"
                .value=${this.previewUnit}
                @change=${(t) => {
      this.previewUnit = t.currentTarget.value;
    }}
              >
                <option value="minutes">minutes</option>
                <option value="hours">hours</option>
                <option value="days">days</option>
              </select>
            </div>
            <div class="chips">
              ${[5, 15, 30, 60].map(
      (t) => k`<button
                    type="button"
                    class=${this.previewUnit === "minutes" && this.previewDelay === t ? "active" : ""}
                    @click=${() => {
        this.previewDelay = t, this.previewUnit = "minutes";
      }}
                  >
                    ${t < 60 ? `${t} min` : "1 hour"}
                  </button>`
    )}
            </div>` : k`<div class="two">
            <label>Date<input name="date" type="date" .value=${this.draftFields.date ?? ""} required /></label
            ><label>Time<input name="time" type="time" .value=${this.draftFields.time ?? ""} required /></label>
          </div>`}
    </section>`;
  }
  async selectRunForTarget(t) {
    const i = ++this.targetRequest;
    if (this.runForTarget = t, this.runForPairs = [], this.runForStart = this.runForEnd = "", this.targetError = void 0, this.checkingTarget = tt(t), !this.checkingTarget) {
      this.chosenPair = void 0;
      return;
    }
    try {
      const n = await sr(this.hass, t);
      if (i !== this.targetRequest) return;
      this.runForPairs = n;
      const r = this.chosenPair;
      if (r && !n.some((a) => a.explicit && a.start === r.start) && this.actionsFor(r.start).includes(r.end)) {
        this.runForStart = r.start, this.runForEnd = r.end;
        return;
      }
      this.chosenPair = void 0;
      const s = n.length === 1 ? n[0] : void 0;
      s && !s.explicit && !/^(?:cover|lock)\./.test(s.start) && (this.runForStart = s.start, this.runForEnd = s.end), n.length || (this.targetError = "No matching action pair. Choose compatible entities or use explicit run_for sequences in HA.");
    } catch (n) {
      if (i !== this.targetRequest) return;
      const r = be(n);
      this.targetError = r.details ?? r.message;
    } finally {
      i === this.targetRequest && (this.checkingTarget = !1);
    }
  }
  actionsFor(t) {
    const i = this.runForPairs.find((n) => n.start === t || n.end === t);
    return i ? i.explicit ? [i.end] : [i.start, i.end] : [];
  }
  renderRunForFields() {
    const t = this.runForPairs.flatMap((r) => r.explicit ? [r.start] : [r.start, r.end]), i = this.runForPairs.find((r) => r.start === this.runForStart || r.end === this.runForStart), n = i && (this.runForTarget.exclude && tt(this.runForTarget.exclude) || this.runForPairs.length > 1) ? { entity_id: i.entities } : this.runForTarget;
    return k`<section class="editor-section run-for-editor">
      <div class="section-head">
        <div>
          <h3>Run for</h3>
          <small>Start something now, then automatically stop or reverse it later.</small>
        </div>
        <span class="section-status">${he(this.previewDelay, this.previewUnit)}</span>
      </div>
      <label>Description<textarea name="description" .value=${this.draftFields.description ?? ""}></textarea></label>
      <div class="run-target">
        <h4>Target</h4>
        ${this.nativeReady ? it(
      this.hass,
      "target",
      this.runForTarget,
      (r) => {
        this.selectRunForTarget(r ?? {});
      },
      this.narrow
    ) : Ui(this.hass, this.runForTarget, (r) => {
      this.selectRunForTarget(r);
    })}
        <small>Choose entities, devices or areas. The same entities receive both actions.</small>
        ${this.checkingTarget ? k`<small role="status">Checking available actions…</small>` : T}
        ${this.targetError ? k`<small role="alert">${this.targetError}</small>` : T}
        ${this.runForPairs.length > 1 && !i ? k`<small role="status">Choose which type of device to control.</small>` : T}
        ${i ? k`<small>Applies to ${i.entities.map((r) => this.hass.states?.[r]?.attributes.friendly_name ?? r).join(", ")}.</small>` : T}
        ${i?.combined ? k`<small role="status">Each device type receives its own turn-off command.
          This includes devices already on when the timer starts.</small>` : i?.explicit ? k`<small role="status">The end action does not restore previous settings.
          If the start fails or is interrupted, check the device manually. Automatic recovery is unavailable.</small>` : T}
      </div>
      <div class="two">
        ${this.renderService("Start action", this.runForStart, t, (r) => {
      this.runForStart = r;
      const s = this.actionsFor(r).find((a) => a !== r);
      this.runForEnd = s === "lock.unlock" ? "" : s ?? "", this.chosenPair = { start: r, end: this.runForEnd };
    })}
        ${this.renderService("End action", this.runForEnd, this.actionsFor(this.runForStart), (r) => {
      this.runForEnd = r, this.chosenPair = { start: this.runForStart, end: r };
    })}
      </div>
      <label
        >Duration
        <div class="delay-row">
          <input
            name="delay_value"
            aria-label="Duration"
            type="number"
            min="1"
            .value=${String(this.previewDelay)}
            @input=${(r) => {
      this.previewDelay = Number(r.currentTarget.value);
    }}
          /><select
            name="delay_unit"
            aria-label="Duration unit"
            .value=${this.previewUnit}
            @change=${(r) => {
      this.previewUnit = r.currentTarget.value;
    }}
          >
            <option value="minutes">minutes</option>
            <option value="hours">hours</option>
            <option value="days">days</option>
          </select>
        </div></label
      >
      ${this.renderLateOptions("If the end action is late")}
      <div class="timeline">
        <div><span>Now</span><strong>${this.actionLabel(this.runForStart, n)}</strong></div>
        <ha-icon icon="mdi:arrow-right"></ha-icon>
        <div>
          <span>After ${he(this.previewDelay, this.previewUnit)}</span
          ><strong>${this.actionLabel(this.runForEnd, n)}</strong>
        </div>
      </div>
    </section>`;
  }
  renderFallbackTargets() {
    const t = this.previewYamlList(this.actionYaml);
    if (!t || t.length !== 1) return T;
    const [i] = t;
    return !i || !(i.action || i.service) || i.entity_id || i.data && typeof i.data == "object" && "entity_id" in i.data || i.target && (typeof i.target != "object" || Array.isArray(i.target)) ? T : k`<details>
      <summary>Choose action targets</summary>
      ${Ui(this.hass, i.target ?? {}, (n) => {
      this.actionYaml = re([{ ...i, target: n }]);
    })}
    </details>`;
  }
  renderService(t, i, n, r) {
    return k`<label
      >${t}<select
        aria-label=${t}
        ?disabled=${!n.length}
        required
        @change=${(s) => r(s.currentTarget.value)}
      >
        <option value="" .selected=${!i}>Choose an action</option>
        ${n.map(
      (s) => k`<option value=${s} .selected=${s === i}
            >${this.actionLabel(s, {})} · ${s.startsWith("combined.") ? "combined devices" : s.split(".")[0]?.replaceAll("_", " ")}</option>`
    )}
      </select></label
    >`;
  }
  renderNormalOptions(t) {
    const i = this.editorConditionCount(), n = i === void 0 ? "Check YAML" : i === 0 ? "None" : `${i} ${i === 1 ? "condition" : "conditions"}`, r = i === void 0 || i > 0, s = !!(t?.description || this.validUntil || this.overduePolicy);
    return k` <details class="editor-disclosure conditions-editor">
        <summary>
          <span class="disclosure-copy"
            ><strong>Conditions</strong
            ><small>Only run this action when specific conditions are true.</small></span
          ><span class="disclosure-meta"
            ><span class="section-status">${n}</span><ha-icon icon="mdi:chevron-down"></ha-icon
          ></span>
        </summary>
        <div class="disclosure-body">
          <div class="section-head">
            <span class="hint">Conditions are checked when the action is due.</span
            ><button
              type="button"
              class="link editor-mode-toggle"
              ?disabled=${!this.nativeReady}
              @click=${() => this.switchConditionMode()}
            >
              ${this.conditionMode === "visual" ? "Edit in YAML" : "Use visual editor"}
            </button>
          </div>
          ${this.conditionMode === "visual" ? this.nativeReady ? it(
      this.hass,
      "condition",
      this.visualConditions,
      (a) => {
        (!a || Array.isArray(a)) && (this.visualConditions = a ?? []);
      },
      this.narrow
    ) : k`<p role="status">Loading Home Assistant editors…</p>` : k`<label
                >Conditions YAML<textarea
                  class="yaml small-yaml"
                  .value=${this.conditionsYaml}
                  @input=${(a) => {
      this.conditionsYaml = a.currentTarget.value;
    }}
                ></textarea
                ><small>Existing and advanced Home Assistant conditions are preserved here.</small></label
              >`}
          ${r ? k`<label
                >If the conditions aren’t met<select
                  name="condition_failure"
                  .value=${this.conditionFailure}
                  @change=${(a) => {
      this.conditionFailure = a.currentTarget.value;
    }}
                >
                  <option value="skip">Skip this run and keep it in history</option>
                  <option value="cancel">Cancel the action</option>
                  <option value="fail">Mark the action as failed</option>
                </select></label
              >` : T}
        </div>
      </details>
      <details class="editor-disclosure more-options">
        <summary>
          <span class="disclosure-copy"
            ><strong>More options</strong><small>Description, expiry, and offline behaviour</small></span
          ><span class="disclosure-meta"
            ><span class="section-status">${s ? "Configured" : "Optional"}</span
            ><ha-icon icon="mdi:chevron-down"></ha-icon
          ></span>
        </summary>
        <div class="disclosure-body">
          <label>Description<textarea name="description" .value=${this.draftFields.description ?? t?.description ?? ""}></textarea></label>
          <label
            >Don’t run after<input
              name="valid_until"
              type="datetime-local"
              .value=${this.validUntil}
              @input=${(a) => {
      this.validUntil = a.currentTarget.value;
    }}
            /><small>The action will never begin at or after this cutoff.</small></label
          >
          ${this.renderLateOptions("If this action is late")}
        </div>
      </details>`;
  }
  renderLateOptions(t) {
    return k`<label
      >${t}<select
        name="overdue_policy"
        .value=${this.overduePolicy}
        @change=${(i) => {
      this.overduePolicy = i.currentTarget.value;
    }}
      >
        <option value="">Use the integration default</option>
        <option value="execute">Run as soon as possible, even after a long outage</option>
        <option value="execute_within_grace">
          Run it within the grace period
        </option>
        <option value="skip">Skip the late action</option>
      </select></label
    >
    ${this.overduePolicy === "execute_within_grace" ? k`<label
          >Grace period (minutes)<input
            name="overdue_grace_minutes"
            type="number"
            step="any"
            min="0"
            .value=${this.overdueGraceMinutes}
            @input=${(i) => {
      this.overdueGraceMinutes = i.currentTarget.value;
    }}
            placeholder="Use integration default"
          /><small>How late the action may be and still run.</small></label
        >` : k`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes} />`}`;
  }
  async saveEditor(t) {
    if (t.preventDefault(), this.saving || !this.editor) return;
    const i = this.draftId;
    this.error = void 0, this.errorDetails = void 0;
    const n = this.editor?.job, r = t.currentTarget, s = new FormData(r), a = s.get("conflict_mode"), l = a ? { conflict_mode: String(a) } : {};
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const N = Number(s.get("delay_value")), Y = String(s.get("delay_unit"));
        if (!Number.isFinite(N) || N <= 0)
          throw new Q("Duration must be greater than zero");
        if (!this.runForStart || !this.runForEnd || !tt(this.runForTarget) || !this.actionsFor(this.runForStart).includes(this.runForEnd))
          throw new Q("Choose a target, start action, and end action");
        this.saving = !0;
        const Z = this.runForPairs.find((B) => B.start === this.runForStart);
        await ar(this.hass, {
          ...Z?.explicit ? { panel_entities: Z.entities } : {},
          name: String(s.get("name")),
          description: String(s.get("description") ?? "") || void 0,
          duration: { [Y]: N },
          start_action: this.runForStart,
          end_action: this.runForEnd,
          overdue_policy: this.overduePolicy || void 0,
          overdue_grace: this.overduePolicy === "execute_within_grace" && this.overdueGraceMinutes ? { minutes: Number(this.overdueGraceMinutes) } : void 0,
          target: this.runForTarget,
          job_key: String(s.get("job_key") ?? "") || void 0,
          tags: String(s.get("tags") ?? "").split(",").map((B) => B.trim()).filter(Boolean),
          ...l
        }), await this.refresh(), this.draftId === i && (this.editor = void 0);
        return;
      }
      const d = this.editor?.mode === "visual" ? this.visualActions : this.readDraftYaml(this.actionYaml);
      if (!d.length) throw new Q("Add at least one action.");
      const m = this.conditionMode === "visual" ? this.visualConditions : this.readDraftYaml(this.conditionsYaml, !0), c = String(s.get("overdue_grace_minutes") ?? ""), p = n?.overdue_grace ? String(n.effective_overdue_grace_minutes) : "", y = n?.valid_until && this.validUntil === xe(n.valid_until, this.timeZone) ? n.valid_until : this.validUntil ? this.localWallTimeToIso(this.validUntil) : null, S = String(s.get("tags") ?? ""), I = String(s.get("description") ?? ""), q = {
        name: String(s.get("name")).trim(),
        // Preserve API values the text controls cannot round-trip on their own.
        description: n && I === (n.description ?? "").replace(/\r\n?/g, `
`) ? n.description ?? null : I || null,
        job_key: this.jobKey === n?.job_key ? n.job_key : this.jobKey.trim() || null,
        tags: n && S === n.tags.join(", ").replace(/[\r\n]/g, "") ? n.tags : S.split(",").map((N) => N.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence: d,
        conditions: m,
        condition_failure: this.conditionFailure,
        overdue_policy: this.overduePolicy || null,
        overdue_grace: c === p ? n?.overdue_grace ?? null : c ? { minutes: Number(c) } : null,
        valid_until: y
      };
      if (this.saving = !0, n) {
        const N = { ...n, target_entities: Kt(n) }, Y = Object.fromEntries(
          Object.entries(q).filter(
            ([Z, B]) => JSON.stringify(N[Z] ?? null) !== JSON.stringify(B)
          )
        );
        this.editTime !== xe(n.execute_at, this.timeZone) && (Y.execute_at = this.localWallTimeToIso(this.editTime)), n.needs_review && !Object.keys(Y).length && (Y.name = n.name), Object.keys(Y).length && await lr(this.hass, { job_id: n.id, expected_revision: n.revision, ...Y });
      } else
        await or(this.hass, {
          ...q,
          ...this.readSchedule(s),
          ...l
        });
      this.draftId === i && (this.editor = void 0);
    } catch (d) {
      this.draftId === i && this.editor ? this.setError(d) : this.backgroundError = be(d);
    } finally {
      this.draftId === i && (this.saving = !1);
    }
  }
  switchActionMode() {
    if (this.editor)
      try {
        this.editor.mode === "visual" ? (this.actionYaml = re(this.visualActions), this.editor = { ...this.editor, mode: "yaml" }) : (this.visualActions = this.readDraftYaml(this.actionYaml), this.editor = { ...this.editor, mode: "visual" });
      } catch (t) {
        this.setError(t);
      }
  }
  switchConditionMode() {
    try {
      this.conditionMode === "visual" ? (this.conditionsYaml = re(this.visualConditions), this.conditionMode = "yaml") : (this.visualConditions = this.readDraftYaml(this.conditionsYaml, !0), this.conditionMode = "visual");
    } catch (t) {
      this.setError(t);
    }
  }
  jobActionLabel(t) {
    const i = t.sequence[0];
    if (t.sequence.length !== 1 || !i) return t.action_summary;
    const n = i.action ?? i.service, r = i.target;
    if (typeof n != "string" || !/^(?:valve\.(?:open|close)_valve|cover\.(?:open|close)_cover|vacuum\.(?:start|stop)|(?:climate|water_heater|siren)\.turn_(?:on|off))$/.test(n) || !r || Object.keys(r).length !== 1 || !r.entity_id) return t.action_summary;
    const s = Array.isArray(r.entity_id) ? r.entity_id : [r.entity_id];
    return s.length !== 1 || !this.hass.states?.[s[0]]?.attributes.friendly_name ? t.action_summary : this.actionLabel(n, r);
  }
  actionLabel(t, i) {
    if (!t) return "Choose an action";
    const n = t.split(".").pop()?.replace(/^media_/, "").replace(/^(open|close)_(valve|cover)$/, "$1").replaceAll("_", " ") ?? "Run action", r = n.charAt(0).toUpperCase() + n.slice(1), a = ["entity_id", "device_id", "area_id", "floor_id", "label_id"].flatMap((y) => {
      const S = i[y];
      return (Array.isArray(S) ? S : S ? [S] : []).filter(Boolean).map((q) => ({ kind: y, id: q }));
    });
    if (!a.length) return r;
    const { kind: l, id: d } = a[0], m = l === "device_id" ? this.hass.devices?.[d] : void 0, c = l === "entity_id" && this.hass.states?.[d]?.attributes.friendly_name || m?.name_by_user || m?.name || l === "area_id" && this.hass.areas?.[d]?.name || d.split(".").pop()?.replaceAll("_", " "), p = a.length > 1 ? ` and ${a.length - 1} more` : "";
    return `${r} ${c}${p}`;
  }
  editorPreview(t) {
    const i = this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !t && (!this.runForStart || !this.runForEnd))
      return "Choose a target and two actions to preview the schedule.";
    if (this.creationKind === "run_for" && !t) {
      const r = this.runForPairs.find((a) => a.start === this.runForStart || a.end === this.runForStart), s = r ? { entity_id: r.entities } : this.runForTarget;
      return zt({
        sequence: [],
        when: "Now",
        runFor: {
          startLabel: r?.combined ? "Turn on the selected devices" : this.actionLabel(this.runForStart, s),
          endLabel: r?.combined ? "Turn them off" : this.actionLabel(this.runForEnd, s),
          duration: he(this.previewDelay, this.previewUnit)
        }
      });
    }
    if (!i) return "Preview unavailable until the action YAML is a valid list.";
    const n = this.conditionMode === "visual" ? this.visualConditions : this.previewYamlList(this.conditionsYaml, !0);
    return n ? zt({
      sequence: i,
      when: t ? `Scheduled for ${this.editTime.replace("T", " ")} (${this.timeZone})` : this.scheduleMode === "delay" ? `In ${he(this.previewDelay, this.previewUnit)}` : "At the selected date and time",
      hasConditions: n.length > 0,
      conditionFailure: this.conditionFailure,
      overdue: this.previewOverdueLabel(),
      validUntil: this.validUntil ? this.previewValidUntil() : void 0
    }) : "Preview unavailable until the conditions YAML is a valid list.";
  }
  readDraftYaml(t, i = !1) {
    const n = this.editor?.job;
    return n && t === this.originalYaml?.[i ? "condition" : "action"] ? structuredClone(i ? n.conditions : n.sequence) : ir(t, i);
  }
  previewYamlList(t, i = !1) {
    try {
      return this.readDraftYaml(t, i);
    } catch {
      return;
    }
  }
  previewOverdueLabel() {
    return this.overduePolicy ? this.overduePolicy === "execute" ? "Run when Home Assistant comes back" : this.overduePolicy === "skip" ? "Don’t run when Home Assistant comes back" : this.overdueGraceMinutes ? `Run only if at most ${he(this.overdueGraceMinutes, "minutes")} late` : "Run only within the configured grace period" : "Offline handling follows the integration default";
  }
  localWallTimeToIso(t) {
    try {
      return Gi(t, this.timeZone);
    } catch (i) {
      throw (i instanceof Error ? i.message : "").includes("twice") ? new Q(
        `This time occurs twice in ${this.timeZone}. Choose another time or use an action with an explicit UTC offset.`
      ) : new Q(
        `Choose a valid date and time in the Home Assistant time zone (${this.timeZone}).`
      );
    }
  }
  previewValidUntil() {
    try {
      return oe(Gi(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return;
    }
  }
  showQuickDialog(t, i) {
    i === "duplicate" && (this.draftFields = {}, this.scheduleMode = "delay", this.previewDelay = 20, this.previewUnit = "minutes"), this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0, this.quickDialog = { job: t, kind: i };
  }
  renderQuickDialog() {
    const t = this.quickDialog;
    if (!t) return T;
    const [i, n] = xe(t.job.execute_at, this.timeZone).split("T"), r = this.operations.has(t.kind + "/" + t.job.id), s = {
      reschedule: "Reschedule action",
      extend: "Change remaining time",
      snooze: "Snooze action",
      duplicate: V(t.job.status) ? "Schedule action again" : "Duplicate action"
    };
    return k`<div class="overlay">
      <form
        class="dialog small"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-heading"
        tabindex="-1"
        @submit=${(a) => this.submitQuickDialog(a)}
      >
        <header>
          <h2 id="quick-heading">${s[t.kind]}</h2>
          <button
            type="button"
            class="icon"
            aria-label="Close"
            @click=${() => {
      this.quickDialog = void 0, this.error = void 0, this.errorDetails = void 0;
    }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        ${this.renderError()}
        ${t.kind === "duplicate" ? k`<div ?inert=${r}>${this.renderScheduleFields()}</div>` : t.kind === "reschedule" ? k`<small>${this.timeZone}</small>
              <div class="two">
                <label>Date<input name="date" type="date" ?disabled=${r} .value=${i} required /></label
                ><label>Time<input name="time" type="time" ?disabled=${r} .value=${n} required /></label>
              </div>` : k`<label
              >${t.kind === "extend" ? "Minutes to add (negative reduces time)" : "Minutes to snooze"}<input
                name="minutes"
                ?disabled=${r}
                type="number"
                min=${t.kind === "extend" ? T : "1"}
                .value=${t.kind === "extend" ? "15" : "20"}
                required
            /></label>`}
        <footer>
          <button
            type="button"
            @click=${() => {
      this.quickDialog = void 0, this.error = void 0, this.errorDetails = void 0;
    }}
          >
            Cancel</button
          ><button class="primary" ?disabled=${r}>
            ${t.kind === "duplicate" ? V(t.job.status) ? "Schedule again" : "Duplicate" : "Apply"}
          </button>
        </footer>
      </form>
    </div>`;
  }
  async submitQuickDialog(t) {
    t.preventDefault();
    const i = this.quickDialog;
    if (!i || this.operations.has(i.kind + "/" + i.job.id)) return;
    this.error = void 0, this.errorDetails = void 0;
    const n = new FormData(t.currentTarget);
    if (i.kind === "duplicate")
      try {
        await this.operate("duplicate", i.job, this.readSchedule(n));
      } catch (r) {
        this.setError(r);
        return;
      }
    else if (i.kind === "reschedule")
      try {
        const r = `${String(n.get("date"))}T${String(n.get("time"))}`;
        r !== xe(i.job.execute_at, this.timeZone) && await this.operate("reschedule", i.job, { execute_at: this.localWallTimeToIso(r) });
      } catch (r) {
        this.setError(r);
        return;
      }
    else {
      const r = Number(n.get("minutes"));
      if (!Number.isFinite(r) || (i.kind === "snooze" ? r <= 0 : r === 0)) {
        this.error = "Enter a valid number of minutes";
        return;
      }
      await this.operate(i.kind, i.job, { duration: { minutes: r } });
    }
    !this.error && this.quickDialog === i && (this.quickDialog = void 0);
  }
  renderConfirmation() {
    const t = this.confirmAction;
    if (!t) return T;
    const i = t.operation === "delete", n = t.operation === "cancel", r = t.operation === "stop", s = r ? "Stop this running action?" : i ? "Delete this record permanently?" : n ? "Cancel this deferred action?" : "Run this action now?", a = r ? "This stops the remaining steps. Earlier device changes will remain." : i ? "This permanently removes the record and its history. This cannot be undone." : n ? "The action will not run, but the cancelled record will remain in history." : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return k`<div
      class="overlay"
      @click=${() => {
      this.confirmAction = void 0;
    }}
    >
      <section
        class="dialog small confirmation"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-heading"
        tabindex="-1"
        @click=${(l) => l.stopPropagation()}
      >
        <header>
          <h2 id="confirm-heading">${s}</h2>
          <button
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
      this.confirmAction = void 0;
    }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        ${this.renderError()}
        <p><strong>${t.job.name}</strong></p>
        <p>${a}</p>
        <footer>
          <button
            @click=${() => {
      this.confirmAction = void 0;
    }}
          >
            Keep it</button
          ><button
            class=${i ? "danger" : n ? "warning" : "primary"}
            ?disabled=${this.operations.has(t.operation + "/" + t.job.id)}
            @click=${async () => {
      const l = this.confirmAction;
      this.confirmAction = void 0, l && await this.performOperation(l.operation, l.job);
    }}
          >
            ${r ? "Stop" : i ? "Delete permanently" : n ? "Cancel action" : "Run now"}
          </button>
        </footer>
      </section>
    </div>`;
  }
  renderError() {
    const t = !this.error && !this.hasDialog ? this.backgroundError : void 0, i = !this.error && !this.hasDialog && !t ? this.queueError : void 0, n = t?.message ?? i?.message ?? this.error, r = t ? t.details : i ? i.details : this.errorDetails;
    return n ? k`<div class="banner" role="alert">
      <div>
        ${t ? "Earlier request failed. " : ""}${n}${r ? k`<code>${r}</code>` : T}
      </div>
      <button
        type="button"
        class="icon"
        aria-label="Dismiss error"
        @click=${() => {
      t ? this.backgroundError = void 0 : i ? this.queueError = void 0 : (this.error = void 0, this.errorDetails = void 0);
    }}
      >
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
    </div>` : T;
  }
  menuButton() {
    return customElements.get("ha-menu-button") ? k`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : k`<button
      class="icon app-menu"
      aria-label="Open Home Assistant menu"
      @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: !0, composed: !0 }))}
    >
      <ha-icon icon="mdi:menu"></ha-icon>
    </button>`;
  }
  render() {
    const t = this.visibleJobs(), i = this.jobs.filter((l) => l.status === "executing").length, n = t.filter((l) => ["pending", "paused", "executing"].includes(l.status)), r = t.filter((l) => !["pending", "paused", "executing"].includes(l.status)), s = yr(n, /* @__PURE__ */ new Date(), this.timeZone), a = [...new Set(this.jobs.flatMap((l) => l.tags))].sort();
    return k`<ha-card @keydown=${this.keyDown}>
      <div class="queue-content" ?inert=${this.hasDialog}>
        <header class="top">
          <div class="heading">
            ${this.menuButton()}
            <h1>Deferred Actions</h1>
          </div>
          <div class="create-actions">
            <button @click=${() => this.openRunFor()}>
              <ha-icon icon="mdi:timer-play-outline"></ha-icon>Run for a while</button
            ><button class="primary" @click=${() => this.openEditor()}>
              <ha-icon icon="mdi:clock-plus-outline"></ha-icon>Do something later
            </button>
          </div>
        </header>
        ${this.recoverable && D.pendingDraft?.owner === this.owner ? k`<div class="review">
              <span role="status">There are unsaved changes in this tab.</span>
              <button @click=${this.restoreDraft}>Restore draft</button>
              <button @click=${this.discardDraft}>Discard draft</button>
            </div>` : T}
        ${!this.editor && !this.quickDialog && !this.selected && !this.confirmAction ? this.renderError() : T}
        <nav aria-label="Filter jobs">
          ${["Active", "Paused", "Failed", "History"].map(
      (l) => k`<button
                aria-pressed=${String(this.tab === l)}
                class=${this.tab === l ? "active" : ""}
                @click=${() => {
        this.tab = l;
      }}
              >
                ${l}${l === "History" ? T : k`<span
                      >${l === "Active" ? this.summary.pending + i : l === "Paused" ? this.summary.paused : this.summary.failed}</span
                    >`}
              </button>`
    )}<button
            aria-pressed=${String(this.tab === "All")}
            aria-label="All actions"
            class=${this.tab === "All" ? "active" : ""}
            title="All actions"
            @click=${() => {
      this.tab = "All";
    }}
          >
            <ha-icon icon="mdi:format-list-bulleted"></ha-icon>
          </button>
        </nav>
        ${this.storageHealthy ? T : k`<p class="review" role="alert">
              Deferred Actions can’t confirm storage writes. New runs are paused until storage recovers.
              Late actions can miss their grace period. Check affected devices and Home Assistant Repairs.
            </p>`}
        ${this.quarantined ? k`<p class="review" role="status">
              ${this.quarantined} saved records need review. Check Home Assistant Repairs before restoring a
              backup.
            </p>` : T}
        <section class="next">
          <ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span
          ><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary.next_execution_local ? k`<small
                >${oe(this.summary.next_execution_local, this.timeZone)} ·
                ${Bt(this.summary.next_execution_local)}</small
              >` : T}
        </section>
        <section class="queue-tools">
          <label
            ><ha-icon icon="mdi:magnify"></ha-icon
            ><input
              type="search"
              aria-label="Search deferred actions"
              placeholder="Search name, key, tags, or targets"
              .value=${this.search}
              @input=${(l) => {
      this.search = l.currentTarget.value;
    }} /></label
          ><select
            aria-label="Filter by tag"
            .value=${this.tagFilter}
            @change=${(l) => {
      this.tagFilter = l.currentTarget.value;
    }}
          >
            <option value="" .selected=${!this.tagFilter}>All tags</option>
            ${a.map((l) => k`<option value=${l} .selected=${l === this.tagFilter}>${l}</option>`)}
          </select>
        </section>
        <main>
          ${t.length ? k`${s.map(
      (l) => k`<section class="queue-group">
                    <h2>${l.label}<span>${l.jobs.length}</span></h2>
                    ${l.jobs.map((d) => this.renderJob(d))}
                  </section>`
    )}${r.length ? k`<section class="queue-group">
                    ${n.length ? k`<h2>
                          ${this.tab === "History" ? "History" : "Other"}<span>${r.length}</span>
                        </h2>` : T}${r.map((l) => this.renderJob(l))}
                  </section>` : T}` : k`<div class="empty">
                <ha-icon icon="mdi:calendar-check"></ha-icon>
                <p>No matching ${this.tab.toLowerCase()} deferred actions.</p>
              </div>`}
        </main>
      </div>
      ${this.selected ? this.renderDetails(this.selected) : T}${this.editor ? this.renderEditor() : T}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }
};
D.styles = $n`
    .heading {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .app-menu {
      display: none;
    }
    .job .job-title {
      font: inherit;
      border: 0;
      color: inherit;
      background: none;
      padding: 0;
      text-align: left;
      overflow-wrap: anywhere;
    }
    .job .job-title:hover {
      text-decoration: underline;
    }
    :focus-visible {
      outline: 3px solid var(--primary-text-color);
      outline-offset: 2px;
    }
    .review {
      color: var(--warning-color);
      font-weight: 500;
    }
    .dialog .banner {
      flex: 1 0 100%;
      max-height: 23vh;
      overflow: auto;
      overflow-wrap: anywhere;
      box-sizing: border-box;
    }
    .dialog .banner code {
      white-space: pre-wrap;
    }
    .dialog .editor-header {
      flex-wrap: wrap;
    }
    ha-selector {
      display: block;
      min-width: 0;
      margin: 12px 0;
    }
    .run-target h4 {
      margin-bottom: 4px;
    }
    .fallback-target {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
    }
    :host {
      display: block;
      isolation: isolate;
      color: var(--primary-text-color);
      background: var(--primary-background-color);
      min-height: 100vh;
    }
    ha-card {
      max-width: 980px;
      margin: 24px auto;
      padding: 24px;
      background: var(--card-background-color);
      box-sizing: border-box;
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .top h1 {
      margin: 0;
      font-size: 28px;
    }
    .create-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      padding: 9px 12px;
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      cursor: pointer;
    }
    button.primary {
      background: var(--primary-color);
      color: var(--text-primary-color);
      border-color: var(--primary-color);
    }
    button.danger {
      color: var(--error-color);
    }
    button.warning {
      color: var(--warning-color);
    }
    button.quiet,
    button.icon,
    button.link {
      background: none;
    }
    button.icon {
      padding: 8px;
      border: 0;
    }
    button.link {
      border: 0;
      color: var(--primary-color);
      padding: 4px;
    }
    button:disabled {
      opacity: 0.5;
    }
    nav {
      display: flex;
      align-items: end;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color);
      margin-top: 20px;
    }
    nav button {
      border: 0;
      background: none;
      border-radius: 0;
    }
    nav button span {
      min-width: 20px;
      padding: 2px 6px;
      border-radius: 999px;
      background: var(--secondary-background-color);
      font-size: 12px;
    }
    nav button.active {
      color: var(--primary-color);
      border-bottom: 3px solid var(--primary-color);
    }
    .next {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 4px;
      color: var(--secondary-text-color);
    }
    .next strong {
      color: var(--primary-text-color);
    }
    .next small {
      margin-left: auto;
    }
    main {
      display: flex;
      flex-direction: column;
      border-top: 1px solid var(--divider-color);
    }
    .job {
      position: relative;
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 14px;
      align-items: center;
      padding: 16px 4px;
      border-bottom: 1px solid var(--divider-color);
      cursor: pointer;
    }
    .job:hover {
      background: var(--secondary-background-color);
    }
    .job-icon {
      color: var(--primary-color);
    }
    .job-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .job h3 {
      margin: 0;
      font-size: 16px;
    }
    .job p {
      margin: 5px 0 0;
      color: var(--secondary-text-color);
    }
    .job p.outcome {
      color: var(--primary-text-color);
      font-weight: 500;
    }
    .time {
      color: var(--secondary-text-color);
      font-size: 13px;
      margin-top: 4px;
    }
    .status {
      font-size: 12px;
      border-radius: 999px;
      padding: 3px 7px;
      background: var(--secondary-background-color);
      text-transform: capitalize;
    }
    .status.failed {
      color: var(--error-color);
    }
    .row-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .row-actions ha-icon {
      --mdc-icon-size: 18px;
    }
    .menu-wrap {
      position: relative;
    }
    .menu {
      position: absolute;
      z-index: 4;
      right: 0;
      top: 100%;
      display: flex;
      flex-direction: column;
      min-width: 210px;
      padding: 6px;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 4px 14px rgba(0, 0, 0, 0.2));
    }
    .menu button {
      justify-content: flex-start;
      border: 0;
      background: none;
    }
    .queue-tools {
      display: flex;
      gap: 10px;
      margin: 4px 0 12px;
    }
    .queue-tools label {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      padding: 0 10px;
    }
    .queue-tools input,
    .queue-tools select {
      font: inherit;
      color: var(--primary-text-color);
      background: transparent;
      border: 0;
      padding: 10px;
      min-width: 0;
    }
    .queue-tools input {
      flex: 1;
      scroll-margin-block: 40px;
    }
    .queue-tools select {
      border: 1px solid var(--divider-color);
      border-radius: 10px;
    }
    .queue-group > h2 {
      display: flex;
      gap: 8px;
      align-items: center;
      margin: 18px 4px 4px;
      font-size: 14px;
      color: var(--secondary-text-color);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .queue-group > h2 span {
      font-size: 11px;
      border-radius: 999px;
      padding: 2px 6px;
      background: var(--secondary-background-color);
    }
    .error,
    .banner {
      color: var(--error-color);
      padding: 10px;
      background: color-mix(in srgb, var(--error-color) 10%, transparent);
      border-radius: 10px;
    }
    .error.compact {
      margin-top: 8px;
    }
    .banner {
      display: flex;
      justify-content: space-between;
      margin: 12px 0;
    }
    .banner code {
      display: block;
      margin-top: 4px;
      color: var(--primary-text-color);
      font: inherit;
      overflow-wrap: anywhere;
    }
    .empty {
      text-align: center;
      padding: 56px;
      color: var(--secondary-text-color);
    }
    .empty ha-icon {
      --mdc-icon-size: 48px;
    }
    .overlay {
      position: fixed;
      z-index: 10;
      inset: 0 var(--panel-right, 0) 0 var(--panel-left, 0);
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
      background: rgba(0, 0, 0, 0.48);
      display: grid;
      place-items: center;
      padding: 16px;
    }
    .dialog {
      width: min(620px, 100%);
      max-height: 90vh;
      overflow: auto;
      background: var(--card-background-color);
      border-radius: 16px;
      padding: 20px;
      box-sizing: border-box;
    }
    .dialog.wide {
      width: min(820px, 100%);
    }
    .dialog.small {
      width: min(480px, 100%);
    }
    .dialog header,
    .dialog footer,
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .dialog header h2,
    .section-head h3 {
      margin: 0;
    }
    .dialog header > div {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .dialog label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 14px 0;
    }
    .dialog input,
    .dialog textarea,
    .dialog select {
      font: inherit;
      padding: 10px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      color: var(--primary-text-color);
      background: var(--primary-background-color);
    }
    .dialog textarea {
      min-height: 70px;
    }
    .dialog textarea.yaml {
      min-height: 260px;
      font-family: monospace;
    }
    .dialog textarea.small-yaml {
      min-height: 150px;
    }
    .dialog footer {
      margin-top: 20px;
      justify-content: flex-end;
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .action-editor,
    .advanced {
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      padding: 14px;
      margin-top: 16px;
    }
    .segmented,
    .delay-row,
    .chips,
    .detail-actions {
      display: flex;
      gap: 8px;
    }
    .creation-kind {
      margin: 16px 0;
    }
    .segmented button {
      flex: 1;
    }
    .segmented .active {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .delay-row input {
      flex: 1;
      min-width: 0;
    }
    .delay-row select {
      min-width: 130px;
    }
    .chips {
      flex-wrap: wrap;
      margin-top: 10px;
    }
    .chips button {
      padding: 6px 9px;
    }
    .advanced summary,
    details summary {
      cursor: pointer;
      font-weight: 600;
    }
    .hint {
      color: var(--secondary-text-color);
    }
    .preview {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 14px;
      margin-top: 16px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--primary-color) 9%, transparent);
    }
    .preview div {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .timeline {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 12px;
    }
    .timeline div {
      min-width: 0;
      overflow-wrap: anywhere;
      display: flex;
      flex-direction: column;
      padding: 12px;
      border-radius: 10px;
      background: var(--secondary-background-color);
    }
    .timeline span {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .detail-summary {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin: 18px 0;
    }
    .detail-summary > div {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 14px;
      border: 1px solid var(--divider-color);
      border-radius: 12px;
    }
    .detail-summary span,
    .detail-summary small {
      color: var(--secondary-text-color);
    }
    details {
      margin-top: 14px;
    }
    dl {
      display: grid;
      grid-template-columns: minmax(130px, auto) 1fr;
      gap: 8px 16px;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    pre {
      padding: 12px;
      overflow: auto;
      background: var(--secondary-background-color);
      border-radius: 10px;
      white-space: pre-wrap;
    }
    .editor-dialog {
      width: min(1000px, 100%);
      padding: 0;
    }
    .editor-header {
      position: sticky;
      z-index: 3;
      top: 0;
      padding: 22px 28px;
      background: var(--card-background-color);
      border-bottom: 1px solid var(--divider-color);
    }
    .editor-body {
      padding: 0 28px 24px;
    }
    .editor-name {
      margin: 20px 0 4px;
    }
    .editor-section {
      margin-top: 20px;
      padding: 22px 0 0;
      border-top: 1px solid var(--divider-color);
    }
    .editor-section > .section-head {
      margin-bottom: 16px;
    }
    .section-head > div:first-child,
    .disclosure-copy,
    .editor-footer-preview div {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .section-head small,
    .disclosure-copy small,
    .editor-footer-preview span {
      color: var(--secondary-text-color);
      font-weight: 400;
    }
    .section-tools,
    .disclosure-meta,
    .footer-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .section-status {
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--secondary-background-color);
      color: var(--secondary-text-color);
      font-size: 12px;
      font-weight: 500;
    }
    .editor-mode-toggle {
      font-size: 13px;
    }
    .action-editor,
    .advanced {
      border: 0;
      border-radius: 0;
      padding: 22px 0 0;
    }
    .action-editor .chips button.active {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .editor-disclosure {
      margin-top: 0;
      padding: 0;
      border: 0;
      border-top: 1px solid var(--divider-color);
      border-radius: 0;
    }
    .editor-disclosure > summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 0;
      list-style: none;
    }
    .editor-disclosure > summary::-webkit-details-marker {
      display: none;
    }
    .editor-disclosure > summary::marker {
      content: "";
    }
    .disclosure-copy {
      min-width: 0;
    }
    .disclosure-copy strong {
      font-size: 16px;
    }
    .disclosure-copy small {
      font-size: 13px;
    }
    .disclosure-meta ha-icon {
      transition: transform 0.16s ease;
    }
    .editor-disclosure[open] .disclosure-meta ha-icon {
      transform: rotate(180deg);
    }
    .disclosure-body {
      padding: 0 0 22px;
    }
    .disclosure-body > .section-head {
      margin: 0 0 10px;
    }
    .editor-footer {
      position: sticky;
      z-index: 3;
      bottom: 0;
      margin: 0;
      padding: 14px 28px;
      display: flex;
      align-items: center;
      gap: 20px;
      background: var(--card-background-color);
      border-top: 1px solid var(--divider-color);
      box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.12);
    }
    .editor-footer-preview {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 0;
    }
    .editor-footer-preview ha-icon {
      flex: none;
      color: var(--primary-color);
    }
    .editor-footer-preview span {
      font-size: 13px;
      line-height: 1.35;
    }
    .footer-actions {
      flex: none;
    }
    @media (max-width: 700px) {
      ha-card {
        margin: 0;
        padding: 16px;
        min-height: 100vh;
        border-radius: 0;
      }
      .top {
        align-items: flex-start;
        flex-direction: column;
      }
      .create-actions {
        width: 100%;
      }
      .create-actions button {
        flex: 1;
      }
      .top h1 {
        font-size: 24px;
      }
      .next {
        flex-wrap: wrap;
      }
      .next small {
        width: 100%;
        margin-left: 32px;
      }
      .queue-tools {
        flex-direction: column;
      }
      .job {
        grid-template-columns: auto 1fr;
      }
      .row-actions {
        grid-column: 2;
      }
      .row-actions .quiet {
        flex: 1;
      }
      .overlay {
        padding: 0;
      }
      .dialog {
        width: 100%;
        height: 100%;
        max-height: none;
        border-radius: 0;
      }
      .two,
      .detail-summary,
      .timeline {
        grid-template-columns: 1fr;
      }
      .timeline > ha-icon {
        transform: rotate(90deg);
        justify-self: center;
      }
      .creation-kind {
        flex-direction: column;
      }
      dl {
        grid-template-columns: 1fr;
      }
      dd {
        margin-bottom: 8px;
      }
    }
    @media (max-width: 700px) {
      .editor-dialog {
        height: 100%;
        max-height: none;
        border-radius: 0;
      }
      .editor-header {
        padding: 16px;
      }
      .editor-body {
        padding: 0 16px 20px;
      }
      .editor-section > .section-head {
        align-items: flex-start;
        flex-wrap: wrap;
      }
      .section-tools {
        width: 100%;
        justify-content: space-between;
      }
      .editor-disclosure > summary {
        padding: 16px 0;
      }
      .disclosure-meta {
        gap: 6px;
      }
      .editor-footer {
        padding: 12px 16px;
        gap: 10px;
        align-items: stretch;
        flex-direction: column;
      }
      .editor-footer-preview {
        align-items: flex-start;
      }
      .footer-actions {
        justify-content: flex-end;
      }
      .footer-actions button {
        flex: 1;
      }
    }
    .queue-content,
    .job-body,
    .job-head,
    .editor-body {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .top .heading {
      min-width: 0;
    }
    .dialog {
      scroll-padding: 98px 0 120px;
    }
    .dialog input,
    .dialog select,
    .dialog textarea,
    .two > *,
    .delay-row > * {
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
    }
    nav {
      flex-wrap: wrap;
      overflow: visible;
      align-items: stretch;
    }
    nav button {
      min-width: 0;
      justify-content: center;
    }
    @media (max-width: 870px) {
      .top {
        flex-wrap: wrap;
      }
      .heading .app-menu {
        display: inline-flex;
      }
      .dialog {
        scroll-padding-bottom: 180px;
      }
    }
    @media (max-width: 530px) {
      .top .heading {
        gap: 4px;
      }
      .top h1 {
        font-size: 22px;
      }
      .create-actions button {
        min-height: 44px;
      }
      nav {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr)) 36px;
        gap: 2px;
      }
      nav button {
        flex-direction: column;
        padding: 8px 1px;
        gap: 4px;
        font-size: 12px;
      }
      nav button span {
        min-width: 16px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 2px 6px;
      }
      .editor-footer-preview span {
        max-height: 4.2em;
        overflow: auto;
      }
      .dialog .delay-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
      .menu-wrap .menu {
        max-width: calc(100vw - 54px);
        max-height: 50vh;
        overflow: auto;
      }
      .editor-header h2 {
        max-width: calc(100% - 56px);
        font-size: 20px;
      }
      .job .job-head {
        flex-wrap: wrap;
      }
      .dialog input,
      .dialog textarea,
      .dialog select {
        font-size: 16px;
      }
    }
    :host {
      --action-text: color-mix(in srgb, var(--primary-color) 45%, var(--primary-text-color));
      --action-fill: color-mix(in srgb, var(--primary-color) 60%, black);
    }
    button.primary {
      color: white;
      background: var(--action-fill);
      border-color: var(--action-fill);
    }
    nav button.active,
    button.link,
    .segmented .active,
    .chips button.active {
      color: var(--action-text);
    }
    .review,
    button.warning {
      color: color-mix(in srgb, var(--warning-color) 35%, var(--primary-text-color));
    }
    button.danger,
    .status.failed,
    .error,
    .banner {
      color: color-mix(in srgb, var(--error-color) 45%, var(--primary-text-color));
    }
    .dialog .section-status,
    .queue-content .time {
      color: color-mix(in srgb, var(--secondary-text-color) 50%, var(--primary-text-color));
    }
    .dialog ha-selector {
      --mdc-theme-primary: var(--action-text);
      --primary-color: var(--action-text);
    }
    .dialog small,
    .editor-footer-preview span,
    .section-head small,
    .disclosure-copy small {
      color: color-mix(in srgb, var(--secondary-text-color) 70%, var(--primary-text-color));
    }
  `;
R([
  ti({ attribute: !1 })
], D.prototype, "hass", 2);
R([
  L()
], D.prototype, "jobs", 2);
R([
  L()
], D.prototype, "summary", 2);
R([
  L()
], D.prototype, "tab", 2);
R([
  L()
], D.prototype, "selected", 2);
R([
  L()
], D.prototype, "editor", 2);
R([
  L()
], D.prototype, "creationKind", 2);
R([
  L()
], D.prototype, "scheduleMode", 2);
R([
  ti({ type: Boolean })
], D.prototype, "narrow", 2);
R([
  L()
], D.prototype, "nativeReady", 2);
R([
  L()
], D.prototype, "visualActions", 2);
R([
  L()
], D.prototype, "resolutionEntities", 2);
R([
  L()
], D.prototype, "actionYaml", 2);
R([
  L()
], D.prototype, "conditionMode", 2);
R([
  L()
], D.prototype, "visualConditions", 2);
R([
  L()
], D.prototype, "conditionsYaml", 2);
R([
  L()
], D.prototype, "conditionFailure", 2);
R([
  L()
], D.prototype, "overduePolicy", 2);
R([
  L()
], D.prototype, "overdueGraceMinutes", 2);
R([
  L()
], D.prototype, "validUntil", 2);
R([
  L()
], D.prototype, "editTime", 2);
R([
  L()
], D.prototype, "runForTarget", 2);
R([
  L()
], D.prototype, "runForStart", 2);
R([
  L()
], D.prototype, "runForEnd", 2);
R([
  L()
], D.prototype, "runForPairs", 2);
R([
  L()
], D.prototype, "checkingTarget", 2);
R([
  L()
], D.prototype, "targetError", 2);
R([
  L()
], D.prototype, "jobKey", 2);
R([
  L()
], D.prototype, "previewDelay", 2);
R([
  L()
], D.prototype, "previewUnit", 2);
R([
  L()
], D.prototype, "confirmAction", 2);
R([
  L()
], D.prototype, "errorDetails", 2);
R([
  L()
], D.prototype, "menuJobId", 2);
R([
  L()
], D.prototype, "quickDialog", 2);
R([
  L()
], D.prototype, "error", 2);
R([
  L()
], D.prototype, "saving", 2);
R([
  L()
], D.prototype, "queueError", 2);
R([
  L()
], D.prototype, "backgroundError", 2);
R([
  L()
], D.prototype, "recoverable", 2);
R([
  L()
], D.prototype, "operations", 2);
R([
  L()
], D.prototype, "quarantined", 2);
R([
  L()
], D.prototype, "storageHealthy", 2);
R([
  L()
], D.prototype, "defaultConflict", 2);
R([
  L()
], D.prototype, "search", 2);
R([
  L()
], D.prototype, "tagFilter", 2);
R([
  L()
], D.prototype, "editorLoad", 2);
D = R([
  zn("deferred-actions-panel")
], D);
export {
  D as DeferredActionsPanel
};
