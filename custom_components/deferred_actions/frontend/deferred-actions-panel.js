const ei = globalThis, Hi = ei.ShadowRoot && (ei.ShadyCSS === void 0 || ei.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Bi = /* @__PURE__ */ Symbol(), Zi = /* @__PURE__ */ new WeakMap();
let Ht = class {
  constructor(t, n, s) {
    if (this._$cssResult$ = !0, s !== Bi) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = n;
  }
  get styleSheet() {
    let t = this.o;
    const n = this.t;
    if (Hi && t === void 0) {
      const s = n !== void 0 && n.length === 1;
      s && (t = Zi.get(n)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), s && Zi.set(n, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const pn = (i) => new Ht(typeof i == "string" ? i : i + "", void 0, Bi), hn = (i, ...t) => {
  const n = i.length === 1 ? i[0] : t.reduce((s, o, l) => s + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + i[l + 1], i[0]);
  return new Ht(n, i, Bi);
}, fn = (i, t) => {
  if (Hi) i.adoptedStyleSheets = t.map((n) => n instanceof CSSStyleSheet ? n : n.styleSheet);
  else for (const n of t) {
    const s = document.createElement("style"), o = ei.litNonce;
    o !== void 0 && s.setAttribute("nonce", o), s.textContent = n.cssText, i.appendChild(s);
  }
}, Qi = Hi ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((t) => {
  let n = "";
  for (const s of t.cssRules) n += s.cssText;
  return pn(n);
})(i) : i;
const { is: mn, defineProperty: gn, getOwnPropertyDescriptor: yn, getOwnPropertyNames: vn, getOwnPropertySymbols: bn, getPrototypeOf: xn } = Object, ri = globalThis, Xi = ri.trustedTypes, wn = Xi ? Xi.emptyScript : "", _n = ri.reactiveElementPolyfillSupport, Me = (i, t) => i, ti = { toAttribute(i, t) {
  switch (t) {
    case Boolean:
      i = i ? wn : null;
      break;
    case Object:
    case Array:
      i = i == null ? i : JSON.stringify(i);
  }
  return i;
}, fromAttribute(i, t) {
  let n = i;
  switch (t) {
    case Boolean:
      n = i !== null;
      break;
    case Number:
      n = i === null ? null : Number(i);
      break;
    case Object:
    case Array:
      try {
        n = JSON.parse(i);
      } catch {
        n = null;
      }
  }
  return n;
} }, zi = (i, t) => !mn(i, t), et = { attribute: !0, type: String, converter: ti, reflect: !1, useDefault: !1, hasChanged: zi };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), ri.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let ve = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, n = et) {
    if (n.state && (n.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((n = Object.create(n)).wrapped = !0), this.elementProperties.set(t, n), !n.noAccessor) {
      const s = /* @__PURE__ */ Symbol(), o = this.getPropertyDescriptor(t, s, n);
      o !== void 0 && gn(this.prototype, t, o);
    }
  }
  static getPropertyDescriptor(t, n, s) {
    const { get: o, set: l } = yn(this.prototype, t) ?? { get() {
      return this[n];
    }, set(a) {
      this[n] = a;
    } };
    return { get: o, set(a) {
      const p = o?.call(this);
      l?.call(this, a), this.requestUpdate(t, p, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? et;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Me("elementProperties"))) return;
    const t = xn(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Me("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Me("properties"))) {
      const n = this.properties, s = [...vn(n), ...bn(n)];
      for (const o of s) this.createProperty(o, n[o]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const n = litPropertyMetadata.get(t);
      if (n !== void 0) for (const [s, o] of n) this.elementProperties.set(s, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [n, s] of this.elementProperties) {
      const o = this._$Eu(n, s);
      o !== void 0 && this._$Eh.set(o, n);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const n = [];
    if (Array.isArray(t)) {
      const s = new Set(t.flat(1 / 0).reverse());
      for (const o of s) n.unshift(Qi(o));
    } else t !== void 0 && n.push(Qi(t));
    return n;
  }
  static _$Eu(t, n) {
    const s = n.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
  }
  addController(t) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t), this.renderRoot !== void 0 && this.isConnected && t.hostConnected?.();
  }
  removeController(t) {
    this._$EO?.delete(t);
  }
  _$E_() {
    const t = /* @__PURE__ */ new Map(), n = this.constructor.elementProperties;
    for (const s of n.keys()) this.hasOwnProperty(s) && (t.set(s, this[s]), delete this[s]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return fn(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, n, s) {
    this._$AK(t, s);
  }
  _$ET(t, n) {
    const s = this.constructor.elementProperties.get(t), o = this.constructor._$Eu(t, s);
    if (o !== void 0 && s.reflect === !0) {
      const l = (s.converter?.toAttribute !== void 0 ? s.converter : ti).toAttribute(n, s.type);
      this._$Em = t, l == null ? this.removeAttribute(o) : this.setAttribute(o, l), this._$Em = null;
    }
  }
  _$AK(t, n) {
    const s = this.constructor, o = s._$Eh.get(t);
    if (o !== void 0 && this._$Em !== o) {
      const l = s.getPropertyOptions(o), a = typeof l.converter == "function" ? { fromAttribute: l.converter } : l.converter?.fromAttribute !== void 0 ? l.converter : ti;
      this._$Em = o;
      const p = a.fromAttribute(n, l.type);
      this[o] = p ?? this._$Ej?.get(o) ?? p, this._$Em = null;
    }
  }
  requestUpdate(t, n, s, o = !1, l) {
    if (t !== void 0) {
      const a = this.constructor;
      if (o === !1 && (l = this[t]), s ??= a.getPropertyOptions(t), !((s.hasChanged ?? zi)(l, n) || s.useDefault && s.reflect && l === this._$Ej?.get(t) && !this.hasAttribute(a._$Eu(t, s)))) return;
      this.C(t, n, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, n, { useDefault: s, reflect: o, wrapped: l }, a) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, a ?? n ?? this[t]), l !== !0 || a !== void 0) || (this._$AL.has(t) || (this.hasUpdated || s || (n = void 0), this._$AL.set(t, n)), o === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (n) {
      Promise.reject(n);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [o, l] of this._$Ep) this[o] = l;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [o, l] of s) {
        const { wrapped: a } = l, p = this[o];
        a !== !0 || this._$AL.has(o) || p === void 0 || this.C(o, void 0, l, p);
      }
    }
    let t = !1;
    const n = this._$AL;
    try {
      t = this.shouldUpdate(n), t ? (this.willUpdate(n), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(n)) : this._$EM();
    } catch (s) {
      throw t = !1, this._$EM(), s;
    }
    t && this._$AE(n);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((n) => n.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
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
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$Eq &&= this._$Eq.forEach((n) => this._$ET(n, this[n])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
ve.elementStyles = [], ve.shadowRootOptions = { mode: "open" }, ve[Me("elementProperties")] = /* @__PURE__ */ new Map(), ve[Me("finalized")] = /* @__PURE__ */ new Map(), _n?.({ ReactiveElement: ve }), (ri.reactiveElementVersions ??= []).push("2.1.2");
const Ki = globalThis, it = (i) => i, ni = Ki.trustedTypes, tt = ni ? ni.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, Bt = "$lit$", se = `lit$${Math.random().toFixed(9).slice(2)}$`, zt = "?" + se, $n = `<${zt}>`, he = document, Re = () => he.createComment(""), Ie = (i) => i === null || typeof i != "object" && typeof i != "function", ji = Array.isArray, An = (i) => ji(i) || typeof i?.[Symbol.iterator] == "function", gi = `[ \t
\f\r]`, Ee = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, nt = /-->/g, rt = />/g, ce = RegExp(`>|${gi}(?:([^\\s"'>=/]+)(${gi}*=${gi}*(?:[^ \t
\f\r"'\`<>=]|("|')|))|$)`, "g"), ot = /'/g, st = /"/g, Kt = /^(?:script|style|textarea|title)$/i, kn = (i) => (t, ...n) => ({ _$litType$: i, strings: t, values: n }), C = kn(1), be = /* @__PURE__ */ Symbol.for("lit-noChange"), O = /* @__PURE__ */ Symbol.for("lit-nothing"), lt = /* @__PURE__ */ new WeakMap(), pe = he.createTreeWalker(he, 129);
function jt(i, t) {
  if (!ji(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return tt !== void 0 ? tt.createHTML(t) : t;
}
const Sn = (i, t) => {
  const n = i.length - 1, s = [];
  let o, l = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", a = Ee;
  for (let p = 0; p < n; p++) {
    const m = i[p];
    let c, h, y = -1, E = 0;
    for (; E < m.length && (a.lastIndex = E, h = a.exec(m), h !== null); ) E = a.lastIndex, a === Ee ? h[1] === "!--" ? a = nt : h[1] !== void 0 ? a = rt : h[2] !== void 0 ? (Kt.test(h[2]) && (o = RegExp("</" + h[2], "g")), a = ce) : h[3] !== void 0 && (a = ce) : a === ce ? h[0] === ">" ? (a = o ?? Ee, y = -1) : h[1] === void 0 ? y = -2 : (y = a.lastIndex - h[2].length, c = h[1], a = h[3] === void 0 ? ce : h[3] === '"' ? st : ot) : a === st || a === ot ? a = ce : a === nt || a === rt ? a = Ee : (a = ce, o = void 0);
    const I = a === ce && i[p + 1].startsWith("/>") ? " " : "";
    l += a === Ee ? m + $n : y >= 0 ? (s.push(c), m.slice(0, y) + Bt + m.slice(y) + se + I) : m + se + (y === -2 ? p : I);
  }
  return [jt(i, l + (i[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), s];
};
class Le {
  constructor({ strings: t, _$litType$: n }, s) {
    let o;
    this.parts = [];
    let l = 0, a = 0;
    const p = t.length - 1, m = this.parts, [c, h] = Sn(t, n);
    if (this.el = Le.createElement(c, s), pe.currentNode = this.el.content, n === 2 || n === 3) {
      const y = this.el.content.firstChild;
      y.replaceWith(...y.childNodes);
    }
    for (; (o = pe.nextNode()) !== null && m.length < p; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const y of o.getAttributeNames()) if (y.endsWith(Bt)) {
          const E = h[a++], I = o.getAttribute(y).split(se), H = /([.?@])?(.*)/.exec(E);
          m.push({ type: 1, index: l, name: H[2], strings: I, ctor: H[1] === "." ? En : H[1] === "?" ? Tn : H[1] === "@" ? Mn : oi }), o.removeAttribute(y);
        } else y.startsWith(se) && (m.push({ type: 6, index: l }), o.removeAttribute(y));
        if (Kt.test(o.tagName)) {
          const y = o.textContent.split(se), E = y.length - 1;
          if (E > 0) {
            o.textContent = ni ? ni.emptyScript : "";
            for (let I = 0; I < E; I++) o.append(y[I], Re()), pe.nextNode(), m.push({ type: 2, index: ++l });
            o.append(y[E], Re());
          }
        }
      } else if (o.nodeType === 8) if (o.data === zt) m.push({ type: 2, index: l });
      else {
        let y = -1;
        for (; (y = o.data.indexOf(se, y + 1)) !== -1; ) m.push({ type: 7, index: l }), y += se.length - 1;
      }
      l++;
    }
  }
  static createElement(t, n) {
    const s = he.createElement("template");
    return s.innerHTML = t, s;
  }
}
function xe(i, t, n = i, s) {
  if (t === be) return t;
  let o = s !== void 0 ? n._$Co?.[s] : n._$Cl;
  const l = Ie(t) ? void 0 : t._$litDirective$;
  return o?.constructor !== l && (o?._$AO?.(!1), l === void 0 ? o = void 0 : (o = new l(i), o._$AT(i, n, s)), s !== void 0 ? (n._$Co ??= [])[s] = o : n._$Cl = o), o !== void 0 && (t = xe(i, o._$AS(i, t.values), o, s)), t;
}
class Cn {
  constructor(t, n) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = n;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: n }, parts: s } = this._$AD, o = (t?.creationScope ?? he).importNode(n, !0);
    pe.currentNode = o;
    let l = pe.nextNode(), a = 0, p = 0, m = s[0];
    for (; m !== void 0; ) {
      if (a === m.index) {
        let c;
        m.type === 2 ? c = new Ne(l, l.nextSibling, this, t) : m.type === 1 ? c = new m.ctor(l, m.name, m.strings, this, t) : m.type === 6 && (c = new On(l, this, t)), this._$AV.push(c), m = s[++p];
      }
      a !== m?.index && (l = pe.nextNode(), a++);
    }
    return pe.currentNode = he, o;
  }
  p(t) {
    let n = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(t, s, n), n += s.strings.length - 2) : s._$AI(t[n])), n++;
  }
}
class Ne {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, n, s, o) {
    this.type = 2, this._$AH = O, this._$AN = void 0, this._$AA = t, this._$AB = n, this._$AM = s, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const n = this._$AM;
    return n !== void 0 && t?.nodeType === 11 && (t = n.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, n = this) {
    t = xe(this, t, n), Ie(t) ? t === O || t == null || t === "" ? (this._$AH !== O && this._$AR(), this._$AH = O) : t !== this._$AH && t !== be && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : An(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== O && Ie(this._$AH) ? this._$AA.nextSibling.data = t : this.T(he.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: n, _$litType$: s } = t, o = typeof s == "number" ? this._$AC(t) : (s.el === void 0 && (s.el = Le.createElement(jt(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === o) this._$AH.p(n);
    else {
      const l = new Cn(o, this), a = l.u(this.options);
      l.p(n), this.T(a), this._$AH = l;
    }
  }
  _$AC(t) {
    let n = lt.get(t.strings);
    return n === void 0 && lt.set(t.strings, n = new Le(t)), n;
  }
  k(t) {
    ji(this._$AH) || (this._$AH = [], this._$AR());
    const n = this._$AH;
    let s, o = 0;
    for (const l of t) o === n.length ? n.push(s = new Ne(this.O(Re()), this.O(Re()), this, this.options)) : s = n[o], s._$AI(l), o++;
    o < n.length && (this._$AR(s && s._$AB.nextSibling, o), n.length = o);
  }
  _$AR(t = this._$AA.nextSibling, n) {
    for (this._$AP?.(!1, !0, n); t !== this._$AB; ) {
      const s = it(t).nextSibling;
      it(t).remove(), t = s;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class oi {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, n, s, o, l) {
    this.type = 1, this._$AH = O, this._$AN = void 0, this.element = t, this.name = n, this._$AM = o, this.options = l, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = O;
  }
  _$AI(t, n = this, s, o) {
    const l = this.strings;
    let a = !1;
    if (l === void 0) t = xe(this, t, n, 0), a = !Ie(t) || t !== this._$AH && t !== be, a && (this._$AH = t);
    else {
      const p = t;
      let m, c;
      for (t = l[0], m = 0; m < l.length - 1; m++) c = xe(this, p[s + m], n, m), c === be && (c = this._$AH[m]), a ||= !Ie(c) || c !== this._$AH[m], c === O ? t = O : t !== O && (t += (c ?? "") + l[m + 1]), this._$AH[m] = c;
    }
    a && !o && this.j(t);
  }
  j(t) {
    t === O ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class En extends oi {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === O ? void 0 : t;
  }
}
class Tn extends oi {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== O);
  }
}
class Mn extends oi {
  constructor(t, n, s, o, l) {
    super(t, n, s, o, l), this.type = 5;
  }
  _$AI(t, n = this) {
    if ((t = xe(this, t, n, 0) ?? O) === be) return;
    const s = this._$AH, o = t === O && s !== O || t.capture !== s.capture || t.once !== s.once || t.passive !== s.passive, l = t !== O && (s === O || o);
    o && this.element.removeEventListener(this.name, this, s), l && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class On {
  constructor(t, n, s) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = n, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    xe(this, t);
  }
}
const Rn = Ki.litHtmlPolyfillSupport;
Rn?.(Le, Ne), (Ki.litHtmlVersions ??= []).push("3.3.3");
const In = (i, t, n) => {
  const s = n?.renderBefore ?? t;
  let o = s._$litPart$;
  if (o === void 0) {
    const l = n?.renderBefore ?? null;
    s._$litPart$ = o = new Ne(t.insertBefore(Re(), l), l, void 0, n ?? {});
  }
  return o._$AI(i), o;
};
const Gi = globalThis;
class Oe extends ve {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const n = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = In(n, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return be;
  }
}
Oe._$litElement$ = !0, Oe.finalized = !0, Gi.litElementHydrateSupport?.({ LitElement: Oe });
const Ln = Gi.litElementPolyfillSupport;
Ln?.({ LitElement: Oe });
(Gi.litElementVersions ??= []).push("4.2.2");
const Nn = (i) => (t, n) => {
  n !== void 0 ? n.addInitializer(() => {
    customElements.define(i, t);
  }) : customElements.define(i, t);
};
const Dn = { attribute: !0, type: String, converter: ti, reflect: !1, hasChanged: zi }, Fn = (i = Dn, t, n) => {
  const { kind: s, metadata: o } = n;
  let l = globalThis.litPropertyMetadata.get(o);
  if (l === void 0 && globalThis.litPropertyMetadata.set(o, l = /* @__PURE__ */ new Map()), s === "setter" && ((i = Object.create(i)).wrapped = !0), l.set(n.name, i), s === "accessor") {
    const { name: a } = n;
    return { set(p) {
      const m = t.get.call(this);
      t.set.call(this, p), this.requestUpdate(a, m, i, !0, p);
    }, init(p) {
      return p !== void 0 && this.C(a, void 0, i, p), p;
    } };
  }
  if (s === "setter") {
    const { name: a } = n;
    return function(p) {
      const m = this[a];
      t.call(this, p), this.requestUpdate(a, m, i, !0, p);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function Ji(i) {
  return (t, n) => typeof n == "object" ? Fn(i, t, n) : ((s, o, l) => {
    const a = o.hasOwnProperty(l);
    return o.constructor.createProperty(l, s), a ? Object.getOwnPropertyDescriptor(o, l) : void 0;
  })(i, t, n);
}
function F(i) {
  return Ji({ ...i, state: !0, attribute: !1 });
}
const si = (i, t, n = {}) => i.callWS({ type: `deferred_actions/${t}`, data: n }), Pn = (i) => si(i, "list", { limit: null }), Un = (i, t) => si(i, "create", t), qn = (i, t) => i.callService("deferred_actions", "run_for", t, void 0, !0, !0), Yn = (i, t) => si(i, "update", t), Hn = (i, t, n, s = {}) => si(i, t, { job_id: n, ...s }), Bn = (i, t) => i.connection.subscribeMessage(t, { type: "deferred_actions/subscribe" });
function zn(i) {
  return i && i.__esModule && Object.prototype.hasOwnProperty.call(i, "default") ? i.default : i;
}
var z = {}, Ze = {}, re = {}, at;
function De() {
  if (at) return re;
  at = 1;
  function i(a) {
    return typeof a > "u" || a === null;
  }
  function t(a) {
    return typeof a == "object" && a !== null;
  }
  function n(a) {
    return Array.isArray(a) ? a : i(a) ? [] : [a];
  }
  function s(a, p) {
    if (p) {
      const m = Object.keys(p);
      for (let c = 0, h = m.length; c < h; c += 1) {
        const y = m[c];
        a[y] = p[y];
      }
    }
    return a;
  }
  function o(a, p) {
    let m = "";
    for (let c = 0; c < p; c += 1)
      m += a;
    return m;
  }
  function l(a) {
    return a === 0 && Number.NEGATIVE_INFINITY === 1 / a;
  }
  return re.isNothing = i, re.isObject = t, re.toArray = n, re.repeat = o, re.isNegativeZero = l, re.extend = s, re;
}
var yi, ct;
function Fe() {
  if (ct) return yi;
  ct = 1;
  function i(n, s) {
    let o = "";
    const l = n.reason || "(unknown reason)";
    return n.mark ? (n.mark.name && (o += 'in "' + n.mark.name + '" '), o += "(" + (n.mark.line + 1) + ":" + (n.mark.column + 1) + ")", !s && n.mark.snippet && (o += `

` + n.mark.snippet), l + " " + o) : l;
  }
  function t(n, s) {
    Error.call(this), this.name = "YAMLException", this.reason = n, this.mark = s, this.message = i(this, !1), Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = new Error().stack || "";
  }
  return t.prototype = Object.create(Error.prototype), t.prototype.constructor = t, t.prototype.toString = function(s) {
    return this.name + ": " + i(this, s);
  }, yi = t, yi;
}
var vi, ut;
function Kn() {
  if (ut) return vi;
  ut = 1;
  const i = De();
  function t(o, l, a, p, m) {
    let c = "", h = "";
    const y = Math.floor(m / 2) - 1;
    return p - l > y && (c = " ... ", l = p - y + c.length), a - p > y && (h = " ...", a = p + y - h.length), {
      str: c + o.slice(l, a).replace(/\t/g, "→") + h,
      pos: p - l + c.length
      // relative position
    };
  }
  function n(o, l) {
    return i.repeat(" ", l - o.length) + o;
  }
  function s(o, l) {
    if (l = Object.create(l || null), !o.buffer) return null;
    l.maxLength || (l.maxLength = 79), typeof l.indent != "number" && (l.indent = 1), typeof l.linesBefore != "number" && (l.linesBefore = 3), typeof l.linesAfter != "number" && (l.linesAfter = 2);
    const a = /\r?\n|\r|\0/g, p = [0], m = [];
    let c, h = -1;
    for (; c = a.exec(o.buffer); )
      m.push(c.index), p.push(c.index + c[0].length), o.position <= c.index && h < 0 && (h = p.length - 2);
    h < 0 && (h = p.length - 1);
    let y = "";
    const E = Math.min(o.line + l.linesAfter, m.length).toString().length, I = l.maxLength - (l.indent + E + 3);
    for (let U = 1; U <= l.linesBefore && !(h - U < 0); U++) {
      const W = t(
        o.buffer,
        p[h - U],
        m[h - U],
        o.position - (p[h] - p[h - U]),
        I
      );
      y = i.repeat(" ", l.indent) + n((o.line - U + 1).toString(), E) + " | " + W.str + `
` + y;
    }
    const H = t(o.buffer, p[h], m[h], o.position, I);
    y += i.repeat(" ", l.indent) + n((o.line + 1).toString(), E) + " | " + H.str + `
`, y += i.repeat("-", l.indent + E + 3 + H.pos) + `^
`;
    for (let U = 1; U <= l.linesAfter && !(h + U >= m.length); U++) {
      const W = t(
        o.buffer,
        p[h + U],
        m[h + U],
        o.position - (p[h] - p[h + U]),
        I
      );
      y += i.repeat(" ", l.indent) + n((o.line + U + 1).toString(), E) + " | " + W.str + `
`;
    }
    return y.replace(/\n$/, "");
  }
  return vi = s, vi;
}
var bi, dt;
function K() {
  if (dt) return bi;
  dt = 1;
  const i = Fe(), t = [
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
  function s(l) {
    const a = {};
    return l !== null && Object.keys(l).forEach(function(p) {
      l[p].forEach(function(m) {
        a[String(m)] = p;
      });
    }), a;
  }
  function o(l, a) {
    if (a = a || {}, Object.keys(a).forEach(function(p) {
      if (t.indexOf(p) === -1)
        throw new i('Unknown option "' + p + '" is met in definition of "' + l + '" YAML type.');
    }), this.options = a, this.tag = l, this.kind = a.kind || null, this.resolve = a.resolve || function() {
      return !0;
    }, this.construct = a.construct || function(p) {
      return p;
    }, this.instanceOf = a.instanceOf || null, this.predicate = a.predicate || null, this.represent = a.represent || null, this.representName = a.representName || null, this.defaultStyle = a.defaultStyle || null, this.multi = a.multi || !1, this.styleAliases = s(a.styleAliases || null), n.indexOf(this.kind) === -1)
      throw new i('Unknown kind "' + this.kind + '" is specified for "' + l + '" YAML type.');
  }
  return bi = o, bi;
}
var xi, pt;
function Gt() {
  if (pt) return xi;
  pt = 1;
  const i = Fe(), t = K();
  function n(l, a) {
    const p = [];
    return l[a].forEach(function(m) {
      let c = p.length;
      p.forEach(function(h, y) {
        h.tag === m.tag && h.kind === m.kind && h.multi === m.multi && (c = y);
      }), p[c] = m;
    }), p;
  }
  function s() {
    const l = {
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
    function a(p) {
      p.multi ? (l.multi[p.kind].push(p), l.multi.fallback.push(p)) : l[p.kind][p.tag] = l.fallback[p.tag] = p;
    }
    for (let p = 0, m = arguments.length; p < m; p += 1)
      arguments[p].forEach(a);
    return l;
  }
  function o(l) {
    return this.extend(l);
  }
  return o.prototype.extend = function(a) {
    let p = [], m = [];
    if (a instanceof t)
      m.push(a);
    else if (Array.isArray(a))
      m = m.concat(a);
    else if (a && (Array.isArray(a.implicit) || Array.isArray(a.explicit)))
      a.implicit && (p = p.concat(a.implicit)), a.explicit && (m = m.concat(a.explicit));
    else
      throw new i("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    p.forEach(function(h) {
      if (!(h instanceof t))
        throw new i("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      if (h.loadKind && h.loadKind !== "scalar")
        throw new i("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
      if (h.multi)
        throw new i("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
    }), m.forEach(function(h) {
      if (!(h instanceof t))
        throw new i("Specified list of YAML types (or a single Type object) contains a non-Type object.");
    });
    const c = Object.create(o.prototype);
    return c.implicit = (this.implicit || []).concat(p), c.explicit = (this.explicit || []).concat(m), c.compiledImplicit = n(c, "implicit"), c.compiledExplicit = n(c, "explicit"), c.compiledTypeMap = s(c.compiledImplicit, c.compiledExplicit), c;
  }, xi = o, xi;
}
var wi, ht;
function Jt() {
  if (ht) return wi;
  ht = 1;
  const i = K();
  return wi = new i("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(t) {
      return t !== null ? t : "";
    }
  }), wi;
}
var _i, ft;
function Wt() {
  if (ft) return _i;
  ft = 1;
  const i = K();
  return _i = new i("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(t) {
      return t !== null ? t : [];
    }
  }), _i;
}
var $i, mt;
function Vt() {
  if (mt) return $i;
  mt = 1;
  const i = K();
  return $i = new i("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(t) {
      return t !== null ? t : {};
    }
  }), $i;
}
var Ai, gt;
function Zt() {
  if (gt) return Ai;
  gt = 1;
  const i = Gt();
  return Ai = new i({
    explicit: [
      Jt(),
      Wt(),
      Vt()
    ]
  }), Ai;
}
var ki, yt;
function Qt() {
  if (yt) return ki;
  yt = 1;
  const i = K();
  function t(o) {
    if (o === null) return !0;
    const l = o.length;
    return l === 1 && o === "~" || l === 4 && (o === "null" || o === "Null" || o === "NULL");
  }
  function n() {
    return null;
  }
  function s(o) {
    return o === null;
  }
  return ki = new i("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: t,
    construct: n,
    predicate: s,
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
  }), ki;
}
var Si, vt;
function Xt() {
  if (vt) return Si;
  vt = 1;
  const i = K();
  function t(o) {
    if (o === null) return !1;
    const l = o.length;
    return l === 4 && (o === "true" || o === "True" || o === "TRUE") || l === 5 && (o === "false" || o === "False" || o === "FALSE");
  }
  function n(o) {
    return o === "true" || o === "True" || o === "TRUE";
  }
  function s(o) {
    return Object.prototype.toString.call(o) === "[object Boolean]";
  }
  return Si = new i("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: t,
    construct: n,
    predicate: s,
    represent: {
      lowercase: function(o) {
        return o ? "true" : "false";
      },
      uppercase: function(o) {
        return o ? "TRUE" : "FALSE";
      },
      camelcase: function(o) {
        return o ? "True" : "False";
      }
    },
    defaultStyle: "lowercase"
  }), Si;
}
var Ci, bt;
function en() {
  if (bt) return Ci;
  bt = 1;
  const i = De(), t = K();
  function n(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function s(c) {
    return c >= 48 && c <= 55;
  }
  function o(c) {
    return c >= 48 && c <= 57;
  }
  function l(c) {
    if (c === null) return !1;
    const h = c.length;
    let y = 0, E = !1;
    if (!h) return !1;
    let I = c[y];
    if ((I === "-" || I === "+") && (I = c[++y]), I === "0") {
      if (y + 1 === h) return !0;
      if (I = c[++y], I === "b") {
        for (y++; y < h; y++) {
          if (I = c[y], I !== "0" && I !== "1") return !1;
          E = !0;
        }
        return E && isFinite(a(c));
      }
      if (I === "x") {
        for (y++; y < h; y++) {
          if (!n(c.charCodeAt(y))) return !1;
          E = !0;
        }
        return E && isFinite(a(c));
      }
      if (I === "o") {
        for (y++; y < h; y++) {
          if (!s(c.charCodeAt(y))) return !1;
          E = !0;
        }
        return E && isFinite(a(c));
      }
    }
    for (; y < h; y++) {
      if (!o(c.charCodeAt(y)))
        return !1;
      E = !0;
    }
    return E ? isFinite(a(c)) : !1;
  }
  function a(c) {
    let h = c, y = 1, E = h[0];
    if ((E === "-" || E === "+") && (E === "-" && (y = -1), h = h.slice(1), E = h[0]), h === "0") return 0;
    if (E === "0") {
      if (h[1] === "b") return y * parseInt(h.slice(2), 2);
      if (h[1] === "x") return y * parseInt(h.slice(2), 16);
      if (h[1] === "o") return y * parseInt(h.slice(2), 8);
    }
    return y * parseInt(h, 10);
  }
  function p(c) {
    return a(c);
  }
  function m(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && c % 1 === 0 && !i.isNegativeZero(c);
  }
  return Ci = new t("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: l,
    construct: p,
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
  }), Ci;
}
var Ei, xt;
function tn() {
  if (xt) return Ei;
  xt = 1;
  const i = De(), t = K(), n = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  ), s = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function o(c) {
    return c === null || !n.test(c) ? !1 : isFinite(parseFloat(c, 10)) ? !0 : s.test(c);
  }
  function l(c) {
    let h = c.toLowerCase();
    const y = h[0] === "-" ? -1 : 1;
    return "+-".indexOf(h[0]) >= 0 && (h = h.slice(1)), h === ".inf" ? y === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY : h === ".nan" ? NaN : y * parseFloat(h, 10);
  }
  const a = /^[-+]?[0-9]+e/;
  function p(c, h) {
    if (isNaN(c))
      switch (h) {
        case "lowercase":
          return ".nan";
        case "uppercase":
          return ".NAN";
        case "camelcase":
          return ".NaN";
      }
    else if (Number.POSITIVE_INFINITY === c)
      switch (h) {
        case "lowercase":
          return ".inf";
        case "uppercase":
          return ".INF";
        case "camelcase":
          return ".Inf";
      }
    else if (Number.NEGATIVE_INFINITY === c)
      switch (h) {
        case "lowercase":
          return "-.inf";
        case "uppercase":
          return "-.INF";
        case "camelcase":
          return "-.Inf";
      }
    else if (i.isNegativeZero(c))
      return "-0.0";
    const y = c.toString(10);
    return a.test(y) ? y.replace("e", ".e") : y;
  }
  function m(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && (c % 1 !== 0 || i.isNegativeZero(c));
  }
  return Ei = new t("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: o,
    construct: l,
    predicate: m,
    represent: p,
    defaultStyle: "lowercase"
  }), Ei;
}
var Ti, wt;
function nn() {
  return wt || (wt = 1, Ti = Zt().extend({
    implicit: [
      Qt(),
      Xt(),
      en(),
      tn()
    ]
  })), Ti;
}
var Mi, _t;
function rn() {
  return _t || (_t = 1, Mi = nn()), Mi;
}
var Oi, $t;
function on() {
  if ($t) return Oi;
  $t = 1;
  const i = K(), t = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  ), n = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function s(a) {
    return a === null ? !1 : t.exec(a) !== null || n.exec(a) !== null;
  }
  function o(a) {
    let p = 0, m = null, c = t.exec(a);
    if (c === null && (c = n.exec(a)), c === null) throw new Error("Date resolve error");
    const h = +c[1], y = +c[2] - 1, E = +c[3];
    if (!c[4])
      return new Date(Date.UTC(h, y, E));
    const I = +c[4], H = +c[5], U = +c[6];
    if (c[7]) {
      for (p = c[7].slice(0, 3); p.length < 3; )
        p += "0";
      p = +p;
    }
    if (c[9]) {
      const le = +c[10], j = +(c[11] || 0);
      m = (le * 60 + j) * 6e4, c[9] === "-" && (m = -m);
    }
    const W = new Date(Date.UTC(h, y, E, I, H, U, p));
    return m && W.setTime(W.getTime() - m), W;
  }
  function l(a) {
    return a.toISOString();
  }
  return Oi = new i("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: s,
    construct: o,
    instanceOf: Date,
    represent: l
  }), Oi;
}
var Ri, At;
function sn() {
  if (At) return Ri;
  At = 1;
  const i = K();
  function t(n) {
    return n === "<<" || n === null;
  }
  return Ri = new i("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: t
  }), Ri;
}
var Ii, kt;
function ln() {
  if (kt) return Ii;
  kt = 1;
  const i = K(), t = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=
\r`;
  function n(a) {
    if (a === null) return !1;
    let p = 0;
    const m = a.length, c = t;
    for (let h = 0; h < m; h++) {
      const y = c.indexOf(a.charAt(h));
      if (!(y > 64)) {
        if (y < 0) return !1;
        p += 6;
      }
    }
    return p % 8 === 0;
  }
  function s(a) {
    const p = a.replace(/[\r\n=]/g, ""), m = p.length, c = t;
    let h = 0;
    const y = [];
    for (let I = 0; I < m; I++)
      I % 4 === 0 && I && (y.push(h >> 16 & 255), y.push(h >> 8 & 255), y.push(h & 255)), h = h << 6 | c.indexOf(p.charAt(I));
    const E = m % 4 * 6;
    return E === 0 ? (y.push(h >> 16 & 255), y.push(h >> 8 & 255), y.push(h & 255)) : E === 18 ? (y.push(h >> 10 & 255), y.push(h >> 2 & 255)) : E === 12 && y.push(h >> 4 & 255), new Uint8Array(y);
  }
  function o(a) {
    let p = "", m = 0;
    const c = a.length, h = t;
    for (let E = 0; E < c; E++)
      E % 3 === 0 && E && (p += h[m >> 18 & 63], p += h[m >> 12 & 63], p += h[m >> 6 & 63], p += h[m & 63]), m = (m << 8) + a[E];
    const y = c % 3;
    return y === 0 ? (p += h[m >> 18 & 63], p += h[m >> 12 & 63], p += h[m >> 6 & 63], p += h[m & 63]) : y === 2 ? (p += h[m >> 10 & 63], p += h[m >> 4 & 63], p += h[m << 2 & 63], p += h[64]) : y === 1 && (p += h[m >> 2 & 63], p += h[m << 4 & 63], p += h[64], p += h[64]), p;
  }
  function l(a) {
    return Object.prototype.toString.call(a) === "[object Uint8Array]";
  }
  return Ii = new i("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: n,
    construct: s,
    predicate: l,
    represent: o
  }), Ii;
}
var Li, St;
function an() {
  if (St) return Li;
  St = 1;
  const i = K(), t = Object.prototype.hasOwnProperty, n = Object.prototype.toString;
  function s(l) {
    if (l === null) return !0;
    const a = {}, p = l;
    for (let m = 0, c = p.length; m < c; m += 1) {
      const h = p[m];
      let y = !1;
      if (n.call(h) !== "[object Object]") return !1;
      let E;
      for (E in h)
        if (t.call(h, E))
          if (!y) y = !0;
          else return !1;
      if (!y || t.call(a, E)) return !1;
      Object.defineProperty(a, E, { value: !0 });
    }
    return !0;
  }
  function o(l) {
    return l !== null ? l : [];
  }
  return Li = new i("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: s,
    construct: o
  }), Li;
}
var Ni, Ct;
function cn() {
  if (Ct) return Ni;
  Ct = 1;
  const i = K(), t = Object.prototype.toString;
  function n(o) {
    if (o === null) return !0;
    const l = o, a = new Array(l.length);
    for (let p = 0, m = l.length; p < m; p += 1) {
      const c = l[p];
      if (t.call(c) !== "[object Object]") return !1;
      const h = Object.keys(c);
      if (h.length !== 1) return !1;
      a[p] = [h[0], c[h[0]]];
    }
    return !0;
  }
  function s(o) {
    if (o === null) return [];
    const l = o, a = new Array(l.length);
    for (let p = 0, m = l.length; p < m; p += 1) {
      const c = l[p], h = Object.keys(c);
      a[p] = [h[0], c[h[0]]];
    }
    return a;
  }
  return Ni = new i("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: n,
    construct: s
  }), Ni;
}
var Di, Et;
function un() {
  if (Et) return Di;
  Et = 1;
  const i = K(), t = Object.prototype.hasOwnProperty;
  function n(o) {
    if (o === null) return !0;
    const l = o;
    for (const a in l)
      if (t.call(l, a) && l[a] !== null)
        return !1;
    return !0;
  }
  function s(o) {
    return o !== null ? o : {};
  }
  return Di = new i("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: n,
    construct: s
  }), Di;
}
var Fi, Tt;
function Wi() {
  return Tt || (Tt = 1, Fi = rn().extend({
    implicit: [
      on(),
      sn()
    ],
    explicit: [
      ln(),
      an(),
      cn(),
      un()
    ]
  })), Fi;
}
var Mt;
function jn() {
  if (Mt) return Ze;
  Mt = 1;
  const i = De(), t = Fe(), n = Kn(), s = Wi(), o = Object.prototype.hasOwnProperty, l = 1, a = 2, p = 3, m = 4, c = 1, h = 2, y = 3, E = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, I = /[\x85\u2028\u2029]/, H = /[,\[\]{}]/, U = /^(?:!|!!|![0-9A-Za-z-]+!)$/, W = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function le(e) {
    return Object.prototype.toString.call(e);
  }
  function j(e) {
    return e === 10 || e === 13;
  }
  function G(e) {
    return e === 9 || e === 32;
  }
  function B(e) {
    return e === 9 || e === 32 || e === 10 || e === 13;
  }
  function te(e) {
    return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
  }
  function li(e) {
    if (e >= 48 && e <= 57)
      return e - 48;
    const u = e | 32;
    return u >= 97 && u <= 102 ? u - 97 + 10 : -1;
  }
  function ai(e) {
    return e === 120 ? 2 : e === 117 ? 4 : e === 85 ? 8 : 0;
  }
  function Pe(e) {
    return e >= 48 && e <= 57 ? e - 48 : -1;
  }
  function we(e) {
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
  function ci(e) {
    return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode(
      (e - 65536 >> 10) + 55296,
      (e - 65536 & 1023) + 56320
    );
  }
  function _e(e, u, g) {
    u === "__proto__" ? Object.defineProperty(e, u, {
      configurable: !0,
      enumerable: !0,
      writable: !0,
      value: g
    }) : e[u] = g;
  }
  const Ue = new Array(256), $e = new Array(256);
  for (let e = 0; e < 256; e++)
    Ue[e] = we(e) ? 1 : 0, $e[e] = we(e);
  function Y(e, u) {
    this.input = e, this.filename = u.filename || null, this.schema = u.schema || s, this.onWarning = u.onWarning || null, this.legacy = u.legacy || !1, this.json = u.json || !1, this.listener = u.listener || null, this.maxDepth = typeof u.maxDepth == "number" ? u.maxDepth : 100, this.maxTotalMergeKeys = typeof u.maxTotalMergeKeys == "number" ? u.maxTotalMergeKeys : 1e4, this.implicitTypes = this.schema.compiledImplicit, this.typeMap = this.schema.compiledTypeMap, this.length = e.length, this.position = 0, this.line = 0, this.lineStart = 0, this.lineIndent = 0, this.depth = 0, this.totalMergeKeys = 0, this.firstTabInLine = -1, this.documents = [], this.anchorMapTransactions = [];
  }
  function qe(e, u) {
    const g = {
      name: e.filename,
      buffer: e.input.slice(0, -1),
      // omit trailing \0
      position: e.position,
      line: e.line,
      column: e.position - e.lineStart
    };
    return g.snippet = n(g), new t(u, g);
  }
  function T(e, u) {
    throw qe(e, u);
  }
  function fe(e, u) {
    e.onWarning && e.onWarning.call(null, qe(e, u));
  }
  function V(e, u, g) {
    const x = e.anchorMapTransactions;
    if (x.length !== 0) {
      const f = x[x.length - 1];
      o.call(f, u) || (f[u] = {
        existed: o.call(e.anchorMap, u),
        value: e.anchorMap[u]
      });
    }
    e.anchorMap[u] = g;
  }
  function ui(e) {
    e.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function ae(e) {
    const u = e.anchorMapTransactions.pop(), g = e.anchorMapTransactions;
    if (g.length === 0) return;
    const x = g[g.length - 1], f = Object.keys(u);
    for (let A = 0, r = f.length; A < r; A += 1) {
      const d = f[A];
      o.call(x, d) || (x[d] = u[d]);
    }
  }
  function di(e) {
    const u = e.anchorMapTransactions.pop(), g = Object.keys(u);
    for (let x = g.length - 1; x >= 0; x -= 1) {
      const f = u[g[x]];
      f.existed ? e.anchorMap[g[x]] = f.value : delete e.anchorMap[g[x]];
    }
  }
  function Ae(e) {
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
  function me(e, u) {
    e.position = u.position, e.line = u.line, e.lineStart = u.lineStart, e.lineIndent = u.lineIndent, e.firstTabInLine = u.firstTabInLine, e.tag = u.tag, e.anchor = u.anchor, e.kind = u.kind, e.result = u.result;
  }
  const Ye = {
    YAML: function(u, g, x) {
      u.version !== null && T(u, "duplication of %YAML directive"), x.length !== 1 && T(u, "YAML directive accepts exactly one argument");
      const f = /^([0-9]+)\.([0-9]+)$/.exec(x[0]);
      f === null && T(u, "ill-formed argument of the YAML directive");
      const A = parseInt(f[1], 10), r = parseInt(f[2], 10);
      A !== 1 && T(u, "unacceptable YAML version of the document"), u.version = x[0], u.checkLineBreaks = r < 2, r !== 1 && r !== 2 && fe(u, "unsupported YAML version of the document");
    },
    TAG: function(u, g, x) {
      let f;
      x.length !== 2 && T(u, "TAG directive accepts exactly two arguments");
      const A = x[0];
      f = x[1], U.test(A) || T(u, "ill-formed tag handle (first argument) of the TAG directive"), o.call(u.tagMap, A) && T(u, 'there is a previously declared suffix for "' + A + '" tag handle'), W.test(f) || T(u, "ill-formed tag prefix (second argument) of the TAG directive");
      try {
        f = decodeURIComponent(f);
      } catch {
        T(u, "tag prefix is malformed: " + f);
      }
      u.tagMap[A] = f;
    }
  };
  function J(e, u, g, x) {
    if (u < g) {
      const f = e.input.slice(u, g);
      if (x)
        for (let A = 0, r = f.length; A < r; A += 1) {
          const d = f.charCodeAt(A);
          d === 9 || d >= 32 && d <= 1114111 || T(e, "expected valid JSON character");
        }
      else E.test(f) && T(e, "the stream contains non-printable characters");
      e.result += f;
    }
  }
  function ne(e, u, g, x) {
    i.isObject(g) || T(e, "cannot merge mappings; the provided source object is unacceptable");
    const f = Object.keys(g);
    for (let A = 0, r = f.length; A < r; A += 1) {
      const d = f[A];
      e.maxTotalMergeKeys !== -1 && ++e.totalMergeKeys > e.maxTotalMergeKeys && T(e, "merge keys exceeded maxTotalMergeKeys (" + e.maxTotalMergeKeys + ")"), o.call(u, d) || (_e(u, d, g[d]), x[d] = !0);
    }
  }
  function Z(e, u, g, x, f, A, r, d, _) {
    if (Array.isArray(f)) {
      f = Array.prototype.slice.call(f);
      for (let v = 0, b = f.length; v < b; v += 1)
        Array.isArray(f[v]) && T(e, "nested arrays are not supported inside keys"), typeof f == "object" && le(f[v]) === "[object Object]" && (f[v] = "[object Object]");
    }
    if (typeof f == "object" && le(f) === "[object Object]" && (f = "[object Object]"), f = String(f), u === null && (u = {}), x === "tag:yaml.org,2002:merge")
      if (Array.isArray(A))
        for (let v = 0, b = A.length; v < b; v += 1)
          ne(e, u, A[v], g);
      else
        ne(e, u, A, g);
    else
      !e.json && !o.call(g, f) && o.call(u, f) && (e.line = r || e.line, e.lineStart = d || e.lineStart, e.position = _ || e.position, T(e, "duplicated mapping key")), _e(u, f, A), delete g[f];
    return u;
  }
  function ge(e) {
    const u = e.input.charCodeAt(e.position);
    u === 10 ? e.position++ : u === 13 ? (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++) : T(e, "a line break is expected"), e.line += 1, e.lineStart = e.position, e.firstTabInLine = -1;
  }
  function q(e, u, g) {
    let x = 0, f = e.input.charCodeAt(e.position);
    for (; f !== 0; ) {
      for (; G(f); )
        f === 9 && e.firstTabInLine === -1 && (e.firstTabInLine = e.position), f = e.input.charCodeAt(++e.position);
      if (u && f === 35)
        do
          f = e.input.charCodeAt(++e.position);
        while (f !== 10 && f !== 13 && f !== 0);
      if (j(f))
        for (ge(e), f = e.input.charCodeAt(e.position), x++, e.lineIndent = 0; f === 32; )
          e.lineIndent++, f = e.input.charCodeAt(++e.position);
      else
        break;
    }
    return g !== -1 && x !== 0 && e.lineIndent < g && fe(e, "deficient indentation"), x;
  }
  function ye(e) {
    let u = e.position, g = e.input.charCodeAt(u);
    return !!((g === 45 || g === 46) && g === e.input.charCodeAt(u + 1) && g === e.input.charCodeAt(u + 2) && (u += 3, g = e.input.charCodeAt(u), g === 0 || B(g)));
  }
  function Q(e, u) {
    u === 1 ? e.result += " " : u > 1 && (e.result += i.repeat(`
`, u - 1));
  }
  function He(e, u, g) {
    let x, f, A, r, d, _;
    const v = e.kind, b = e.result;
    let $ = e.input.charCodeAt(e.position);
    if (B($) || te($) || $ === 35 || $ === 38 || $ === 42 || $ === 33 || $ === 124 || $ === 62 || $ === 39 || $ === 34 || $ === 37 || $ === 64 || $ === 96)
      return !1;
    if ($ === 63 || $ === 45) {
      const w = e.input.charCodeAt(e.position + 1);
      if (B(w) || g && te(w))
        return !1;
    }
    for (e.kind = "scalar", e.result = "", x = f = e.position, A = !1; $ !== 0; ) {
      if ($ === 58) {
        const w = e.input.charCodeAt(e.position + 1);
        if (B(w) || g && te(w))
          break;
      } else if ($ === 35) {
        const w = e.input.charCodeAt(e.position - 1);
        if (B(w))
          break;
      } else {
        if (e.position === e.lineStart && ye(e) || g && te($))
          break;
        if (j($))
          if (r = e.line, d = e.lineStart, _ = e.lineIndent, q(e, !1, -1), e.lineIndent >= u) {
            A = !0, $ = e.input.charCodeAt(e.position);
            continue;
          } else {
            e.position = f, e.line = r, e.lineStart = d, e.lineIndent = _;
            break;
          }
      }
      A && (J(e, x, f, !1), Q(e, e.line - r), x = f = e.position, A = !1), G($) || (f = e.position + 1), $ = e.input.charCodeAt(++e.position);
    }
    return J(e, x, f, !1), e.result ? !0 : (e.kind = v, e.result = b, !1);
  }
  function Be(e, u) {
    let g, x, f = e.input.charCodeAt(e.position);
    if (f !== 39)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (f = e.input.charCodeAt(e.position)) !== 0; )
      if (f === 39)
        if (J(e, g, e.position, !0), f = e.input.charCodeAt(++e.position), f === 39)
          g = e.position, e.position++, x = e.position;
        else
          return !0;
      else j(f) ? (J(e, g, x, !0), Q(e, q(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a single quoted scalar") : (e.position++, G(f) || (x = e.position));
    T(e, "unexpected end of the stream within a single quoted scalar");
  }
  function ke(e, u) {
    let g, x, f, A = e.input.charCodeAt(e.position);
    if (A !== 34)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (A = e.input.charCodeAt(e.position)) !== 0; ) {
      if (A === 34)
        return J(e, g, e.position, !0), e.position++, !0;
      if (A === 92) {
        if (J(e, g, e.position, !0), A = e.input.charCodeAt(++e.position), j(A))
          q(e, !1, u);
        else if (A < 256 && Ue[A])
          e.result += $e[A], e.position++;
        else if ((f = ai(A)) > 0) {
          let r = f, d = 0;
          for (; r > 0; r--)
            A = e.input.charCodeAt(++e.position), (f = li(A)) >= 0 ? d = (d << 4) + f : T(e, "expected hexadecimal character");
          e.result += ci(d), e.position++;
        } else
          T(e, "unknown escape sequence");
        g = x = e.position;
      } else j(A) ? (J(e, g, x, !0), Q(e, q(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a double quoted scalar") : (e.position++, G(A) || (x = e.position));
    }
    T(e, "unexpected end of the stream within a double quoted scalar");
  }
  function ze(e, u) {
    let g = !0, x, f, A;
    const r = e.tag;
    let d;
    const _ = e.anchor;
    let v, b, $, w;
    const S = /* @__PURE__ */ Object.create(null);
    let k, M, R, N = e.input.charCodeAt(e.position);
    if (N === 91)
      v = 93, w = !1, d = [];
    else if (N === 123)
      v = 125, w = !0, d = {};
    else
      return !1;
    for (e.anchor !== null && V(e, e.anchor, d), N = e.input.charCodeAt(++e.position); N !== 0; ) {
      if (q(e, !0, u), N = e.input.charCodeAt(e.position), N === v)
        return e.position++, e.tag = r, e.anchor = _, e.kind = w ? "mapping" : "sequence", e.result = d, !0;
      if (g ? N === 44 && T(e, "expected the node content, but found ','") : T(e, "missed comma between flow collection entries"), M = k = R = null, b = $ = !1, N === 63) {
        const P = e.input.charCodeAt(e.position + 1);
        B(P) && (b = $ = !0, e.position++, q(e, !0, u));
      }
      x = e.line, f = e.lineStart, A = e.position, ee(e, u, l, !1, !0), M = e.tag, k = e.result, q(e, !0, u), N = e.input.charCodeAt(e.position), ($ || e.line === x) && N === 58 && (b = !0, N = e.input.charCodeAt(++e.position), q(e, !0, u), ee(e, u, l, !1, !0), R = e.result), w ? Z(e, d, S, M, k, R, x, f, A) : b ? d.push(Z(e, null, S, M, k, R, x, f, A)) : d.push(k), q(e, !0, u), N = e.input.charCodeAt(e.position), N === 44 ? (g = !0, N = e.input.charCodeAt(++e.position)) : g = !1;
    }
    T(e, "unexpected end of the stream within a flow collection");
  }
  function Ke(e, u) {
    let g, x = c, f = !1, A = !1, r = u, d = 0, _ = !1, v, b = e.input.charCodeAt(e.position);
    if (b === 124)
      g = !1;
    else if (b === 62)
      g = !0;
    else
      return !1;
    for (e.kind = "scalar", e.result = ""; b !== 0; )
      if (b = e.input.charCodeAt(++e.position), b === 43 || b === 45)
        c === x ? x = b === 43 ? y : h : T(e, "repeat of a chomping mode identifier");
      else if ((v = Pe(b)) >= 0)
        v === 0 ? T(e, "bad explicit indentation width of a block scalar; it cannot be less than one") : A ? T(e, "repeat of an indentation width identifier") : (r = u + v - 1, A = !0);
      else
        break;
    if (G(b)) {
      do
        b = e.input.charCodeAt(++e.position);
      while (G(b));
      if (b === 35)
        do
          b = e.input.charCodeAt(++e.position);
        while (!j(b) && b !== 0);
    }
    for (; b !== 0; ) {
      for (ge(e), e.lineIndent = 0, b = e.input.charCodeAt(e.position); (!A || e.lineIndent < r) && b === 32; )
        e.lineIndent++, b = e.input.charCodeAt(++e.position);
      if (!A && e.lineIndent > r && (r = e.lineIndent), j(b)) {
        d++;
        continue;
      }
      if (!A && r === 0 && T(e, "missing indentation for block scalar"), e.lineIndent < r) {
        x === y ? e.result += i.repeat(`
`, f ? 1 + d : d) : x === c && f && (e.result += `
`);
        break;
      }
      g ? G(b) ? (_ = !0, e.result += i.repeat(`
`, f ? 1 + d : d)) : _ ? (_ = !1, e.result += i.repeat(`
`, d + 1)) : d === 0 ? f && (e.result += " ") : e.result += i.repeat(`
`, d) : e.result += i.repeat(`
`, f ? 1 + d : d), f = !0, A = !0, d = 0;
      const $ = e.position;
      for (; !j(b) && b !== 0; )
        b = e.input.charCodeAt(++e.position);
      J(e, $, e.position, !1);
    }
    return !0;
  }
  function X(e, u) {
    const g = e.tag, x = e.anchor, f = [];
    let A = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && V(e, e.anchor, f);
    let r = e.input.charCodeAt(e.position);
    for (; r !== 0 && (e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation")), r === 45); ) {
      const d = e.input.charCodeAt(e.position + 1);
      if (!B(d))
        break;
      if (A = !0, e.position++, q(e, !0, -1) && e.lineIndent <= u) {
        f.push(null), r = e.input.charCodeAt(e.position);
        continue;
      }
      const _ = e.line;
      if (ee(e, u, p, !1, !0), f.push(e.result), q(e, !0, -1), r = e.input.charCodeAt(e.position), (e.line === _ || e.lineIndent > u) && r !== 0)
        T(e, "bad indentation of a sequence entry");
      else if (e.lineIndent < u)
        break;
    }
    return A ? (e.tag = g, e.anchor = x, e.kind = "sequence", e.result = f, !0) : !1;
  }
  function je(e, u, g) {
    let x, f, A, r;
    const d = e.tag, _ = e.anchor, v = {}, b = /* @__PURE__ */ Object.create(null);
    let $ = null, w = null, S = null, k = !1, M = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && V(e, e.anchor, v);
    let R = e.input.charCodeAt(e.position);
    for (; R !== 0; ) {
      !k && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation"));
      const N = e.input.charCodeAt(e.position + 1), P = e.line;
      if ((R === 63 || R === 58) && B(N))
        R === 63 ? (k && (Z(e, v, b, $, w, null, f, A, r), $ = w = S = null), M = !0, k = !0, x = !0) : k ? (k = !1, x = !0) : T(e, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line"), e.position += 1, R = N;
      else {
        if (f = e.line, A = e.lineStart, r = e.position, !ee(e, g, a, !1, !0))
          break;
        if (e.line === P) {
          for (R = e.input.charCodeAt(e.position); G(R); )
            R = e.input.charCodeAt(++e.position);
          if (R === 58)
            R = e.input.charCodeAt(++e.position), B(R) || T(e, "a whitespace character is expected after the key-value separator within a block mapping"), k && (Z(e, v, b, $, w, null, f, A, r), $ = w = S = null), M = !0, k = !1, x = !1, $ = e.tag, w = e.result;
          else if (M)
            T(e, "can not read an implicit mapping pair; a colon is missed");
          else
            return e.tag = d, e.anchor = _, !0;
        } else if (M)
          T(e, "can not read a block mapping entry; a multiline key may not be an implicit key");
        else
          return e.tag = d, e.anchor = _, !0;
      }
      if ((e.line === P || e.lineIndent > u) && (k && (f = e.line, A = e.lineStart, r = e.position), ee(e, u, m, !0, x) && (k ? w = e.result : S = e.result), k || (Z(e, v, b, $, w, S, f, A, r), $ = w = S = null), q(e, !0, -1), R = e.input.charCodeAt(e.position)), (e.line === P || e.lineIndent > u) && R !== 0)
        T(e, "bad indentation of a mapping entry");
      else if (e.lineIndent < u)
        break;
    }
    return k && Z(e, v, b, $, w, null, f, A, r), M && (e.tag = d, e.anchor = _, e.kind = "mapping", e.result = v), M;
  }
  function pi(e) {
    let u = !1, g = !1, x, f, A = e.input.charCodeAt(e.position);
    if (A !== 33) return !1;
    e.tag !== null && T(e, "duplication of a tag property"), A = e.input.charCodeAt(++e.position), A === 60 ? (u = !0, A = e.input.charCodeAt(++e.position)) : A === 33 ? (g = !0, x = "!!", A = e.input.charCodeAt(++e.position)) : x = "!";
    let r = e.position;
    if (u) {
      do
        A = e.input.charCodeAt(++e.position);
      while (A !== 0 && A !== 62);
      e.position < e.length ? (f = e.input.slice(r, e.position), A = e.input.charCodeAt(++e.position)) : T(e, "unexpected end of the stream within a verbatim tag");
    } else {
      for (; A !== 0 && !B(A); )
        A === 33 && (g ? T(e, "tag suffix cannot contain exclamation marks") : (x = e.input.slice(r - 1, e.position + 1), U.test(x) || T(e, "named tag handle cannot contain such characters"), g = !0, r = e.position + 1)), A = e.input.charCodeAt(++e.position);
      f = e.input.slice(r, e.position), H.test(f) && T(e, "tag suffix cannot contain flow indicator characters");
    }
    f && !W.test(f) && T(e, "tag name cannot contain such characters: " + f);
    try {
      f = decodeURIComponent(f);
    } catch {
      T(e, "tag name is malformed: " + f);
    }
    return u ? e.tag = f : o.call(e.tagMap, x) ? e.tag = e.tagMap[x] + f : x === "!" ? e.tag = "!" + f : x === "!!" ? e.tag = "tag:yaml.org,2002:" + f : T(e, 'undeclared tag handle "' + x + '"'), !0;
  }
  function Ge(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 38) return !1;
    e.anchor !== null && T(e, "duplication of an anchor property"), u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !B(u) && !te(u); )
      u = e.input.charCodeAt(++e.position);
    return e.position === g && T(e, "name of an anchor node must contain at least one character"), e.anchor = e.input.slice(g, e.position), !0;
  }
  function Je(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 42) return !1;
    u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !B(u) && !te(u); )
      u = e.input.charCodeAt(++e.position);
    e.position === g && T(e, "name of an alias node must contain at least one character");
    const x = e.input.slice(g, e.position);
    return o.call(e.anchorMap, x) || T(e, 'unidentified alias "' + x + '"'), e.result = e.anchorMap[x], q(e, !0, -1), !0;
  }
  function hi(e, u, g, x) {
    const f = Ae(e);
    return ui(e), me(e, u), e.tag = null, e.anchor = null, e.kind = null, e.result = null, je(e, g, x) && e.kind === "mapping" ? (ae(e), !0) : (di(e), me(e, f), !1);
  }
  function ee(e, u, g, x, f) {
    let A, r, d = 1, _ = !1, v = !1, b = null, $, w, S;
    e.depth >= e.maxDepth && T(e, "nesting exceeded maxDepth (" + e.maxDepth + ")"), e.depth += 1, e.listener !== null && e.listener("open", e), e.tag = null, e.anchor = null, e.kind = null, e.result = null;
    const k = A = r = m === g || p === g;
    if (x && q(e, !0, -1) && (_ = !0, e.lineIndent > u ? d = 1 : e.lineIndent === u ? d = 0 : e.lineIndent < u && (d = -1)), d === 1)
      for (; ; ) {
        const M = e.input.charCodeAt(e.position), R = Ae(e);
        if (_ && (M === 33 && e.tag !== null || M === 38 && e.anchor !== null) || !pi(e) && !Ge(e))
          break;
        b === null && (b = R), q(e, !0, -1) ? (_ = !0, r = k, e.lineIndent > u ? d = 1 : e.lineIndent === u ? d = 0 : e.lineIndent < u && (d = -1)) : r = !1;
      }
    if (r && (r = _ || f), d === 1 || m === g)
      if (l === g || a === g ? w = u : w = u + 1, S = e.position - e.lineStart, d === 1)
        if (r && (X(e, S) || je(e, S, w)) || ze(e, w))
          v = !0;
        else {
          const M = e.input.charCodeAt(e.position);
          b !== null && k && !r && M !== 124 && M !== 62 && hi(
            e,
            b,
            b.position - b.lineStart,
            w
          ) || A && Ke(e, w) || Be(e, w) || ke(e, w) ? v = !0 : Je(e) ? (v = !0, (e.tag !== null || e.anchor !== null) && T(e, "alias node should not have any properties")) : He(e, w, l === g) && (v = !0, e.tag === null && (e.tag = "?")), e.anchor !== null && V(e, e.anchor, e.result);
        }
      else d === 0 && (v = r && X(e, S));
    if (e.tag === null)
      e.anchor !== null && V(e, e.anchor, e.result);
    else if (e.tag === "?") {
      e.result !== null && e.kind !== "scalar" && T(e, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + e.kind + '"');
      for (let M = 0, R = e.implicitTypes.length; M < R; M += 1)
        if ($ = e.implicitTypes[M], $.resolve(e.result)) {
          e.result = $.construct(e.result), e.tag = $.tag, e.anchor !== null && V(e, e.anchor, e.result);
          break;
        }
    } else if (e.tag !== "!") {
      if (o.call(e.typeMap[e.kind || "fallback"], e.tag))
        $ = e.typeMap[e.kind || "fallback"][e.tag];
      else {
        $ = null;
        const M = e.typeMap.multi[e.kind || "fallback"];
        for (let R = 0, N = M.length; R < N; R += 1)
          if (e.tag.slice(0, M[R].tag.length) === M[R].tag) {
            $ = M[R];
            break;
          }
      }
      $ || T(e, "unknown tag !<" + e.tag + ">"), e.result !== null && $.kind !== e.kind && T(e, "unacceptable node kind for !<" + e.tag + '> tag; it should be "' + $.kind + '", not "' + e.kind + '"'), $.resolve(e.result, e.tag) ? (e.result = $.construct(e.result, e.tag), e.anchor !== null && V(e, e.anchor, e.result)) : T(e, "cannot resolve a node with !<" + e.tag + "> explicit tag");
    }
    return e.listener !== null && e.listener("close", e), e.depth -= 1, e.tag !== null || e.anchor !== null || v;
  }
  function fi(e) {
    const u = e.position;
    let g = !1, x;
    for (e.version = null, e.checkLineBreaks = e.legacy, e.tagMap = /* @__PURE__ */ Object.create(null), e.anchorMap = /* @__PURE__ */ Object.create(null); (x = e.input.charCodeAt(e.position)) !== 0 && (q(e, !0, -1), x = e.input.charCodeAt(e.position), !(e.lineIndent > 0 || x !== 37)); ) {
      g = !0, x = e.input.charCodeAt(++e.position);
      let f = e.position;
      for (; x !== 0 && !B(x); )
        x = e.input.charCodeAt(++e.position);
      const A = e.input.slice(f, e.position), r = [];
      for (A.length < 1 && T(e, "directive name must not be less than one character in length"); x !== 0; ) {
        for (; G(x); )
          x = e.input.charCodeAt(++e.position);
        if (x === 35) {
          do
            x = e.input.charCodeAt(++e.position);
          while (x !== 0 && !j(x));
          break;
        }
        if (j(x)) break;
        for (f = e.position; x !== 0 && !B(x); )
          x = e.input.charCodeAt(++e.position);
        r.push(e.input.slice(f, e.position));
      }
      x !== 0 && ge(e), o.call(Ye, A) ? Ye[A](e, A, r) : fe(e, 'unknown document directive "' + A + '"');
    }
    if (q(e, !0, -1), e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 ? (e.position += 3, q(e, !0, -1)) : g && T(e, "directives end mark is expected"), ee(e, e.lineIndent - 1, m, !1, !0), q(e, !0, -1), e.checkLineBreaks && I.test(e.input.slice(u, e.position)) && fe(e, "non-ASCII line breaks are interpreted as content"), e.documents.push(e.result), e.position === e.lineStart && ye(e)) {
      e.input.charCodeAt(e.position) === 46 && (e.position += 3, q(e, !0, -1));
      return;
    }
    e.position < e.length - 1 && T(e, "end of the stream or a document separator is expected");
  }
  function We(e, u) {
    e = String(e), u = u || {}, e.length !== 0 && (e.charCodeAt(e.length - 1) !== 10 && e.charCodeAt(e.length - 1) !== 13 && (e += `
`), e.charCodeAt(0) === 65279 && (e = e.slice(1)));
    const g = new Y(e, u), x = e.indexOf("\0");
    for (x !== -1 && (g.position = x, T(g, "null byte is not allowed in input")), g.input += "\0"; g.input.charCodeAt(g.position) === 32; )
      g.lineIndent += 1, g.position += 1;
    for (; g.position < g.length - 1; )
      fi(g);
    return g.documents;
  }
  function Ve(e, u, g) {
    u !== null && typeof u == "object" && typeof g > "u" && (g = u, u = null);
    const x = We(e, g);
    if (typeof u != "function")
      return x;
    for (let f = 0, A = x.length; f < A; f += 1)
      u(x[f]);
  }
  function mi(e, u) {
    const g = We(e, u);
    if (g.length !== 0) {
      if (g.length === 1)
        return g[0];
      throw new t("expected a single document in the stream, but found more");
    }
  }
  return Ze.loadAll = Ve, Ze.load = mi, Ze;
}
var Pi = {}, Ot;
function Gn() {
  if (Ot) return Pi;
  Ot = 1;
  const i = De(), t = Fe(), n = Wi(), s = Object.prototype.toString, o = Object.prototype.hasOwnProperty, l = 65279, a = 9, p = 10, m = 13, c = 32, h = 33, y = 34, E = 35, I = 37, H = 38, U = 39, W = 42, le = 44, j = 45, G = 58, B = 61, te = 62, li = 63, ai = 64, Pe = 91, we = 93, ci = 96, _e = 123, Ue = 124, $e = 125, Y = {};
  Y[0] = "\\0", Y[7] = "\\a", Y[8] = "\\b", Y[9] = "\\t", Y[10] = "\\n", Y[11] = "\\v", Y[12] = "\\f", Y[13] = "\\r", Y[27] = "\\e", Y[34] = '\\"', Y[92] = "\\\\", Y[133] = "\\N", Y[160] = "\\_", Y[8232] = "\\L", Y[8233] = "\\P";
  const qe = [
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
  ], T = /^[-+]?[0-9_]+(?::[0-9_]+)+(?:\.[0-9_]*)?$/;
  function fe(r, d) {
    if (d === null) return {};
    const _ = {}, v = Object.keys(d);
    for (let b = 0, $ = v.length; b < $; b += 1) {
      let w = v[b], S = String(d[w]);
      w.slice(0, 2) === "!!" && (w = "tag:yaml.org,2002:" + w.slice(2));
      const k = r.compiledTypeMap.fallback[w];
      k && o.call(k.styleAliases, S) && (S = k.styleAliases[S]), _[w] = S;
    }
    return _;
  }
  function V(r) {
    let d, _;
    const v = r.toString(16).toUpperCase();
    if (r <= 255)
      d = "x", _ = 2;
    else if (r <= 65535)
      d = "u", _ = 4;
    else if (r <= 4294967295)
      d = "U", _ = 8;
    else
      throw new t("code point within a string may not be greater than 0xFFFFFFFF");
    return "\\" + d + i.repeat("0", _ - v.length) + v;
  }
  const ui = 1, ae = 2;
  function di(r) {
    this.schema = r.schema || n, this.indent = Math.max(1, r.indent || 2), this.noArrayIndent = r.noArrayIndent || !1, this.skipInvalid = r.skipInvalid || !1, this.flowLevel = i.isNothing(r.flowLevel) ? -1 : r.flowLevel, this.styleMap = fe(this.schema, r.styles || null), this.sortKeys = r.sortKeys || !1, this.lineWidth = r.lineWidth || 80, this.noRefs = r.noRefs || !1, this.noCompatMode = r.noCompatMode || !1, this.condenseFlow = r.condenseFlow || !1, this.quotingType = r.quotingType === '"' ? ae : ui, this.forceQuotes = r.forceQuotes || !1, this.replacer = typeof r.replacer == "function" ? r.replacer : null, this.implicitTypes = this.schema.compiledImplicit, this.explicitTypes = this.schema.compiledExplicit, this.tag = null, this.result = "", this.duplicates = [], this.usedDuplicates = null;
  }
  function Ae(r, d) {
    const _ = i.repeat(" ", d);
    let v = 0, b = "";
    const $ = r.length;
    for (; v < $; ) {
      let w;
      const S = r.indexOf(`
`, v);
      S === -1 ? (w = r.slice(v), v = $) : (w = r.slice(v, S + 1), v = S + 1), w.length && w !== `
` && (b += _), b += w;
    }
    return b;
  }
  function me(r, d) {
    return `
` + i.repeat(" ", r.indent * d);
  }
  function Ye(r, d) {
    for (let _ = 0, v = r.implicitTypes.length; _ < v; _ += 1)
      if (r.implicitTypes[_].resolve(d))
        return !0;
    return !1;
  }
  function J(r) {
    return r === c || r === a;
  }
  function ne(r) {
    return r >= 32 && r <= 126 || r >= 161 && r <= 55295 && r !== 8232 && r !== 8233 || r >= 57344 && r <= 65533 && r !== l || r >= 65536 && r <= 1114111;
  }
  function Z(r) {
    return ne(r) && r !== l && // - b-char
    r !== m && r !== p;
  }
  function ge(r, d, _) {
    const v = Z(r), b = v && !J(r);
    return (
      // ns-plain-safe
      (_ ? v : v && // - c-flow-indicator
      r !== le && r !== Pe && r !== we && r !== _e && r !== $e) && // ns-plain-char
      r !== E && // false on '#'
      !(d === G && !b) || // false on ': '
      Z(d) && !J(d) && r === E || // change to true on '[^ ]#'
      d === G && b
    );
  }
  function q(r) {
    return ne(r) && r !== l && !J(r) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    r !== j && r !== li && r !== G && r !== le && r !== Pe && r !== we && r !== _e && r !== $e && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    r !== E && r !== H && r !== W && r !== h && r !== Ue && r !== B && r !== te && r !== U && r !== y && // | “%” | “@” | “`”)
    r !== I && r !== ai && r !== ci;
  }
  function ye(r) {
    return !J(r) && r !== G;
  }
  function Q(r, d) {
    const _ = r.charCodeAt(d);
    let v;
    return _ >= 55296 && _ <= 56319 && d + 1 < r.length && (v = r.charCodeAt(d + 1), v >= 56320 && v <= 57343) ? (_ - 55296) * 1024 + v - 56320 + 65536 : _;
  }
  function He(r) {
    return /^\n* /.test(r);
  }
  const Be = 1, ke = 2, ze = 3, Ke = 4, X = 5;
  function je(r, d, _, v, b, $, w, S) {
    let k, M = 0, R = null, N = !1, P = !1;
    const Vi = v !== -1;
    let Se = -1, Ce = q(Q(r, 0)) && ye(Q(r, r.length - 1));
    if (d || w)
      for (k = 0; k < r.length; M >= 65536 ? k += 2 : k++) {
        if (M = Q(r, k), !ne(M))
          return X;
        Ce = Ce && ge(M, R, S), R = M;
      }
    else {
      for (k = 0; k < r.length; M >= 65536 ? k += 2 : k++) {
        if (M = Q(r, k), M === p)
          N = !0, Vi && (P = P || // Foldable line = too long, and not more-indented.
          k - Se - 1 > v && r[Se + 1] !== " ", Se = k);
        else if (!ne(M))
          return X;
        Ce = Ce && ge(M, R, S), R = M;
      }
      P = P || Vi && k - Se - 1 > v && r[Se + 1] !== " ";
    }
    return !N && !P ? Ce && !w && !b(r) ? Be : $ === ae ? X : ke : _ > 9 && He(r) ? X : w ? $ === ae ? X : ke : P ? Ke : ze;
  }
  function pi(r, d, _, v, b) {
    r.dump = (function() {
      if (d.length === 0)
        return r.quotingType === ae ? '""' : "''";
      if (!r.noCompatMode && (qe.indexOf(d) !== -1 || T.test(d)))
        return r.quotingType === ae ? '"' + d + '"' : "'" + d + "'";
      const $ = r.indent * Math.max(1, _), w = r.lineWidth === -1 ? -1 : Math.max(Math.min(r.lineWidth, 40), r.lineWidth - $), S = v || // No block styles in flow mode.
      r.flowLevel > -1 && _ >= r.flowLevel;
      function k(M) {
        return Ye(r, M);
      }
      switch (je(
        d,
        S,
        r.indent,
        w,
        k,
        r.quotingType,
        r.forceQuotes && !v,
        b
      )) {
        case Be:
          return d;
        case ke:
          return "'" + d.replace(/'/g, "''") + "'";
        case ze:
          return "|" + Ge(d, r.indent) + Je(Ae(d, $));
        case Ke:
          return ">" + Ge(d, r.indent) + Je(Ae(hi(d, w), $));
        case X:
          return '"' + fi(d) + '"';
        default:
          throw new t("impossible error: invalid scalar style");
      }
    })();
  }
  function Ge(r, d) {
    const _ = He(r) ? String(d) : "", v = r[r.length - 1] === `
`, $ = v && (r[r.length - 2] === `
` || r === `
`) ? "+" : v ? "" : "-";
    return _ + $ + `
`;
  }
  function Je(r) {
    return r[r.length - 1] === `
` ? r.slice(0, -1) : r;
  }
  function hi(r, d) {
    const _ = /(\n+)([^\n]*)/g;
    let v = (function() {
      let S = r.indexOf(`
`);
      return S = S !== -1 ? S : r.length, _.lastIndex = S, ee(r.slice(0, S), d);
    })(), b = r[0] === `
` || r[0] === " ", $, w;
    for (; w = _.exec(r); ) {
      const S = w[1], k = w[2];
      $ = k[0] === " ", v += S + (!b && !$ && k !== "" ? `
` : "") + ee(k, d), b = $;
    }
    return v;
  }
  function ee(r, d) {
    if (r === "" || r[0] === " ") return r;
    const _ = / [^ ]/g;
    let v, b = 0, $, w = 0, S = 0, k = "";
    for (; v = _.exec(r); )
      S = v.index, S - b > d && ($ = w > b ? w : S, k += `
` + r.slice(b, $), b = $ + 1), w = S;
    return k += `
`, r.length - b > d && w > b ? k += r.slice(b, w) + `
` + r.slice(w + 1) : k += r.slice(b), k.slice(1);
  }
  function fi(r) {
    let d = "", _ = 0;
    for (let v = 0; v < r.length; _ >= 65536 ? v += 2 : v++) {
      _ = Q(r, v);
      const b = Y[_];
      !b && ne(_) ? (d += r[v], _ >= 65536 && (d += r[v + 1])) : d += b || V(_);
    }
    return d;
  }
  function We(r, d, _) {
    let v = "";
    const b = r.tag;
    for (let $ = 0, w = _.length; $ < w; $ += 1) {
      let S = _[$];
      r.replacer && (S = r.replacer.call(_, String($), S)), (g(r, d, S, !1, !1) || typeof S > "u" && g(r, d, null, !1, !1)) && (v !== "" && (v += "," + (r.condenseFlow ? "" : " ")), v += r.dump);
    }
    r.tag = b, r.dump = "[" + v + "]";
  }
  function Ve(r, d, _, v) {
    let b = "";
    const $ = r.tag;
    for (let w = 0, S = _.length; w < S; w += 1) {
      let k = _[w];
      r.replacer && (k = r.replacer.call(_, String(w), k)), (g(r, d + 1, k, !0, !0, !1, !0) || typeof k > "u" && g(r, d + 1, null, !0, !0, !1, !0)) && ((!v || b !== "") && (b += me(r, d)), r.dump && p === r.dump.charCodeAt(0) ? b += "-" : b += "- ", b += r.dump);
    }
    r.tag = $, r.dump = b || "[]";
  }
  function mi(r, d, _) {
    let v = "";
    const b = r.tag, $ = Object.keys(_);
    for (let w = 0, S = $.length; w < S; w += 1) {
      let k = "";
      v !== "" && (k += ", "), r.condenseFlow && (k += '"');
      const M = $[w];
      let R = _[M];
      r.replacer && (R = r.replacer.call(_, M, R)), g(r, d, M, !1, !1) && (r.dump.length > 1024 && (k += "? "), k += r.dump + (r.condenseFlow ? '"' : "") + ":" + (r.condenseFlow ? "" : " "), g(r, d, R, !1, !1) && (k += r.dump, v += k));
    }
    r.tag = b, r.dump = "{" + v + "}";
  }
  function e(r, d, _, v) {
    let b = "";
    const $ = r.tag, w = Object.keys(_);
    if (r.sortKeys === !0)
      w.sort();
    else if (typeof r.sortKeys == "function")
      w.sort(r.sortKeys);
    else if (r.sortKeys)
      throw new t("sortKeys must be a boolean or a function");
    for (let S = 0, k = w.length; S < k; S += 1) {
      let M = "";
      (!v || b !== "") && (M += me(r, d));
      const R = w[S];
      let N = _[R];
      if (r.replacer && (N = r.replacer.call(_, R, N)), !g(r, d + 1, R, !0, !0, !0))
        continue;
      const P = r.tag !== null && r.tag !== "?" || r.dump && r.dump.length > 1024;
      P && (r.dump && p === r.dump.charCodeAt(0) ? M += "?" : M += "? "), M += r.dump, P && (M += me(r, d)), g(r, d + 1, N, !0, P) && (r.dump && p === r.dump.charCodeAt(0) ? M += ":" : M += ": ", M += r.dump, b += M);
    }
    r.tag = $, r.dump = b || "{}";
  }
  function u(r, d, _) {
    const v = _ ? r.explicitTypes : r.implicitTypes;
    for (let b = 0, $ = v.length; b < $; b += 1) {
      const w = v[b];
      if ((w.instanceOf || w.predicate) && (!w.instanceOf || typeof d == "object" && d instanceof w.instanceOf) && (!w.predicate || w.predicate(d))) {
        if (_ ? w.multi && w.representName ? r.tag = w.representName(d) : r.tag = w.tag : r.tag = "?", w.represent) {
          const S = r.styleMap[w.tag] || w.defaultStyle;
          let k;
          if (s.call(w.represent) === "[object Function]")
            k = w.represent(d, S);
          else if (o.call(w.represent, S))
            k = w.represent[S](d, S);
          else
            throw new t("!<" + w.tag + '> tag resolver accepts not "' + S + '" style');
          r.dump = k;
        }
        return !0;
      }
    }
    return !1;
  }
  function g(r, d, _, v, b, $, w) {
    r.tag = null, r.dump = _, u(r, _, !1) || u(r, _, !0);
    const S = s.call(r.dump), k = v;
    v && (v = r.flowLevel < 0 || r.flowLevel > d);
    const M = S === "[object Object]" || S === "[object Array]";
    let R, N;
    if (M && (R = r.duplicates.indexOf(_), N = R !== -1), (r.tag !== null && r.tag !== "?" || N || r.indent !== 2 && d > 0) && (b = !1), N && r.usedDuplicates[R])
      r.dump = "*ref_" + R;
    else {
      if (M && N && !r.usedDuplicates[R] && (r.usedDuplicates[R] = !0), S === "[object Object]")
        v && Object.keys(r.dump).length !== 0 ? (e(r, d, r.dump, b), N && (r.dump = "&ref_" + R + r.dump)) : (mi(r, d, r.dump), N && (r.dump = "&ref_" + R + " " + r.dump));
      else if (S === "[object Array]")
        v && r.dump.length !== 0 ? (r.noArrayIndent && !w && d > 0 ? Ve(r, d - 1, r.dump, b) : Ve(r, d, r.dump, b), N && (r.dump = "&ref_" + R + r.dump)) : (We(r, d, r.dump), N && (r.dump = "&ref_" + R + " " + r.dump));
      else if (S === "[object String]")
        r.tag !== "?" && pi(r, r.dump, d, $, k);
      else {
        if (S === "[object Undefined]")
          return !1;
        if (r.skipInvalid) return !1;
        throw new t("unacceptable kind of an object to dump " + S);
      }
      if (r.tag !== null && r.tag !== "?") {
        let P = encodeURI(
          r.tag[0] === "!" ? r.tag.slice(1) : r.tag
        ).replace(/!/g, "%21");
        r.tag[0] === "!" ? P = "!" + P : P.slice(0, 18) === "tag:yaml.org,2002:" ? P = "!!" + P.slice(18) : P = "!<" + P + ">", r.dump = P + " " + r.dump;
      }
    }
    return !0;
  }
  function x(r, d) {
    const _ = [], v = [];
    f(r, _, v);
    const b = v.length;
    for (let $ = 0; $ < b; $ += 1)
      d.duplicates.push(_[v[$]]);
    d.usedDuplicates = new Array(b);
  }
  function f(r, d, _) {
    if (r !== null && typeof r == "object") {
      const v = d.indexOf(r);
      if (v !== -1)
        _.indexOf(v) === -1 && _.push(v);
      else if (d.push(r), Array.isArray(r))
        for (let b = 0, $ = r.length; b < $; b += 1)
          f(r[b], d, _);
      else {
        const b = Object.keys(r);
        for (let $ = 0, w = b.length; $ < w; $ += 1)
          f(r[b[$]], d, _);
      }
    }
  }
  function A(r, d) {
    d = d || {};
    const _ = new di(d);
    _.noRefs || x(r, _);
    let v = r;
    return _.replacer && (v = _.replacer.call({ "": v }, "", v)), g(_, 0, v, !0, !0) ? _.dump + `
` : "";
  }
  return Pi.dump = A, Pi;
}
var Rt;
function Jn() {
  if (Rt) return z;
  Rt = 1;
  const i = jn(), t = Gn();
  function n(s, o) {
    return function() {
      throw new Error("Function yaml." + s + " is removed in js-yaml 4. Use yaml." + o + " instead, which is now safe by default.");
    };
  }
  return z.Type = K(), z.Schema = Gt(), z.FAILSAFE_SCHEMA = Zt(), z.JSON_SCHEMA = nn(), z.CORE_SCHEMA = rn(), z.DEFAULT_SCHEMA = Wi(), z.load = i.load, z.loadAll = i.loadAll, z.dump = t.dump, z.YAMLException = Fe(), z.types = {
    binary: ln(),
    float: tn(),
    map: Vt(),
    null: Qt(),
    pairs: cn(),
    set: un(),
    timestamp: on(),
    bool: Xt(),
    int: en(),
    merge: sn(),
    omap: an(),
    seq: Wt(),
    str: Jt()
  }, z.safeLoad = n("safeLoad", "load"), z.safeLoadAll = n("safeLoadAll", "loadAll"), z.safeDump = n("safeDump", "dump"), z;
}
var Wn = Jn();
const Vn = /* @__PURE__ */ zn(Wn), {
  Type: xr,
  Schema: wr,
  FAILSAFE_SCHEMA: _r,
  JSON_SCHEMA: dn,
  CORE_SCHEMA: $r,
  DEFAULT_SCHEMA: Ar,
  load: Zn,
  loadAll: kr,
  dump: Qn,
  YAMLException: Sr,
  types: Cr,
  safeLoad: Er,
  safeLoadAll: Tr,
  safeDump: Mr
} = Vn, ue = (i) => Qn(i, { schema: dn, noRefs: !0, lineWidth: -1 });
function Te(i, t = !1) {
  const n = i.trim() ? Zn(i, { schema: dn }) : [], o = (Array.isArray(n) ? n : [n]).map((l) => {
    if (t && typeof l == "string" && /{{|{%/.test(l))
      return { condition: "template", value_template: l };
    if (!l || typeof l != "object" || Array.isArray(l))
      throw new ie(t ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions.");
    return l;
  });
  try {
    JSON.stringify(o, (l, a) => {
      if (typeof a == "number" && !Number.isFinite(a)) throw new TypeError();
      return a;
    });
  } catch {
    throw new ie("Remove circular references and non-finite numbers from the YAML.");
  }
  return o;
}
class ie extends Error {
}
const Xn = (i) => {
  const t = i instanceof Error ? i.message : String(i), n = t.toLowerCase();
  return n.includes("expected_revision") || n.includes("revision") || n.includes("conflict") ? { message: "This action changed elsewhere. Close the editor, reopen it, and try again.", details: t } : n.includes("permission") || n.includes("unauthorized") || n.includes("admin") ? { message: "You need administrator access to manage deferred actions.", details: t } : n.includes("valid_until") ? { message: "‘Don’t run after’ must be later than the scheduled time.", details: t } : n.includes("condition") ? { message: "One or more conditions are incomplete or invalid.", details: t } : n.includes("sequence") || n.includes("action") ? { message: "The action sequence is incomplete or invalid.", details: t } : { message: "Home Assistant couldn’t save this deferred action.", details: t };
}, er = (i) => {
  if (i instanceof ie) return { message: i.message };
  const t = Xn(i);
  return { message: t.message, ...t.details === t.message ? {} : { details: t.details } };
}, ir = {
  action: { action: {} },
  condition: { condition: {} },
  target: { target: {} },
  entity: { entity: { multiple: !0 } }
};
async function tr(i) {
  if (!i.loadFragmentTranslation) return !1;
  try {
    return await Promise.all([
      i.loadFragmentTranslation("config"),
      i.loadBackendTranslation?.("services"),
      i.loadBackendTranslation?.("selector")
    ]), customElements.get("ha-selector") || await (await window.loadCardHelpers?.())?.createCardElement({ type: "entities", entities: [] })?.constructor.getConfigElement?.(), !!customElements.get("ha-selector");
  } catch {
    return !1;
  }
}
const ii = /* @__PURE__ */ new WeakMap();
function nr(i) {
  return ii.has(i) || ii.set(i, structuredClone(i)), ii.get(i);
}
function rr(i) {
  const t = structuredClone(i);
  return i && ii.set(t, i), t;
}
function Qe(i, t, n, s, o) {
  return C`<ha-selector
    .hass=${i} .narrow=${o} .selector=${ir[t]} .name=${t} .value=${nr(n)}
    @value-changed=${(l) => {
    l.stopPropagation(), s(rr(l.detail.value));
  }}
  ></ha-selector>`;
}
const or = (i) => i ? Array.isArray(i) ? i : [i] : [];
function It(i, t, n) {
  const s = [
    ["entity_id", "Entities", Object.entries(i.states ?? {}).map(([o, l]) => [o, l.attributes.friendly_name ?? o])],
    ["device_id", "Devices", Object.entries(i.devices ?? {}).map(([o, l]) => [o, l.name_by_user ?? l.name ?? o])],
    ["area_id", "Areas", Object.entries(i.areas ?? {}).map(([o, l]) => [o, l.name])]
  ];
  return C`<div class="fallback-target">${s.map(([o, l, a]) => {
    const p = or(t[o]), m = new Map(p.map((c) => [c, c]));
    for (const [c, h] of a) c && h && m.set(c, h);
    return m.size ? C`<label>${l}<select multiple @change=${(c) => {
      const h = Array.from(c.currentTarget.selectedOptions, (E) => E.value), y = { ...t };
      h.length ? y[o] = h : delete y[o], n(y);
    }}>${Array.from(m, ([c, h]) => C`<option value=${c} .selected=${p.includes(c)}>${h} (${c})</option>`)}</select></label>` : O;
  })}</div>`;
}
function Ui(i, t = Date.now()) {
  const n = Math.round((new Date(i).getTime() - t) / 1e3), s = Math.abs(n), [o, l] = s >= 86400 ? [Math.round(s / 86400), "day"] : s >= 3600 ? [Math.round(s / 3600), "hour"] : s >= 60 ? [Math.round(s / 60), "minute"] : [s, "second"];
  return `${n < 0 ? "overdue by" : "in"} ${o} ${l}${o === 1 ? "" : "s"}`;
}
const oe = (i, t) => new Intl.DateTimeFormat(void 0, {
  dateStyle: "medium",
  timeStyle: "short",
  ...t ? { timeZone: t } : {}
}).format(new Date(i)), Lt = (i, t) => {
  const n = new Intl.DateTimeFormat("en-CA", { timeZone: t, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(i), s = (o) => n.find((l) => l.type === o)?.value ?? "";
  return `${s("year")}-${s("month")}-${s("day")}`;
}, sr = (i, t = /* @__PURE__ */ new Date(), n = "UTC") => {
  const s = [...i].sort((y, E) => y.execute_at.localeCompare(E.execute_at)), o = Lt(t, n), [l, a, p] = o.split("-").map(Number), m = new Date(Date.UTC(l, a - 1, p + 1)).toISOString().slice(0, 10);
  let c = !1;
  const h = /* @__PURE__ */ new Map();
  for (const y of s) {
    const E = new Date(y.execute_at);
    let I;
    if (y.status === "paused") I = "Paused";
    else if (E.getTime() < t.getTime()) I = "Overdue";
    else if (!c)
      I = "Next", c = !0;
    else {
      const H = Lt(E, n);
      I = H === o ? "Later today" : H === m ? "Tomorrow" : "Later";
    }
    h.set(I, [...h.get(I) ?? [], y]);
  }
  return ["Paused", "Overdue", "Next", "Later today", "Tomorrow", "Later"].flatMap((y) => h.has(y) ? [{ label: y, jobs: h.get(y) }] : []);
}, lr = (i, t) => {
  const n = t.trim().toLocaleLowerCase();
  return n ? [i.name, i.description, i.job_key, ...i.tags, ...i.target_entities, ...i.explicit_target_entities].filter(Boolean).some((s) => String(s).toLocaleLowerCase().includes(n)) : !0;
}, Nt = (i) => i.status === "completed" ? "Completed successfully" : i.status === "cancelled" ? /replac/i.test(i.terminal_reason ?? "") ? "Replaced by another scheduled action" : "Cancelled before it ran" : i.status === "missed" ? "Missed while Home Assistant was unavailable" : i.status === "skipped" ? /condition/i.test(i.terminal_reason ?? "") ? "Skipped because conditions were not met" : "Skipped by its overdue policy" : i.status === "expired" ? "Expired after its ‘don’t run after’ time" : i.status === "failed" ? /interrupt|restart|shutdown/i.test(`${i.terminal_reason ?? ""} ${i.last_error ?? ""}`) ? "Interrupted while running" : "Failed while running" : i.status, Dt = (i) => typeof i.action == "string" || typeof i.service == "string" ? "service call" : i.if ? "If / Then" : i.choose ? "Choose" : i.repeat ? "Repeat" : i.parallel ? "Parallel" : i.delay !== void 0 ? "Delay" : i.wait_template ? "Wait for template" : "advanced action", ar = (i) => {
  if (!i.length) return "No actions configured";
  if (i.length === 1) {
    const n = i[0], s = n.action ?? n.service;
    return typeof s == "string" ? `Run ${s}` : `Run ${Dt(n)} block`;
  }
  const t = i.map(Dt);
  return `Run ${i.length} steps (${t.slice(0, 3).join(", ")}${t.length > 3 ? ", …" : ""}) in order`;
}, qi = (i) => {
  const t = i.runFor ? `Run ${i.runFor.start}, then ${i.runFor.end} after ${i.runFor.duration}` : ar(i.sequence), n = i.hasConditions ? ` Conditions are checked at run time; if unmet, ${i.conditionFailure === "fail" ? "the job fails" : i.conditionFailure === "cancel" ? "the job is cancelled" : "this run is skipped"}.` : "", s = `${i.overdue ? ` ${i.overdue}.` : ""}${i.validUntil ? ` It will not run after ${i.validUntil}.` : ""}`;
  return `${i.when}: ${t}.${n}${s}`;
}, cr = [5, 15, 30, 60], Ft = (i) => i?.explicit_target_entities ?? [], de = (i) => ["completed", "cancelled", "missed", "skipped", "expired"].includes(i), Pt = (i) => {
  const t = i.overdue_policy ? "job override" : "inherited";
  return i.effective_overdue_policy === "execute_within_grace" ? `Run only if less than ${i.effective_overdue_grace_minutes} minutes late (${t})` : `${i.effective_overdue_policy === "execute" ? "Run when Home Assistant comes back" : "Don’t run"} (${t})`;
}, ur = (i) => new Intl.DateTimeFormat("en-GB", {
  timeZone: i,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
}), Yi = (i, t) => {
  const n = ur(t).formatToParts(i), s = (o) => Number(n.find((l) => l.type === o)?.value);
  return { year: s("year"), month: s("month"), day: s("day"), hour: s("hour"), minute: s("minute"), second: s("second") };
}, dr = (i) => {
  const t = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(i);
  if (!t) throw new RangeError("Invalid local date/time");
  const n = { year: Number(t[1]), month: Number(t[2]), day: Number(t[3]), hour: Number(t[4]), minute: Number(t[5]), second: Number(t[6] ?? 0) }, s = new Date(Date.UTC(n.year, n.month - 1, n.day, n.hour, n.minute, n.second));
  if (s.getUTCFullYear() !== n.year || s.getUTCMonth() + 1 !== n.month || s.getUTCDate() !== n.day || s.getUTCHours() !== n.hour || s.getUTCMinutes() !== n.minute || s.getUTCSeconds() !== n.second) throw new RangeError("Invalid local date/time");
  return n;
}, pr = (i, t) => i.year === t.year && i.month === t.month && i.day === t.day && i.hour === t.hour && i.minute === t.minute && i.second === t.second, Ut = (i) => Date.UTC(i.year, i.month - 1, i.day, i.hour, i.minute, i.second), Xe = (i) => String(i).padStart(2, "0"), hr = 3600 * 1e3, fr = (i, t) => {
  const n = Ut(i), s = /* @__PURE__ */ new Set();
  for (let o = -48; o <= 48; o += 6) {
    const l = n + o * hr;
    s.add(Ut(Yi(new Date(l), t)) - l);
  }
  return [...new Set([...s].map((o) => n - o).filter((o) => pr(Yi(new Date(o), t), i)))].sort((o, l) => o - l);
}, mr = (i, t) => {
  const n = new Date(i);
  if (Number.isNaN(n.getTime())) throw new RangeError("Invalid timestamp");
  const s = Yi(n, t);
  return `${s.year}-${Xe(s.month)}-${Xe(s.day)}T${Xe(s.hour)}:${Xe(s.minute)}`;
}, qt = (i, t) => {
  const n = fr(dr(i), t);
  if (!n.length) throw new RangeError("This wall-clock time does not exist in the selected timezone");
  if (n.length > 1) throw new RangeError("This wall-clock time occurs twice because the clocks change; use an explicit-offset API timestamp to choose the intended occurrence");
  return new Date(n[0]).toISOString();
};
var gr = Object.defineProperty, yr = Object.getOwnPropertyDescriptor, D = (i, t, n, s) => {
  for (var o = s > 1 ? void 0 : s ? yr(t, n) : t, l = i.length - 1, a; l >= 0; l--)
    (a = i[l]) && (o = (s ? a(t, n, o) : a(o)) || o);
  return s && o && gr(t, n, o), o;
};
const Yt = {
  "light.turn_on": "light.turn_off",
  "switch.turn_on": "switch.turn_off",
  "fan.turn_on": "fan.turn_off",
  "input_boolean.turn_on": "input_boolean.turn_off",
  "media_player.media_play": "media_player.media_pause"
};
let L = class extends Oe {
  constructor() {
    super(...arguments), this.jobs = [], this.summary = { pending: 0, paused: 0, failed: 0 }, this.tab = "Pending", this.creationKind = "later", this.scheduleMode = "delay", this.narrow = !1, this.visualActions = [], this.resolutionEntities = [], this.actionYaml = "", this.conditionMode = "visual", this.visualConditions = [], this.conditionsYaml = "", this.conditionFailure = "skip", this.overduePolicy = "", this.overdueGraceMinutes = "", this.validUntil = "", this.runForTarget = {}, this.runForStart = "light.turn_on", this.runForEnd = "light.turn_off", this.jobKey = "", this.previewDelay = 20, this.previewUnit = "minutes", this.busy = !1, this.search = "", this.tagFilter = "", this.connectionGeneration = 0, this.refreshing = !1, this.bufferedPush = [];
  }
  connectedCallback() {
    super.connectedCallback();
    const i = ++this.connectionGeneration;
    this.clock = window.setInterval(() => this.requestUpdate(), 1e3), this.hasUpdated && this.initialize(i);
  }
  disconnectedCallback() {
    this.connectionGeneration += 1, this.unsubscribe?.(), this.unsubscribe = void 0, this.clock && window.clearInterval(this.clock), this.clock = void 0, window.clearTimeout(this.editorTimer), super.disconnectedCallback();
  }
  firstUpdated() {
    this.initialize(this.connectionGeneration), this.prepareEditors();
  }
  async prepareEditors() {
    let i;
    try {
      this.nativeReady = await Promise.race([
        tr(this.hass),
        new Promise((t) => {
          i = window.setTimeout(() => t(!1), 1e4);
        })
      ]);
    } finally {
      window.clearTimeout(i);
    }
    !this.nativeReady && this.editor && (this.editor = { ...this.editor, mode: "yaml" }, this.conditionMode = "yaml");
  }
  updated(i) {
    ["editor", "creationKind", "conditionMode", "nativeReady"].some((t) => i.has(t)) && (window.clearTimeout(this.editorTimer), !(!this.editor || !this.nativeReady) && (this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const t = this.renderRoot.querySelectorAll("ha-selector");
      Array.from(t).some((n) => !customElements.get("ha-selector-" + n.name)) && (this.editor.mode === "visual" && this.switchActionMode(), this.conditionMode === "visual" && this.switchConditionMode(), this.nativeReady = !1);
    }, 1e4)));
  }
  async initialize(i) {
    if (!(!this.isConnected || this.unsubscribe)) {
      try {
        const t = await Bn(this.hass, (n) => this.handlePush(n));
        if (!this.isConnected || i !== this.connectionGeneration) {
          t();
          return;
        }
        this.unsubscribe = t;
      } catch (t) {
        this.isConnected && i === this.connectionGeneration && this.setError(t);
      }
      this.isConnected && i === this.connectionGeneration && await this.refresh();
    }
  }
  async refresh() {
    if (!this.refreshing) {
      this.refreshing = !0;
      try {
        const i = await Pn(this.hass);
        this.jobs = i.jobs, this.recalculate();
      } catch (i) {
        this.setError(i);
      } finally {
        this.refreshing = !1, this.bufferedPush.splice(0).forEach((t) => this.applyPush(t));
      }
    }
  }
  handlePush(i) {
    if (this.refreshing) {
      this.bufferedPush.push(i);
      return;
    }
    this.applyPush(i);
  }
  applyPush(i) {
    if (i.event === "history_cleaned") {
      this.refresh();
      return;
    }
    if (i.event === "queue_summary" && i.summary) {
      this.summary = i.summary;
      return;
    }
    if (i.event === "job_deleted" && i.job_id) this.jobs = this.jobs.filter((t) => t.id !== i.job_id);
    else if (i.job) {
      const t = this.jobs.findIndex((n) => n.id === i.job?.id);
      this.jobs = t < 0 ? [...this.jobs, i.job] : this.jobs.map((n) => n.id === i.job?.id ? i.job : n), this.selected?.id === i.job.id && (this.selected = i.job);
    }
    this.recalculate();
  }
  recalculate() {
    const i = this.jobs.filter((t) => t.status === "pending").sort((t, n) => t.execute_at.localeCompare(n.execute_at));
    this.summary = {
      pending: i.length,
      paused: this.jobs.filter((t) => t.status === "paused").length,
      failed: this.jobs.filter((t) => t.status === "failed").length,
      next_job_name: i[0]?.name,
      next_execution_local: i[0]?.execute_at_local
    };
  }
  visibleJobs() {
    return this.jobs.filter((i) => this.tab === "All" || this.tab === "Pending" && ["pending", "executing"].includes(i.status) || this.tab === "Paused" && i.status === "paused" || this.tab === "Failed" && i.status === "failed" || this.tab === "History" && de(i.status)).filter((i) => lr(i, this.search)).filter((i) => !this.tagFilter || i.tags.includes(this.tagFilter)).sort((i, t) => i.execute_at.localeCompare(t.execute_at));
  }
  get timeZone() {
    return this.hass?.config?.time_zone ?? "UTC";
  }
  async operate(i, t, n = {}) {
    if (this.menuJobId = void 0, ["cancel", "delete", "execute_now"].includes(i)) {
      this.confirmAction = { operation: i, job: t };
      return;
    }
    await this.performOperation(i, t, n);
  }
  async performOperation(i, t, n = {}) {
    this.busy = !0, this.error = void 0, this.errorDetails = void 0;
    try {
      await Hn(this.hass, i, t.id, n), i === "delete" && (this.selected = void 0);
    } catch (s) {
      this.setError(s);
    } finally {
      this.busy = !1;
    }
  }
  setError(i) {
    const t = er(i);
    this.error = t.message, this.errorDetails = t.details;
  }
  openEditor(i) {
    const t = i?.sequence ?? [];
    this.visualActions = structuredClone(t), this.actionYaml = ue(t), this.visualConditions = structuredClone(i?.conditions ?? []), this.conditionMode = this.nativeReady === !1 ? "yaml" : "visual", this.conditionsYaml = i?.conditions.length ? ue(i.conditions) : "", this.runForTarget = {}, this.runForStart = this.hass.services?.light?.turn_on ? "light.turn_on" : "switch.turn_on", this.runForEnd = Yt[this.runForStart] ?? "", this.resolutionEntities = [...Ft(i)], this.conditionFailure = i?.condition_failure ?? "skip", this.overduePolicy = i?.overdue_policy ?? "", this.overdueGraceMinutes = i?.overdue_grace ? String(i.effective_overdue_grace_minutes) : "", this.validUntil = i?.valid_until ? mr(i.valid_until, this.timeZone) : "", this.scheduleMode = "delay", this.creationKind = "later", this.jobKey = i?.job_key ?? "", this.previewDelay = 20, this.previewUnit = "minutes", this.editor = { job: i, mode: this.nativeReady === !1 ? "yaml" : "visual" }, this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0;
  }
  openRunFor() {
    this.openEditor(), this.creationKind = "run_for";
  }
  primaryOperation(i) {
    if (i.status === "pending") return { label: "Pause", icon: "mdi:pause", operation: "pause" };
    if (i.status === "paused") return { label: "Resume", icon: "mdi:play", operation: "resume" };
    if (["failed", "missed"].includes(i.status)) return { label: "Run now", icon: "mdi:play", operation: "execute_now" };
    if (["completed", "cancelled", "skipped", "expired"].includes(i.status)) return { label: "Schedule again", icon: "mdi:calendar-plus", operation: "duplicate" };
  }
  renderMenu(i) {
    return this.menuJobId !== i.id ? O : C`<div class="menu" @click=${(t) => t.stopPropagation()}>
      <button @click=${() => {
      this.selected = i, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:information-outline"></ha-icon>View details</button>
      ${["pending", "paused"].includes(i.status) ? C`
        <button @click=${() => this.openEditor(i)}><ha-icon icon="mdi:pencil-outline"></ha-icon>Edit</button>
        <button @click=${() => {
      this.quickDialog = { job: i, kind: "reschedule" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:calendar-clock"></ha-icon>Reschedule</button>
        ${i.status === "pending" ? C`<button @click=${() => {
      this.quickDialog = { job: i, kind: "snooze" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:timer-plus-outline"></ha-icon>Snooze</button>` : C`<button @click=${() => {
      this.quickDialog = { job: i, kind: "extend" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend</button>`}` : O}
      ${["pending", "paused", "failed", "missed"].includes(i.status) ? C`<button @click=${() => this.operate("execute_now", i)}><ha-icon icon="mdi:play"></ha-icon>Run now</button>` : O}
      <button @click=${() => {
      this.quickDialog = { job: i, kind: "duplicate" }, this.menuJobId = void 0;
    }}><ha-icon icon=${de(i.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon>${de(i.status) ? "Schedule again" : "Duplicate"}</button>
      ${["pending", "paused"].includes(i.status) ? C`<button class="warning" @click=${() => this.operate("cancel", i)}><ha-icon icon="mdi:cancel"></ha-icon>Cancel</button>` : O}
      ${i.status !== "executing" ? C`<button class="danger" @click=${() => this.operate("delete", i)}><ha-icon icon="mdi:delete-outline"></ha-icon>Delete</button>` : O}
    </div>`;
  }
  renderJob(i) {
    const t = this.primaryOperation(i);
    return C`<article class="job" @click=${() => {
      this.selected = i;
    }}>
      <div class="job-icon"><ha-icon icon=${i.status === "failed" ? "mdi:alert-circle-outline" : "mdi:clock-outline"}></ha-icon></div>
      <div class="job-body">
        <div class="job-head"><h3>${i.name}</h3>${i.status !== "pending" ? C`<span class="status ${i.status}">${i.status}</span>` : O}</div>
        <div class="time">${oe(i.execute_at, this.timeZone)} · ${Ui(i.execute_at)}</div>
        <p>${i.action_summary}</p>
        ${de(i.status) || i.status === "failed" ? C`<p class="compact outcome">${Nt(i)}</p>` : i.terminal_reason ? C`<p class="compact">${i.terminal_reason}</p>` : O}
        ${i.last_error ? C`<div class="error compact">${i.last_error}</div>` : O}
      </div>
      <div class="row-actions" @click=${(n) => n.stopPropagation()}>
        ${t ? C`<button class="quiet" @click=${() => t.operation === "duplicate" ? this.quickDialog = { job: i, kind: "duplicate" } : this.operate(t.operation, i)}><ha-icon icon=${t.icon}></ha-icon>${t.label}</button>` : O}
        <div class="menu-wrap"><button class="icon" title="More actions" @click=${() => {
      this.menuJobId = this.menuJobId === i.id ? void 0 : i.id;
    }}><ha-icon icon="mdi:dots-vertical"></ha-icon></button>${this.renderMenu(i)}</div>
      </div>
    </article>`;
  }
  renderDetails(i) {
    return C`<div class="overlay" @click=${() => {
      this.selected = void 0;
    }}><section class="dialog wide" @click=${(t) => t.stopPropagation()}>
      <header><div><h2>${i.name}</h2><span class="status ${i.status}">${i.status}</span></div><button class="icon" title="Close" @click=${() => {
      this.selected = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      <section class="detail-summary"><div><span>Scheduled</span><strong>${oe(i.execute_at, this.timeZone)}</strong><small>${Ui(i.execute_at)}</small></div><div><span>Outcome / action</span><strong>${de(i.status) || i.status === "failed" ? Nt(i) : i.action_summary}</strong></div></section>
      <section class="preview"><ha-icon icon="mdi:eye-outline"></ha-icon><div><strong>What will happen</strong><span>${qi({ sequence: i.sequence, when: `At ${oe(i.execute_at, this.timeZone)}`, hasConditions: i.has_conditions, conditionFailure: i.condition_failure, overdue: Pt(i), validUntil: i.valid_until ? oe(i.valid_until, this.timeZone) : void 0 })}</span></div></section>
      ${i.description ? C`<p>${i.description}</p>` : O}
      <div class="detail-actions">
        ${["pending", "paused"].includes(i.status) ? C`<button class="primary" @click=${() => this.openEditor(i)}>Edit action</button><button @click=${() => {
      this.quickDialog = { job: i, kind: "reschedule" };
    }}>Change time</button>` : O}
      </div>
      ${i.status === "pending" ? C`<div class="snooze"><span>Snooze</span><div class="chips">${cr.map((t) => C`<button @click=${() => this.operate("snooze", i, { duration: { minutes: t } })}>+${t < 60 ? `${t} min` : "1 hour"}</button>`)}</div><button class="link" @click=${() => {
      this.quickDialog = { job: i, kind: "snooze" };
    }}>Custom</button></div>` : O}
      <details><summary>Additional information</summary><dl>
        ${Object.entries({
      "Job ID": i.id,
      Status: i.status,
      "Scheduled UTC": i.execute_at,
      "Don’t run after": i.valid_until ? `${oe(i.valid_until, this.timeZone)} (${i.valid_until})` : "—",
      Conditions: i.has_conditions ? `Yes — ${i.condition_failure === "skip" ? "skip this run" : i.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met` : "None",
      "Overdue behavior": Pt(i),
      Created: i.created_at,
      Modified: i.modified_at,
      Completed: i.completed_at || "—",
      Source: i.source,
      "Job key": i.job_key || "—",
      Tags: i.tags.join(", ") || "—",
      "Resolved targets": i.target_entities.join(", ") || "—",
      "Resolution hints": Ft(i).join(", ") || "—",
      Revision: String(i.revision),
      "Terminal reason": i.terminal_reason || "—",
      "Last error": i.last_error || "—"
    }).map(([t, n]) => C`<dt>${t}</dt><dd>${n}</dd>`)}
      </dl></details>
      <details><summary>Action sequence YAML</summary><pre>${ue(i.sequence)}</pre></details>
      ${i.has_conditions ? C`<details><summary>Execution conditions YAML</summary><pre>${ue(i.conditions)}</pre></details>` : O}
      <details><summary>Attribution and diagnostics</summary><pre>${JSON.stringify(i.attribution, null, 2)}</pre>${Object.keys(i.linkage).length ? C`<pre>${JSON.stringify(i.linkage, null, 2)}</pre>` : O}</details>
    </section></div>`;
  }
  editorConditionCount() {
    return this.conditionMode === "visual" ? this.visualConditions.length : this.previewYamlList(this.conditionsYaml, !0)?.length;
  }
  editorActionStatus() {
    if (this.editor?.mode !== "visual") return "YAML";
    const i = this.visualActions.length;
    return `${i} ${i === 1 ? "action" : "actions"}`;
  }
  editorScheduleStatus() {
    if (this.scheduleMode === "absolute") return "Date & time";
    const i = this.previewDelay === 1 ? this.previewUnit.replace(/s$/, "") : this.previewUnit;
    return `In ${this.previewDelay} ${i}`;
  }
  renderEditor() {
    const i = this.editor?.job, t = !i && this.creationKind === "run_for";
    return C`<div class="overlay"><form class="dialog editor-dialog" @submit=${(n) => this.saveEditor(n)}>
      <header class="editor-header"><h2>${i ? "Edit deferred action" : t ? "Run something for a while" : "Do something later"}</h2><button type="button" class="icon" title="Close" @click=${() => {
      this.editor = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      <div class="editor-body">
        ${this.nativeReady === !1 ? C`<p role="status">Home Assistant’s editors are unavailable. Use YAML or select targets below.</p>` : O}
        ${i ? O : C`<div class="segmented creation-kind"><button type="button" class=${this.creationKind === "later" ? "active" : ""} @click=${() => {
      this.creationKind = "later";
    }}>Do something later</button><button type="button" class=${t ? "active" : ""} @click=${() => {
      this.creationKind = "run_for";
    }}>Run something for a while</button></div>`}
        <label class="editor-name">Name<input name="name" required .value=${i?.name ?? ""} placeholder="Turn off office heater"></label>
        ${t ? this.renderRunForFields() : C`
          ${i ? O : this.renderScheduleFields()}
          <section class="editor-section action-editor"><div class="section-head"><div><h3>Actions</h3><small>What should Home Assistant do?</small></div><div class="section-tools"><span class="section-status">${this.editorActionStatus()}</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchActionMode()}>${this.editor?.mode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div></div>
            ${this.editor?.mode === "visual" ? this.nativeReady ? Qe(
      this.hass,
      "action",
      this.visualActions,
      (n) => {
        (!n || Array.isArray(n)) && (this.visualActions = n ?? []);
      },
      this.narrow
    ) : C`<p role="status">Loading Home Assistant editors…</p>` : C`<label>Action sequence YAML<textarea class="yaml" name="yaml" .value=${this.actionYaml} @input=${(n) => {
      this.actionYaml = n.currentTarget.value;
    }}></textarea><small>Enter a single action or a list of actions. Unknown fields are kept when switching views.</small></label>`}
            ${this.nativeReady === !1 ? this.renderFallbackTargets() : O}
          </section>
          ${this.renderNormalOptions(i)}
        `}
        <details class="editor-disclosure advanced developer-options"><summary><span class="disclosure-copy"><strong>Developer and automation options</strong><small>Job key, tags, and resolution hints</small></span><span class="disclosure-meta"><span class="section-status">Advanced</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
          <label>Job key<input name="job_key" .value=${this.jobKey} @input=${(n) => {
      this.jobKey = n.currentTarget.value;
    }}><small>Optional stable identifier for automations.</small></label>
          ${!i && this.jobKey.trim() ? C`<label>When another action has this job key<select name="conflict_mode"><option value="keep_all">Keep both actions</option><option value="replace_same_key">Replace the existing action</option><option value="cancel_same_key">Cancel the existing action</option><option value="reject_same_key">Do not create this action</option></select></label>` : O}
          <label>Tags<input name="tags" .value=${i?.tags.join(", ") ?? ""} placeholder="heating, office"><small>Separate tags with commas.</small></label>
          ${t ? O : C`<div class="hints">Resolution entity hints
            ${this.nativeReady ? Qe(
      this.hass,
      "entity",
      this.resolutionEntities,
      (n) => {
        this.resolutionEntities = n ?? [];
      },
      this.narrow
    ) : C`<input aria-label="Resolution entity hints" .value=${this.resolutionEntities.join(", ")}
                @change=${(n) => {
      this.resolutionEntities = n.currentTarget.value.split(",").map((s) => s.trim()).filter(Boolean);
    }}>`}
            <small>Use these to find a job without changing its targets.</small>
          </div>`}
        </div></details>
      </div>
      <footer class="editor-footer"><div class="editor-footer-preview"><ha-icon icon="mdi:eye-outline"></ha-icon><div><strong>Summary</strong><span>${this.editorPreview(i)}</span></div></div><div class="footer-actions"><button type="button" @click=${() => {
      this.editor = void 0;
    }}>Cancel</button><button class="primary" ?disabled=${this.busy}>${i ? "Save" : "Create"}</button></div></footer>
    </form></div>`;
  }
  renderScheduleFields() {
    return C`<section class="editor-section schedule-editor"><div class="section-head"><div><h3>When</h3><small>Choose when this action should run.</small></div><span class="section-status">${this.editorScheduleStatus()}</span></div><div class="segmented"><button type="button" class=${this.scheduleMode === "delay" ? "active" : ""} @click=${() => {
      this.scheduleMode = "delay";
    }}>After a delay</button><button type="button" class=${this.scheduleMode === "absolute" ? "active" : ""} @click=${() => {
      this.scheduleMode = "absolute";
    }}>At a date and time</button></div>
      ${this.scheduleMode === "delay" ? C`<div class="delay-row"><input name="delay_value" type="number" min="1" .value=${String(this.previewDelay)} @input=${(i) => {
      this.previewDelay = Number(i.currentTarget.value);
    }}><select name="delay_unit" .value=${this.previewUnit} @change=${(i) => {
      this.previewUnit = i.currentTarget.value;
    }}><option value="minutes">minutes</option><option value="hours">hours</option><option value="days">days</option></select></div><div class="chips">${[5, 15, 30, 60].map((i) => C`<button type="button" class=${this.previewUnit === "minutes" && this.previewDelay === i ? "active" : ""} @click=${() => {
      this.previewDelay = i, this.previewUnit = "minutes";
    }}>${i < 60 ? `${i} min` : "1 hour"}</button>`)}</div>` : C`<div class="two"><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label></div>`}
    </section>`;
  }
  renderRunForFields() {
    return C`<section class="editor-section run-for-editor"><div class="section-head"><div><h3>Run for</h3><small>Start something now, then automatically stop or reverse it later.</small></div><span class="section-status">${this.previewDelay} ${this.previewUnit}</span></div>
      <label>Description<textarea name="description"></textarea></label>
      <div class="run-target"><h4>Target</h4>
        ${this.nativeReady ? Qe(this.hass, "target", this.runForTarget, (i) => {
      this.runForTarget = i ?? {};
    }, this.narrow) : It(this.hass, this.runForTarget, (i) => {
      this.runForTarget = i;
    })}
        <small>Choose entities, devices or areas. The same entities receive both actions.</small>
      </div>
      <div class="two">
        ${this.renderService("Start action", this.runForStart, (i) => {
      this.runForStart = i, this.runForEnd = Yt[i] ?? "";
    })}
        ${this.renderService("End action", this.runForEnd, (i) => {
      this.runForEnd = i;
    })}
      </div>
      <label>Duration<div class="delay-row"><input name="delay_value" type="number" min="1" .value=${String(this.previewDelay)} @input=${(i) => {
      this.previewDelay = Number(i.currentTarget.value);
    }}><select name="delay_unit" .value=${this.previewUnit} @change=${(i) => {
      this.previewUnit = i.currentTarget.value;
    }}><option value="minutes">minutes</option><option value="hours">hours</option><option value="days">days</option></select></div></label>
      <div class="timeline"><div><span>Now</span><strong>${this.actionLabel(this.runForStart, this.runForTarget)}</strong></div><ha-icon icon="mdi:arrow-right"></ha-icon><div><span>After ${this.previewDelay} ${this.previewUnit}</span><strong>${this.actionLabel(this.runForEnd, this.runForTarget)}</strong></div></div>
    </section>`;
  }
  renderFallbackTargets() {
    const i = this.previewYamlList(this.actionYaml);
    if (!i || i.length !== 1) return O;
    const [t] = i;
    return !t || !(t.action || t.service) || t.entity_id || t.data && typeof t.data == "object" && "entity_id" in t.data || t.target && (typeof t.target != "object" || Array.isArray(t.target)) ? O : C`<details><summary>Choose action targets</summary>
      ${It(
      this.hass,
      t.target ?? {},
      (n) => {
        this.actionYaml = ue([{ ...t, target: n }]);
      }
    )}
    </details>`;
  }
  renderService(i, t, n) {
    const s = Object.entries(this.hass.services ?? {}).flatMap(([o, l]) => Object.keys(l).map((a) => `${o}.${a}`)).sort();
    return t && !s.includes(t) && s.unshift(t), C`<label>${i}<select aria-label=${i} required
      @change=${(o) => n(o.currentTarget.value)}>
      <option value="" .selected=${!t}>Choose an action</option>
      ${s.map((o) => C`<option value=${o} .selected=${o === t}>${o}</option>`)}
    </select></label>`;
  }
  renderNormalOptions(i) {
    const t = this.editorConditionCount(), n = t === void 0 ? "Check YAML" : t === 0 ? "None" : `${t} ${t === 1 ? "condition" : "conditions"}`, s = t === void 0 || t > 0, o = !!(i?.description || this.validUntil || this.overduePolicy);
    return C`
      <details class="editor-disclosure conditions-editor"><summary><span class="disclosure-copy"><strong>Conditions</strong><small>Only run this action when specific conditions are true.</small></span><span class="disclosure-meta"><span class="section-status">${n}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <div class="section-head"><span class="hint">Conditions are checked when the action is due.</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchConditionMode()}>${this.conditionMode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div>
        ${this.conditionMode === "visual" ? this.nativeReady ? Qe(
      this.hass,
      "condition",
      this.visualConditions,
      (l) => {
        (!l || Array.isArray(l)) && (this.visualConditions = l ?? []);
      },
      this.narrow
    ) : C`<p role="status">Loading Home Assistant editors…</p>` : C`<label>Conditions YAML<textarea class="yaml small-yaml" .value=${this.conditionsYaml} @input=${(l) => {
      this.conditionsYaml = l.currentTarget.value;
    }}></textarea><small>Existing and advanced Home Assistant conditions are preserved here.</small></label>`}
        ${s ? C`<label>If the conditions aren’t met<select name="condition_failure" .value=${this.conditionFailure} @change=${(l) => {
      this.conditionFailure = l.currentTarget.value;
    }}><option value="skip">Skip this run and keep it in history</option><option value="cancel">Cancel the action</option><option value="fail">Mark the action as failed</option></select></label>` : O}
      </div></details>
      <details class="editor-disclosure more-options"><summary><span class="disclosure-copy"><strong>More options</strong><small>Description, expiry, and offline behaviour</small></span><span class="disclosure-meta"><span class="section-status">${o ? "Configured" : "Optional"}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <label>Description<textarea name="description" .value=${i?.description ?? ""}></textarea></label>
        <label>Don’t run after<input name="valid_until" type="datetime-local" .value=${this.validUntil} @input=${(l) => {
      this.validUntil = l.currentTarget.value;
    }}><small>The action will never begin at or after this cutoff.</small></label>
        <label>If Home Assistant was offline when this was due<select name="overdue_policy" .value=${this.overduePolicy} @change=${(l) => {
      this.overduePolicy = l.currentTarget.value;
    }}><option value="">Use the integration default</option><option value="execute">Run it when Home Assistant comes back</option><option value="execute_within_grace">Run it only if it is less than the grace period late</option><option value="skip">Don’t run it</option></select></label>
        ${this.overduePolicy === "execute_within_grace" ? C`<label>Grace period (minutes)<input name="overdue_grace_minutes" type="number" min="0" .value=${this.overdueGraceMinutes} @input=${(l) => {
      this.overdueGraceMinutes = l.currentTarget.value;
    }} placeholder="Use integration default"><small>How late the action may be and still run.</small></label>` : C`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes}>`}
      </div></details>`;
  }
  async saveEditor(i) {
    i.preventDefault();
    const t = i.currentTarget, n = new FormData(t);
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const a = Number(n.get("delay_value")), p = String(n.get("delay_unit"));
        if (!Number.isFinite(a) || a <= 0) throw new ie("Duration must be greater than zero");
        if (!this.runForStart || !this.runForEnd || !Object.values(this.runForTarget).some((m) => m?.length)) throw new ie("Choose a target, start action, and end action");
        this.busy = !0, await qn(this.hass, {
          name: String(n.get("name")),
          description: String(n.get("description") ?? "") || void 0,
          duration: { [p]: a },
          start_action: this.runForStart,
          end_action: this.runForEnd,
          target: this.runForTarget,
          job_key: String(n.get("job_key") ?? "") || void 0,
          tags: String(n.get("tags") ?? "").split(",").map((m) => m.trim()).filter(Boolean),
          conflict_mode: String(n.get("conflict_mode") ?? "keep_all")
        }), await this.refresh(), this.editor = void 0;
        return;
      }
      const s = this.editor?.mode === "visual" ? this.visualActions : Te(this.actionYaml);
      if (!s.length) throw new ie("Add at least one action.");
      const o = this.conditionMode === "visual" ? this.visualConditions : Te(this.conditionsYaml, !0), l = {
        name: String(n.get("name")),
        description: String(n.get("description") ?? "") || void 0,
        job_key: String(n.get("job_key") ?? "") || void 0,
        tags: String(n.get("tags") ?? "").split(",").map((a) => a.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence: s,
        conditions: o,
        condition_failure: String(n.get("condition_failure") ?? "skip"),
        overdue_policy: String(n.get("overdue_policy") ?? "") || null,
        overdue_grace: String(n.get("overdue_grace_minutes") ?? "") ? { minutes: Number(n.get("overdue_grace_minutes")) } : null,
        valid_until: this.validUntil ? this.localWallTimeToIso(this.validUntil) : null
      };
      if (!Array.isArray(l.conditions)) throw new ie("Conditions YAML must be a list");
      if (this.busy = !0, this.editor?.job) await Yn(this.hass, { job_id: this.editor.job.id, expected_revision: this.editor.job.revision, ...l });
      else {
        let a;
        if (this.scheduleMode === "absolute") {
          const p = String(n.get("date")), m = String(n.get("time"));
          a = { execute_at: this.localWallTimeToIso(`${p}T${m}`) };
        } else {
          const p = Number(n.get("delay_value")), m = String(n.get("delay_unit"));
          if (!Number.isFinite(p) || p <= 0) throw new ie("Delay must be greater than zero");
          a = { delay: { [m]: p } };
        }
        await Un(this.hass, { ...l, ...a, conflict_mode: String(n.get("conflict_mode") ?? "keep_all") });
      }
      this.editor = void 0;
    } catch (s) {
      this.setError(s);
    } finally {
      this.busy = !1;
    }
  }
  switchActionMode() {
    if (this.editor)
      try {
        this.editor.mode === "visual" ? (this.actionYaml = ue(this.visualActions), this.editor = { ...this.editor, mode: "yaml" }) : (this.visualActions = Te(this.actionYaml), this.editor = { ...this.editor, mode: "visual" });
      } catch (i) {
        this.setError(i);
      }
  }
  switchConditionMode() {
    try {
      this.conditionMode === "visual" ? (this.conditionsYaml = ue(this.visualConditions), this.conditionMode = "yaml") : (this.visualConditions = Te(this.conditionsYaml, !0), this.conditionMode = "visual");
    } catch (i) {
      this.setError(i);
    }
  }
  actionLabel(i, t) {
    const n = i.split(".").pop()?.replaceAll("_", " ") ?? "Run action", s = t.entity_id ?? t.device_id ?? t.area_id ?? t.floor_id ?? t.label_id, l = (Array.isArray(s) ? s[0] : s)?.split(".").pop()?.replaceAll("_", " ");
    return `${n.charAt(0).toUpperCase()}${n.slice(1)}${l ? ` ${l}` : ""}`;
  }
  editorPreview(i) {
    const t = this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !i) return qi({ sequence: [], when: "Now", runFor: { start: this.runForStart, end: this.runForEnd, duration: `${this.previewDelay} ${this.previewUnit}` } });
    if (!t) return "Preview unavailable until the action YAML is a valid list.";
    const n = this.conditionMode === "visual" ? this.visualConditions : this.previewYamlList(this.conditionsYaml, !0);
    return n ? qi({
      sequence: t,
      when: i ? `Scheduled for ${oe(i.execute_at, this.timeZone)}` : this.scheduleMode === "delay" ? `In ${this.previewDelay} ${this.previewUnit}` : "At the selected date and time",
      hasConditions: n.length > 0,
      conditionFailure: this.conditionFailure,
      overdue: this.previewOverdueLabel(),
      validUntil: this.validUntil ? this.previewValidUntil() : void 0
    }) : "Preview unavailable until the conditions YAML is a valid list.";
  }
  previewYamlList(i, t = !1) {
    try {
      return Te(i, t);
    } catch {
      return;
    }
  }
  previewOverdueLabel() {
    return this.overduePolicy ? this.overduePolicy === "execute" ? "Run when Home Assistant comes back" : this.overduePolicy === "skip" ? "Don’t run when Home Assistant comes back" : this.overdueGraceMinutes ? `Run only if less than ${this.overdueGraceMinutes} minutes late` : "Run only within the configured grace period" : "Offline handling follows the integration default";
  }
  localWallTimeToIso(i) {
    try {
      return qt(i, this.timeZone);
    } catch {
      throw new ie(`Choose a valid date and time in the Home Assistant timezone (${this.timeZone}).`);
    }
  }
  previewValidUntil() {
    try {
      return oe(qt(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return;
    }
  }
  renderQuickDialog() {
    const i = this.quickDialog;
    if (!i) return O;
    const t = { reschedule: "Reschedule action", extend: "Change remaining time", snooze: "Snooze action", duplicate: de(i.job.status) ? "Schedule action again" : "Duplicate action" };
    return C`<div class="overlay"><form class="dialog small" @submit=${(n) => this.submitQuickDialog(n)}><header><h2>${t[i.kind]}</h2><button type="button" class="icon" @click=${() => {
      this.quickDialog = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      ${i.kind === "reschedule" ? C`<div class="two"><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label></div>` : C`<label>${i.kind === "extend" ? "Minutes to add (negative reduces time)" : i.kind === "snooze" ? "Minutes to snooze" : "Run the copy in how many minutes?"}<input name="minutes" type="number" min=${i.kind === "extend" ? O : "1"} .value=${i.kind === "extend" ? "15" : "20"} required></label>`}
      <footer><button type="button" @click=${() => {
      this.quickDialog = void 0;
    }}>Cancel</button><button class="primary">${i.kind === "duplicate" ? de(i.job.status) ? "Schedule again" : "Duplicate" : "Apply"}</button></footer></form></div>`;
  }
  async submitQuickDialog(i) {
    i.preventDefault();
    const t = this.quickDialog;
    if (!t) return;
    const n = new FormData(i.currentTarget);
    if (t.kind === "reschedule")
      try {
        const s = this.localWallTimeToIso(`${String(n.get("date"))}T${String(n.get("time"))}`);
        await this.operate("reschedule", t.job, { execute_at: s });
      } catch (s) {
        this.setError(s);
        return;
      }
    else {
      const s = Number(n.get("minutes"));
      if (!Number.isFinite(s) || (["duplicate", "snooze"].includes(t.kind) ? s <= 0 : s === 0)) {
        this.error = "Enter a valid number of minutes";
        return;
      }
      await this.operate(t.kind, t.job, ["extend", "snooze"].includes(t.kind) ? { duration: { minutes: s } } : { delay: { minutes: s } });
    }
    this.quickDialog = void 0;
  }
  renderConfirmation() {
    const i = this.confirmAction;
    if (!i) return O;
    const t = i.operation === "delete", n = i.operation === "cancel", s = t ? "Delete this record permanently?" : n ? "Cancel this deferred action?" : "Run this action now?", o = t ? "This permanently removes the record and its history. This cannot be undone." : n ? "The action will not run, but the cancelled record will remain in history." : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return C`<div class="overlay" @click=${() => {
      this.confirmAction = void 0;
    }}><section class="dialog small confirmation" role="alertdialog" aria-modal="true" @click=${(l) => l.stopPropagation()}>
      <header><h2>${s}</h2><button class="icon" title="Close" @click=${() => {
      this.confirmAction = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      <p><strong>${i.job.name}</strong></p><p>${o}</p>
      <footer><button @click=${() => {
      this.confirmAction = void 0;
    }}>Keep it</button><button class=${t ? "danger" : n ? "warning" : "primary"} ?disabled=${this.busy} @click=${async () => {
      const l = this.confirmAction;
      this.confirmAction = void 0, l && await this.performOperation(l.operation, l.job);
    }}>${t ? "Delete permanently" : n ? "Cancel action" : "Run now"}</button></footer>
    </section></div>`;
  }
  render() {
    const i = this.visibleJobs(), t = i.filter((l) => ["pending", "paused", "executing"].includes(l.status)), n = i.filter((l) => !["pending", "paused", "executing"].includes(l.status)), s = sr(t, /* @__PURE__ */ new Date(), this.timeZone), o = [...new Set(this.jobs.flatMap((l) => l.tags))].sort();
    return C`<ha-card>
      <header class="top"><h1>Deferred Actions</h1><div class="create-actions"><button @click=${() => this.openRunFor()}><ha-icon icon="mdi:timer-play-outline"></ha-icon>Run for a while</button><button class="primary" @click=${() => this.openEditor()}><ha-icon icon="mdi:clock-plus-outline"></ha-icon>Do something later</button></div></header>
      ${this.error ? C`<div class="banner"><div>${this.error}${this.errorDetails ? C`<details><summary>Technical details</summary><code>${this.errorDetails}</code></details>` : O}</div><button class="icon" @click=${() => {
      this.error = void 0, this.errorDetails = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></div>` : O}
      <nav>${["Pending", "Paused", "Failed", "History"].map((l) => C`<button class=${this.tab === l ? "active" : ""} @click=${() => {
      this.tab = l;
    }}>${l}<span>${l === "Pending" ? this.summary.pending : l === "Paused" ? this.summary.paused : l === "Failed" ? this.summary.failed : ""}</span></button>`)}<button class=${this.tab === "All" ? "active" : ""} title="All actions" @click=${() => {
      this.tab = "All";
    }}><ha-icon icon="mdi:format-list-bulleted"></ha-icon></button></nav>
      <section class="next"><ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary.next_execution_local ? C`<small>${oe(this.summary.next_execution_local, this.timeZone)} · ${Ui(this.summary.next_execution_local)}</small>` : O}</section>
      <section class="queue-tools"><label><ha-icon icon="mdi:magnify"></ha-icon><input type="search" placeholder="Search name, key, tags, or targets" .value=${this.search} @input=${(l) => {
      this.search = l.currentTarget.value;
    }}></label><select aria-label="Filter by tag" .value=${this.tagFilter} @change=${(l) => {
      this.tagFilter = l.currentTarget.value;
    }}><option value="">All tags</option>${o.map((l) => C`<option value=${l}>${l}</option>`)}</select></section>
      <main>${i.length ? C`${s.map((l) => C`<section class="queue-group"><h2>${l.label}<span>${l.jobs.length}</span></h2>${l.jobs.map((a) => this.renderJob(a))}</section>`)}${n.length ? C`<section class="queue-group">${t.length ? C`<h2>${this.tab === "History" ? "History" : "Other"}<span>${n.length}</span></h2>` : O}${n.map((l) => this.renderJob(l))}</section>` : O}` : C`<div class="empty"><ha-icon icon="mdi:calendar-check"></ha-icon><p>No matching ${this.tab.toLowerCase()} deferred actions.</p></div>`}</main>
      ${this.selected ? this.renderDetails(this.selected) : O}${this.editor ? this.renderEditor() : O}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }
};
L.styles = hn`
    ha-selector {display: block; min-width: 0; margin: 12px 0}
    .run-target h4 {margin-bottom: 4px}
    .fallback-target {display: grid; grid-template-columns: repeat(auto-fit,minmax(170px,1fr)); gap: 12px}
    :host{display:block;isolation:isolate;color:var(--primary-text-color);background:var(--primary-background-color);min-height:100vh}ha-card{max-width:980px;margin:24px auto;padding:24px;background:var(--card-background-color);box-sizing:border-box}.top{display:flex;justify-content:space-between;align-items:center;gap:16px}.top h1{margin:0;font-size:28px}.create-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--divider-color);border-radius:10px;padding:9px 12px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer}button.primary{background:var(--primary-color);color:var(--text-primary-color);border-color:var(--primary-color)}button.danger{color:var(--error-color)}button.warning{color:var(--warning-color)}button.quiet,button.icon,button.link{background:none}button.icon{padding:8px;border:0}button.link{border:0;color:var(--primary-color);padding:4px}button:disabled{opacity:.5}nav{display:flex;align-items:end;gap:4px;overflow:auto;border-bottom:1px solid var(--divider-color);margin-top:20px}nav button{border:0;background:none;border-radius:0}nav button span{min-width:20px;padding:2px 6px;border-radius:999px;background:var(--secondary-background-color);font-size:12px}nav button.active{color:var(--primary-color);border-bottom:3px solid var(--primary-color)}.next{display:flex;align-items:center;gap:8px;padding:12px 4px;color:var(--secondary-text-color)}.next strong{color:var(--primary-text-color)}.next small{margin-left:auto}main{display:flex;flex-direction:column;border-top:1px solid var(--divider-color)}.job{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:16px 4px;border-bottom:1px solid var(--divider-color);cursor:pointer}.job:hover{background:var(--secondary-background-color)}.job-icon{color:var(--primary-color)}.job-head{display:flex;align-items:center;gap:8px}.job h3{margin:0;font-size:16px}.job p{margin:5px 0 0;color:var(--secondary-text-color)}.job p.outcome{color:var(--primary-text-color);font-weight:500}.time{color:var(--secondary-text-color);font-size:13px;margin-top:4px}.status{font-size:12px;border-radius:999px;padding:3px 7px;background:var(--secondary-background-color);text-transform:capitalize}.status.failed{color:var(--error-color)}.row-actions{display:flex;align-items:center;gap:4px}.row-actions ha-icon{--mdc-icon-size:18px}.menu-wrap{position:relative}.menu{position:absolute;z-index:4;right:0;top:100%;display:flex;flex-direction:column;min-width:210px;padding:6px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;box-shadow:var(--ha-card-box-shadow,0 4px 14px rgba(0,0,0,.2))}.menu button{justify-content:flex-start;border:0;background:none}.queue-tools{display:flex;gap:10px;margin:4px 0 12px}.queue-tools label{display:flex;align-items:center;gap:8px;flex:1;border:1px solid var(--divider-color);border-radius:10px;padding:0 10px}.queue-tools input,.queue-tools select{font:inherit;color:var(--primary-text-color);background:transparent;border:0;padding:10px;min-width:0}.queue-tools select{border:1px solid var(--divider-color);border-radius:10px}.queue-group>h2{display:flex;gap:8px;align-items:center;margin:18px 4px 4px;font-size:14px;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.04em}.queue-group>h2 span{font-size:11px;border-radius:999px;padding:2px 6px;background:var(--secondary-background-color)}.error,.banner{color:var(--error-color);padding:10px;background:color-mix(in srgb,var(--error-color) 10%,transparent);border-radius:10px}.error.compact{margin-top:8px}.banner{display:flex;justify-content:space-between;margin:12px 0}.banner details{color:var(--secondary-text-color);font-size:12px}.empty{text-align:center;padding:56px;color:var(--secondary-text-color)}.empty ha-icon{--mdc-icon-size:48px}.overlay{position:fixed;z-index:10;inset:0;background:rgba(0,0,0,.48);display:grid;place-items:center;padding:16px}.dialog{width:min(620px,100%);max-height:90vh;overflow:auto;background:var(--card-background-color);border-radius:16px;padding:20px;box-sizing:border-box}.dialog.wide{width:min(820px,100%)}.dialog.small{width:min(480px,100%)}.dialog header,.dialog footer,.section-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.dialog header h2,.section-head h3{margin:0}.dialog header>div{display:flex;align-items:center;gap:10px}.dialog label{display:flex;flex-direction:column;gap:6px;margin:14px 0}.dialog label.checkbox{flex-direction:row;align-items:center}.dialog input,.dialog textarea,.dialog select{font:inherit;padding:10px;border:1px solid var(--divider-color);border-radius:8px;color:var(--primary-text-color);background:var(--primary-background-color)}.dialog textarea{min-height:70px}.dialog textarea.yaml{min-height:260px;font-family:monospace}.dialog textarea.small-yaml{min-height:150px}.dialog textarea.typed-yaml{min-height:48px;font-family:monospace}.dialog footer{margin-top:20px;justify-content:flex-end}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}fieldset,.action-editor,.advanced,.normal-options{border:1px solid var(--divider-color);border-radius:12px;padding:14px;margin-top:16px}.segmented,.delay-row,.chips,.detail-actions{display:flex;gap:8px}.creation-kind{margin:16px 0}.segmented button{flex:1}.segmented .active{border-color:var(--primary-color);color:var(--primary-color)}.delay-row input{flex:1;min-width:0}.delay-row select{min-width:130px}.chips{flex-wrap:wrap;margin-top:10px}.chips button{padding:6px 9px}.advanced summary,details summary{cursor:pointer;font-weight:600}.visual-card{border:1px solid var(--divider-color);border-radius:10px;padding:12px;margin:12px 0;background:var(--primary-background-color)}.sequence.depth-1,.conditions.depth-1,.sequence.depth-2,.conditions.depth-2,.sequence.depth-3,.conditions.depth-3{border-left:3px solid color-mix(in srgb,var(--primary-color) 35%,var(--divider-color));padding-left:10px}.branch{border:1px dashed var(--divider-color);border-radius:10px;padding:10px;margin:10px 0}.branch h4,.block h4{margin:8px 0}.yaml-required{border-radius:8px;padding:10px;background:color-mix(in srgb,var(--warning-color) 9%,transparent)}.yaml-required p,.hint{color:var(--secondary-text-color)}.yaml-required pre{max-height:180px}.data-row{display:grid;grid-template-columns:minmax(120px,1fr) 110px minmax(140px,1fr) auto;gap:8px;align-items:center;margin:8px 0}.null-value{padding:10px;color:var(--secondary-text-color);font-style:italic}.weekdays{display:flex;flex-wrap:wrap;gap:8px}.weekdays label{flex-direction:row;margin:0;padding:7px 9px;border:1px solid var(--divider-color);border-radius:8px}.preview{display:flex;gap:12px;align-items:center;padding:14px;margin-top:16px;border-radius:12px;background:color-mix(in srgb,var(--primary-color) 9%,transparent)}.preview div{display:flex;flex-direction:column;gap:3px}.timeline{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px}.timeline div{display:flex;flex-direction:column;padding:12px;border-radius:10px;background:var(--secondary-background-color)}.timeline span{color:var(--secondary-text-color);font-size:12px}.detail-summary{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}.detail-summary>div{display:flex;flex-direction:column;gap:4px;padding:14px;border:1px solid var(--divider-color);border-radius:12px}.detail-summary span,.detail-summary small{color:var(--secondary-text-color)}details{margin-top:14px}dl{display:grid;grid-template-columns:minmax(130px,auto) 1fr;gap:8px 16px}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere}pre{padding:12px;overflow:auto;background:var(--secondary-background-color);border-radius:10px;white-space:pre-wrap}.editor-dialog{width:min(1000px,100%);padding:0}.editor-header{position:sticky;z-index:3;top:0;padding:22px 28px;background:var(--card-background-color);border-bottom:1px solid var(--divider-color)}.editor-body{padding:0 28px 24px}.editor-name{margin:20px 0 4px}.editor-section{margin-top:20px;padding:22px 0 0;border-top:1px solid var(--divider-color)}.editor-section>.section-head{margin-bottom:16px}.section-head>div:first-child,.disclosure-copy,.editor-footer-preview div{display:flex;flex-direction:column;gap:3px}.section-head small,.disclosure-copy small,.editor-footer-preview span{color:var(--secondary-text-color);font-weight:400}.section-tools,.disclosure-meta,.footer-actions{display:flex;align-items:center;gap:10px}.section-status{display:inline-flex;align-items:center;white-space:nowrap;padding:4px 8px;border-radius:999px;background:var(--secondary-background-color);color:var(--secondary-text-color);font-size:12px;font-weight:500}.editor-mode-toggle{font-size:13px}.action-editor,.advanced{border:0;border-radius:0;padding:22px 0 0}.action-editor .visual-card{padding:18px;margin:14px 0}.chips button.active{border-color:var(--primary-color);color:var(--primary-color)}.editor-disclosure{margin-top:0;padding:0;border:0;border-top:1px solid var(--divider-color);border-radius:0}.editor-disclosure>summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 0;list-style:none}.editor-disclosure>summary::-webkit-details-marker{display:none}.editor-disclosure>summary::marker{content:""}.disclosure-copy{min-width:0}.disclosure-copy strong{font-size:16px}.disclosure-copy small{font-size:13px}.disclosure-meta ha-icon{transition:transform .16s ease}.editor-disclosure[open] .disclosure-meta ha-icon{transform:rotate(180deg)}.disclosure-body{padding:0 0 22px}.disclosure-body>.section-head{margin:0 0 10px}.editor-footer{position:sticky;z-index:3;bottom:0;margin:0;padding:14px 28px;display:flex;align-items:center;gap:20px;background:var(--card-background-color);border-top:1px solid var(--divider-color);box-shadow:0 -8px 24px rgba(0,0,0,.12)}.editor-footer-preview{display:flex;align-items:center;gap:10px;flex:1;min-width:0}.editor-footer-preview ha-icon{flex:none;color:var(--primary-color)}.editor-footer-preview span{font-size:13px;line-height:1.35}.footer-actions{flex:none}@media(max-width:700px){ha-card{margin:0;padding:16px;min-height:100vh;border-radius:0}.top{align-items:flex-start;flex-direction:column}.create-actions{width:100%}.create-actions button{flex:1}.top h1{font-size:24px}.next{flex-wrap:wrap}.next small{width:100%;margin-left:32px}.queue-tools{flex-direction:column}.job{grid-template-columns:auto 1fr}.row-actions{grid-column:2}.row-actions .quiet{flex:1}.overlay{padding:0}.dialog{width:100%;height:100%;max-height:none;border-radius:0}.two,.detail-summary,.timeline{grid-template-columns:1fr}.timeline>ha-icon{transform:rotate(90deg);justify-self:center}.data-row{grid-template-columns:1fr auto}.data-row input,.data-row select,.data-row .null-value{grid-column:1}.data-row button{grid-column:2;grid-row:1/4}.creation-kind{flex-direction:column}dl{grid-template-columns:1fr}dd{margin-bottom:8px}}@media(max-width:700px){.editor-dialog{height:100%;max-height:none;border-radius:0}.editor-header{padding:16px}.editor-body{padding:0 16px 20px}.editor-section>.section-head{align-items:flex-start;flex-wrap:wrap}.section-tools{width:100%;justify-content:space-between}.editor-disclosure>summary{padding:16px 0}.disclosure-meta{gap:6px}.editor-footer{padding:12px 16px;gap:10px;align-items:stretch;flex-direction:column}.editor-footer-preview{align-items:flex-start}.footer-actions{justify-content:flex-end}.footer-actions button{flex:1}}
  `;
D([
  Ji({ attribute: !1 })
], L.prototype, "hass", 2);
D([
  F()
], L.prototype, "jobs", 2);
D([
  F()
], L.prototype, "summary", 2);
D([
  F()
], L.prototype, "tab", 2);
D([
  F()
], L.prototype, "selected", 2);
D([
  F()
], L.prototype, "editor", 2);
D([
  F()
], L.prototype, "creationKind", 2);
D([
  F()
], L.prototype, "scheduleMode", 2);
D([
  Ji({ type: Boolean })
], L.prototype, "narrow", 2);
D([
  F()
], L.prototype, "nativeReady", 2);
D([
  F()
], L.prototype, "visualActions", 2);
D([
  F()
], L.prototype, "resolutionEntities", 2);
D([
  F()
], L.prototype, "actionYaml", 2);
D([
  F()
], L.prototype, "conditionMode", 2);
D([
  F()
], L.prototype, "visualConditions", 2);
D([
  F()
], L.prototype, "conditionsYaml", 2);
D([
  F()
], L.prototype, "conditionFailure", 2);
D([
  F()
], L.prototype, "overduePolicy", 2);
D([
  F()
], L.prototype, "overdueGraceMinutes", 2);
D([
  F()
], L.prototype, "validUntil", 2);
D([
  F()
], L.prototype, "runForTarget", 2);
D([
  F()
], L.prototype, "runForStart", 2);
D([
  F()
], L.prototype, "runForEnd", 2);
D([
  F()
], L.prototype, "jobKey", 2);
D([
  F()
], L.prototype, "previewDelay", 2);
D([
  F()
], L.prototype, "previewUnit", 2);
D([
  F()
], L.prototype, "confirmAction", 2);
D([
  F()
], L.prototype, "errorDetails", 2);
D([
  F()
], L.prototype, "menuJobId", 2);
D([
  F()
], L.prototype, "quickDialog", 2);
D([
  F()
], L.prototype, "error", 2);
D([
  F()
], L.prototype, "busy", 2);
D([
  F()
], L.prototype, "search", 2);
D([
  F()
], L.prototype, "tagFilter", 2);
L = D([
  Nn("deferred-actions-panel")
], L);
export {
  L as DeferredActionsPanel
};
