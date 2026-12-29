const ti = globalThis, zi = ti.ShadowRoot && (ti.ShadyCSS === void 0 || ti.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Ki = /* @__PURE__ */ Symbol(), Xi = /* @__PURE__ */ new WeakMap();
let Bt = class {
  constructor(t, n, o) {
    if (this._$cssResult$ = !0, o !== Ki) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = n;
  }
  get styleSheet() {
    let t = this.o;
    const n = this.t;
    if (zi && t === void 0) {
      const o = n !== void 0 && n.length === 1;
      o && (t = Xi.get(n)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), o && Xi.set(n, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const fn = (i) => new Bt(typeof i == "string" ? i : i + "", void 0, Ki), mn = (i, ...t) => {
  const n = i.length === 1 ? i[0] : t.reduce((o, s, a) => o + ((l) => {
    if (l._$cssResult$ === !0) return l.cssText;
    if (typeof l == "number") return l;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + l + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + i[a + 1], i[0]);
  return new Bt(n, i, Ki);
}, gn = (i, t) => {
  if (zi) i.adoptedStyleSheets = t.map((n) => n instanceof CSSStyleSheet ? n : n.styleSheet);
  else for (const n of t) {
    const o = document.createElement("style"), s = ti.litNonce;
    s !== void 0 && o.setAttribute("nonce", s), o.textContent = n.cssText, i.appendChild(o);
  }
}, et = zi ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((t) => {
  let n = "";
  for (const o of t.cssRules) n += o.cssText;
  return fn(n);
})(i) : i;
const { is: yn, defineProperty: vn, getOwnPropertyDescriptor: bn, getOwnPropertyNames: xn, getOwnPropertySymbols: _n, getPrototypeOf: wn } = Object, si = globalThis, it = si.trustedTypes, $n = it ? it.emptyScript : "", An = si.reactiveElementPolyfillSupport, Me = (i, t) => i, ri = { toAttribute(i, t) {
  switch (t) {
    case Boolean:
      i = i ? $n : null;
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
} }, Gi = (i, t) => !yn(i, t), tt = { attribute: !0, type: String, converter: ri, reflect: !1, useDefault: !1, hasChanged: Gi };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), si.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let ve = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, n = tt) {
    if (n.state && (n.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((n = Object.create(n)).wrapped = !0), this.elementProperties.set(t, n), !n.noAccessor) {
      const o = /* @__PURE__ */ Symbol(), s = this.getPropertyDescriptor(t, o, n);
      s !== void 0 && vn(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, n, o) {
    const { get: s, set: a } = bn(this.prototype, t) ?? { get() {
      return this[n];
    }, set(l) {
      this[n] = l;
    } };
    return { get: s, set(l) {
      const p = s?.call(this);
      a?.call(this, l), this.requestUpdate(t, p, o);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? tt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Me("elementProperties"))) return;
    const t = wn(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Me("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Me("properties"))) {
      const n = this.properties, o = [...xn(n), ..._n(n)];
      for (const s of o) this.createProperty(s, n[s]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const n = litPropertyMetadata.get(t);
      if (n !== void 0) for (const [o, s] of n) this.elementProperties.set(o, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [n, o] of this.elementProperties) {
      const s = this._$Eu(n, o);
      s !== void 0 && this._$Eh.set(s, n);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const n = [];
    if (Array.isArray(t)) {
      const o = new Set(t.flat(1 / 0).reverse());
      for (const s of o) n.unshift(et(s));
    } else t !== void 0 && n.push(et(t));
    return n;
  }
  static _$Eu(t, n) {
    const o = n.attribute;
    return o === !1 ? void 0 : typeof o == "string" ? o : typeof t == "string" ? t.toLowerCase() : void 0;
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
    for (const o of n.keys()) this.hasOwnProperty(o) && (t.set(o, this[o]), delete this[o]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return gn(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, n, o) {
    this._$AK(t, o);
  }
  _$ET(t, n) {
    const o = this.constructor.elementProperties.get(t), s = this.constructor._$Eu(t, o);
    if (s !== void 0 && o.reflect === !0) {
      const a = (o.converter?.toAttribute !== void 0 ? o.converter : ri).toAttribute(n, o.type);
      this._$Em = t, a == null ? this.removeAttribute(s) : this.setAttribute(s, a), this._$Em = null;
    }
  }
  _$AK(t, n) {
    const o = this.constructor, s = o._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const a = o.getPropertyOptions(s), l = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : ri;
      this._$Em = s;
      const p = l.fromAttribute(n, a.type);
      this[s] = p ?? this._$Ej?.get(s) ?? p, this._$Em = null;
    }
  }
  requestUpdate(t, n, o, s = !1, a) {
    if (t !== void 0) {
      const l = this.constructor;
      if (s === !1 && (a = this[t]), o ??= l.getPropertyOptions(t), !((o.hasChanged ?? Gi)(a, n) || o.useDefault && o.reflect && a === this._$Ej?.get(t) && !this.hasAttribute(l._$Eu(t, o)))) return;
      this.C(t, n, o);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, n, { useDefault: o, reflect: s, wrapped: a }, l) {
    o && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, l ?? n ?? this[t]), a !== !0 || l !== void 0) || (this._$AL.has(t) || (this.hasUpdated || o || (n = void 0), this._$AL.set(t, n)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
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
        for (const [s, a] of this._$Ep) this[s] = a;
        this._$Ep = void 0;
      }
      const o = this.constructor.elementProperties;
      if (o.size > 0) for (const [s, a] of o) {
        const { wrapped: l } = a, p = this[s];
        l !== !0 || this._$AL.has(s) || p === void 0 || this.C(s, void 0, a, p);
      }
    }
    let t = !1;
    const n = this._$AL;
    try {
      t = this.shouldUpdate(n), t ? (this.willUpdate(n), this._$EO?.forEach((o) => o.hostUpdate?.()), this.update(n)) : this._$EM();
    } catch (o) {
      throw t = !1, this._$EM(), o;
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
ve.elementStyles = [], ve.shadowRootOptions = { mode: "open" }, ve[Me("elementProperties")] = /* @__PURE__ */ new Map(), ve[Me("finalized")] = /* @__PURE__ */ new Map(), An?.({ ReactiveElement: ve }), (si.reactiveElementVersions ??= []).push("2.1.2");
const ji = globalThis, nt = (i) => i, oi = ji.trustedTypes, rt = oi ? oi.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, zt = "$lit$", ae = `lit$${Math.random().toFixed(9).slice(2)}$`, Kt = "?" + ae, kn = `<${Kt}>`, pe = document, Ie = () => pe.createComment(""), Le = (i) => i === null || typeof i != "object" && typeof i != "function", Ji = Array.isArray, Sn = (i) => Ji(i) || typeof i?.[Symbol.iterator] == "function", yi = `[ \t
\f\r]`, Ee = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ot = /-->/g, st = />/g, ue = RegExp(`>|${yi}(?:([^\\s"'>=/]+)(${yi}*=${yi}*(?:[^ \t
\f\r"'\`<>=]|("|')|))|$)`, "g"), at = /'/g, lt = /"/g, Gt = /^(?:script|style|textarea|title)$/i, Cn = (i) => (t, ...n) => ({ _$litType$: i, strings: t, values: n }), C = Cn(1), be = /* @__PURE__ */ Symbol.for("lit-noChange"), M = /* @__PURE__ */ Symbol.for("lit-nothing"), ct = /* @__PURE__ */ new WeakMap(), he = pe.createTreeWalker(pe, 129);
function jt(i, t) {
  if (!Ji(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return rt !== void 0 ? rt.createHTML(t) : t;
}
const En = (i, t) => {
  const n = i.length - 1, o = [];
  let s, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", l = Ee;
  for (let p = 0; p < n; p++) {
    const g = i[p];
    let c, d, f = -1, k = 0;
    for (; k < g.length && (l.lastIndex = k, d = l.exec(g), d !== null); ) k = l.lastIndex, l === Ee ? d[1] === "!--" ? l = ot : d[1] !== void 0 ? l = st : d[2] !== void 0 ? (Gt.test(d[2]) && (s = RegExp("</" + d[2], "g")), l = ue) : d[3] !== void 0 && (l = ue) : l === ue ? d[0] === ">" ? (l = s ?? Ee, f = -1) : d[1] === void 0 ? f = -2 : (f = l.lastIndex - d[2].length, c = d[1], l = d[3] === void 0 ? ue : d[3] === '"' ? lt : at) : l === lt || l === at ? l = ue : l === ot || l === st ? l = Ee : (l = ue, s = void 0);
    const I = l === ue && i[p + 1].startsWith("/>") ? " " : "";
    a += l === Ee ? g + kn : f >= 0 ? (o.push(c), g.slice(0, f) + zt + g.slice(f) + ae + I) : g + ae + (f === -2 ? p : I);
  }
  return [jt(i, a + (i[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), o];
};
class Ne {
  constructor({ strings: t, _$litType$: n }, o) {
    let s;
    this.parts = [];
    let a = 0, l = 0;
    const p = t.length - 1, g = this.parts, [c, d] = En(t, n);
    if (this.el = Ne.createElement(c, o), he.currentNode = this.el.content, n === 2 || n === 3) {
      const f = this.el.content.firstChild;
      f.replaceWith(...f.childNodes);
    }
    for (; (s = he.nextNode()) !== null && g.length < p; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const f of s.getAttributeNames()) if (f.endsWith(zt)) {
          const k = d[l++], I = s.getAttribute(f).split(ae), Y = /([.?@])?(.*)/.exec(k);
          g.push({ type: 1, index: a, name: Y[2], strings: I, ctor: Y[1] === "." ? On : Y[1] === "?" ? Mn : Y[1] === "@" ? Rn : ai }), s.removeAttribute(f);
        } else f.startsWith(ae) && (g.push({ type: 6, index: a }), s.removeAttribute(f));
        if (Gt.test(s.tagName)) {
          const f = s.textContent.split(ae), k = f.length - 1;
          if (k > 0) {
            s.textContent = oi ? oi.emptyScript : "";
            for (let I = 0; I < k; I++) s.append(f[I], Ie()), he.nextNode(), g.push({ type: 2, index: ++a });
            s.append(f[k], Ie());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Kt) g.push({ type: 2, index: a });
      else {
        let f = -1;
        for (; (f = s.data.indexOf(ae, f + 1)) !== -1; ) g.push({ type: 7, index: a }), f += ae.length - 1;
      }
      a++;
    }
  }
  static createElement(t, n) {
    const o = pe.createElement("template");
    return o.innerHTML = t, o;
  }
}
function xe(i, t, n = i, o) {
  if (t === be) return t;
  let s = o !== void 0 ? n._$Co?.[o] : n._$Cl;
  const a = Le(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== a && (s?._$AO?.(!1), a === void 0 ? s = void 0 : (s = new a(i), s._$AT(i, n, o)), o !== void 0 ? (n._$Co ??= [])[o] = s : n._$Cl = s), s !== void 0 && (t = xe(i, s._$AS(i, t.values), s, o)), t;
}
class Tn {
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
    const { el: { content: n }, parts: o } = this._$AD, s = (t?.creationScope ?? pe).importNode(n, !0);
    he.currentNode = s;
    let a = he.nextNode(), l = 0, p = 0, g = o[0];
    for (; g !== void 0; ) {
      if (l === g.index) {
        let c;
        g.type === 2 ? c = new Fe(a, a.nextSibling, this, t) : g.type === 1 ? c = new g.ctor(a, g.name, g.strings, this, t) : g.type === 6 && (c = new In(a, this, t)), this._$AV.push(c), g = o[++p];
      }
      l !== g?.index && (a = he.nextNode(), l++);
    }
    return he.currentNode = pe, s;
  }
  p(t) {
    let n = 0;
    for (const o of this._$AV) o !== void 0 && (o.strings !== void 0 ? (o._$AI(t, o, n), n += o.strings.length - 2) : o._$AI(t[n])), n++;
  }
}
class Fe {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, n, o, s) {
    this.type = 2, this._$AH = M, this._$AN = void 0, this._$AA = t, this._$AB = n, this._$AM = o, this.options = s, this._$Cv = s?.isConnected ?? !0;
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
    t = xe(this, t, n), Le(t) ? t === M || t == null || t === "" ? (this._$AH !== M && this._$AR(), this._$AH = M) : t !== this._$AH && t !== be && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Sn(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== M && Le(this._$AH) ? this._$AA.nextSibling.data = t : this.T(pe.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: n, _$litType$: o } = t, s = typeof o == "number" ? this._$AC(t) : (o.el === void 0 && (o.el = Ne.createElement(jt(o.h, o.h[0]), this.options)), o);
    if (this._$AH?._$AD === s) this._$AH.p(n);
    else {
      const a = new Tn(s, this), l = a.u(this.options);
      a.p(n), this.T(l), this._$AH = a;
    }
  }
  _$AC(t) {
    let n = ct.get(t.strings);
    return n === void 0 && ct.set(t.strings, n = new Ne(t)), n;
  }
  k(t) {
    Ji(this._$AH) || (this._$AH = [], this._$AR());
    const n = this._$AH;
    let o, s = 0;
    for (const a of t) s === n.length ? n.push(o = new Fe(this.O(Ie()), this.O(Ie()), this, this.options)) : o = n[s], o._$AI(a), s++;
    s < n.length && (this._$AR(o && o._$AB.nextSibling, s), n.length = s);
  }
  _$AR(t = this._$AA.nextSibling, n) {
    for (this._$AP?.(!1, !0, n); t !== this._$AB; ) {
      const o = nt(t).nextSibling;
      nt(t).remove(), t = o;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class ai {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, n, o, s, a) {
    this.type = 1, this._$AH = M, this._$AN = void 0, this.element = t, this.name = n, this._$AM = s, this.options = a, o.length > 2 || o[0] !== "" || o[1] !== "" ? (this._$AH = Array(o.length - 1).fill(new String()), this.strings = o) : this._$AH = M;
  }
  _$AI(t, n = this, o, s) {
    const a = this.strings;
    let l = !1;
    if (a === void 0) t = xe(this, t, n, 0), l = !Le(t) || t !== this._$AH && t !== be, l && (this._$AH = t);
    else {
      const p = t;
      let g, c;
      for (t = a[0], g = 0; g < a.length - 1; g++) c = xe(this, p[o + g], n, g), c === be && (c = this._$AH[g]), l ||= !Le(c) || c !== this._$AH[g], c === M ? t = M : t !== M && (t += (c ?? "") + a[g + 1]), this._$AH[g] = c;
    }
    l && !s && this.j(t);
  }
  j(t) {
    t === M ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class On extends ai {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === M ? void 0 : t;
  }
}
class Mn extends ai {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== M);
  }
}
class Rn extends ai {
  constructor(t, n, o, s, a) {
    super(t, n, o, s, a), this.type = 5;
  }
  _$AI(t, n = this) {
    if ((t = xe(this, t, n, 0) ?? M) === be) return;
    const o = this._$AH, s = t === M && o !== M || t.capture !== o.capture || t.once !== o.once || t.passive !== o.passive, a = t !== M && (o === M || s);
    s && this.element.removeEventListener(this.name, this, o), a && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class In {
  constructor(t, n, o) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = n, this.options = o;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    xe(this, t);
  }
}
const Ln = ji.litHtmlPolyfillSupport;
Ln?.(Ne, Fe), (ji.litHtmlVersions ??= []).push("3.3.3");
const Nn = (i, t, n) => {
  const o = n?.renderBefore ?? t;
  let s = o._$litPart$;
  if (s === void 0) {
    const a = n?.renderBefore ?? null;
    o._$litPart$ = s = new Fe(t.insertBefore(Ie(), a), a, void 0, n ?? {});
  }
  return s._$AI(i), s;
};
const Wi = globalThis;
class Re extends ve {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const n = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = Nn(n, this.renderRoot, this.renderOptions);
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
Re._$litElement$ = !0, Re.finalized = !0, Wi.litElementHydrateSupport?.({ LitElement: Re });
const Dn = Wi.litElementPolyfillSupport;
Dn?.({ LitElement: Re });
(Wi.litElementVersions ??= []).push("4.2.2");
const Fn = (i) => (t, n) => {
  n !== void 0 ? n.addInitializer(() => {
    customElements.define(i, t);
  }) : customElements.define(i, t);
};
const Pn = { attribute: !0, type: String, converter: ri, reflect: !1, hasChanged: Gi }, qn = (i = Pn, t, n) => {
  const { kind: o, metadata: s } = n;
  let a = globalThis.litPropertyMetadata.get(s);
  if (a === void 0 && globalThis.litPropertyMetadata.set(s, a = /* @__PURE__ */ new Map()), o === "setter" && ((i = Object.create(i)).wrapped = !0), a.set(n.name, i), o === "accessor") {
    const { name: l } = n;
    return { set(p) {
      const g = t.get.call(this);
      t.set.call(this, p), this.requestUpdate(l, g, i, !0, p);
    }, init(p) {
      return p !== void 0 && this.C(l, void 0, i, p), p;
    } };
  }
  if (o === "setter") {
    const { name: l } = n;
    return function(p) {
      const g = this[l];
      t.call(this, p), this.requestUpdate(l, g, i, !0, p);
    };
  }
  throw Error("Unsupported decorator location: " + o);
};
function Zi(i) {
  return (t, n) => typeof n == "object" ? qn(i, t, n) : ((o, s, a) => {
    const l = s.hasOwnProperty(a);
    return s.constructor.createProperty(a, o), l ? Object.getOwnPropertyDescriptor(s, a) : void 0;
  })(i, t, n);
}
function F(i) {
  return Zi({ ...i, state: !0, attribute: !1 });
}
const De = (i, t, n = {}) => i.callWS({ type: `deferred_actions/${t}`, data: n });
async function Un(i) {
  const t = (s) => De(i, "list", { limit: 200, offset: s }), n = await t(0);
  if (!n.more) return n;
  const o = [...n.jobs];
  for (; o.length < n.count; ) {
    const s = await t(o.length);
    if (!n.snapshot_id || s.snapshot_id !== n.snapshot_id || !s.jobs.length)
      return De(i, "list", { limit: null });
    o.push(...s.jobs);
  }
  return { ...n, jobs: o, more: !1 };
}
const Hn = (i, t) => De(i, "create", t), Yn = (i, t) => i.callService("deferred_actions", "run_for", t, void 0, !0, !0), Bn = (i, t) => De(i, "update", t), zn = (i, t, n, o = {}) => De(i, t, { job_id: n, ...o }), Kn = (i, t) => i.connection.subscribeMessage(t, { type: "deferred_actions/subscribe" });
function Gn(i) {
  return i && i.__esModule && Object.prototype.hasOwnProperty.call(i, "default") ? i.default : i;
}
var z = {}, Xe = {}, se = {}, ut;
function Pe() {
  if (ut) return se;
  ut = 1;
  function i(l) {
    return typeof l > "u" || l === null;
  }
  function t(l) {
    return typeof l == "object" && l !== null;
  }
  function n(l) {
    return Array.isArray(l) ? l : i(l) ? [] : [l];
  }
  function o(l, p) {
    if (p) {
      const g = Object.keys(p);
      for (let c = 0, d = g.length; c < d; c += 1) {
        const f = g[c];
        l[f] = p[f];
      }
    }
    return l;
  }
  function s(l, p) {
    let g = "";
    for (let c = 0; c < p; c += 1)
      g += l;
    return g;
  }
  function a(l) {
    return l === 0 && Number.NEGATIVE_INFINITY === 1 / l;
  }
  return se.isNothing = i, se.isObject = t, se.toArray = n, se.repeat = s, se.isNegativeZero = a, se.extend = o, se;
}
var vi, dt;
function qe() {
  if (dt) return vi;
  dt = 1;
  function i(n, o) {
    let s = "";
    const a = n.reason || "(unknown reason)";
    return n.mark ? (n.mark.name && (s += 'in "' + n.mark.name + '" '), s += "(" + (n.mark.line + 1) + ":" + (n.mark.column + 1) + ")", !o && n.mark.snippet && (s += `

` + n.mark.snippet), a + " " + s) : a;
  }
  function t(n, o) {
    Error.call(this), this.name = "YAMLException", this.reason = n, this.mark = o, this.message = i(this, !1), Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = new Error().stack || "";
  }
  return t.prototype = Object.create(Error.prototype), t.prototype.constructor = t, t.prototype.toString = function(o) {
    return this.name + ": " + i(this, o);
  }, vi = t, vi;
}
var bi, ht;
function jn() {
  if (ht) return bi;
  ht = 1;
  const i = Pe();
  function t(s, a, l, p, g) {
    let c = "", d = "";
    const f = Math.floor(g / 2) - 1;
    return p - a > f && (c = " ... ", a = p - f + c.length), l - p > f && (d = " ...", l = p + f - d.length), {
      str: c + s.slice(a, l).replace(/\t/g, "→") + d,
      pos: p - a + c.length
      // relative position
    };
  }
  function n(s, a) {
    return i.repeat(" ", a - s.length) + s;
  }
  function o(s, a) {
    if (a = Object.create(a || null), !s.buffer) return null;
    a.maxLength || (a.maxLength = 79), typeof a.indent != "number" && (a.indent = 1), typeof a.linesBefore != "number" && (a.linesBefore = 3), typeof a.linesAfter != "number" && (a.linesAfter = 2);
    const l = /\r?\n|\r|\0/g, p = [0], g = [];
    let c, d = -1;
    for (; c = l.exec(s.buffer); )
      g.push(c.index), p.push(c.index + c[0].length), s.position <= c.index && d < 0 && (d = p.length - 2);
    d < 0 && (d = p.length - 1);
    let f = "";
    const k = Math.min(s.line + a.linesAfter, g.length).toString().length, I = a.maxLength - (a.indent + k + 3);
    for (let q = 1; q <= a.linesBefore && !(d - q < 0); q++) {
      const W = t(
        s.buffer,
        p[d - q],
        g[d - q],
        s.position - (p[d] - p[d - q]),
        I
      );
      f = i.repeat(" ", a.indent) + n((s.line - q + 1).toString(), k) + " | " + W.str + `
` + f;
    }
    const Y = t(s.buffer, p[d], g[d], s.position, I);
    f += i.repeat(" ", a.indent) + n((s.line + 1).toString(), k) + " | " + Y.str + `
`, f += i.repeat("-", a.indent + k + 3 + Y.pos) + `^
`;
    for (let q = 1; q <= a.linesAfter && !(d + q >= g.length); q++) {
      const W = t(
        s.buffer,
        p[d + q],
        g[d + q],
        s.position - (p[d] - p[d + q]),
        I
      );
      f += i.repeat(" ", a.indent) + n((s.line + q + 1).toString(), k) + " | " + W.str + `
`;
    }
    return f.replace(/\n$/, "");
  }
  return bi = o, bi;
}
var xi, pt;
function K() {
  if (pt) return xi;
  pt = 1;
  const i = qe(), t = [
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
  function o(a) {
    const l = {};
    return a !== null && Object.keys(a).forEach(function(p) {
      a[p].forEach(function(g) {
        l[String(g)] = p;
      });
    }), l;
  }
  function s(a, l) {
    if (l = l || {}, Object.keys(l).forEach(function(p) {
      if (t.indexOf(p) === -1)
        throw new i('Unknown option "' + p + '" is met in definition of "' + a + '" YAML type.');
    }), this.options = l, this.tag = a, this.kind = l.kind || null, this.resolve = l.resolve || function() {
      return !0;
    }, this.construct = l.construct || function(p) {
      return p;
    }, this.instanceOf = l.instanceOf || null, this.predicate = l.predicate || null, this.represent = l.represent || null, this.representName = l.representName || null, this.defaultStyle = l.defaultStyle || null, this.multi = l.multi || !1, this.styleAliases = o(l.styleAliases || null), n.indexOf(this.kind) === -1)
      throw new i('Unknown kind "' + this.kind + '" is specified for "' + a + '" YAML type.');
  }
  return xi = s, xi;
}
var _i, ft;
function Jt() {
  if (ft) return _i;
  ft = 1;
  const i = qe(), t = K();
  function n(a, l) {
    const p = [];
    return a[l].forEach(function(g) {
      let c = p.length;
      p.forEach(function(d, f) {
        d.tag === g.tag && d.kind === g.kind && d.multi === g.multi && (c = f);
      }), p[c] = g;
    }), p;
  }
  function o() {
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
    function l(p) {
      p.multi ? (a.multi[p.kind].push(p), a.multi.fallback.push(p)) : a[p.kind][p.tag] = a.fallback[p.tag] = p;
    }
    for (let p = 0, g = arguments.length; p < g; p += 1)
      arguments[p].forEach(l);
    return a;
  }
  function s(a) {
    return this.extend(a);
  }
  return s.prototype.extend = function(l) {
    let p = [], g = [];
    if (l instanceof t)
      g.push(l);
    else if (Array.isArray(l))
      g = g.concat(l);
    else if (l && (Array.isArray(l.implicit) || Array.isArray(l.explicit)))
      l.implicit && (p = p.concat(l.implicit)), l.explicit && (g = g.concat(l.explicit));
    else
      throw new i("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    p.forEach(function(d) {
      if (!(d instanceof t))
        throw new i("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      if (d.loadKind && d.loadKind !== "scalar")
        throw new i("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
      if (d.multi)
        throw new i("There is a multi type in the implicit list of a schema. Multi tags can only be listed as explicit.");
    }), g.forEach(function(d) {
      if (!(d instanceof t))
        throw new i("Specified list of YAML types (or a single Type object) contains a non-Type object.");
    });
    const c = Object.create(s.prototype);
    return c.implicit = (this.implicit || []).concat(p), c.explicit = (this.explicit || []).concat(g), c.compiledImplicit = n(c, "implicit"), c.compiledExplicit = n(c, "explicit"), c.compiledTypeMap = o(c.compiledImplicit, c.compiledExplicit), c;
  }, _i = s, _i;
}
var wi, mt;
function Wt() {
  if (mt) return wi;
  mt = 1;
  const i = K();
  return wi = new i("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(t) {
      return t !== null ? t : "";
    }
  }), wi;
}
var $i, gt;
function Zt() {
  if (gt) return $i;
  gt = 1;
  const i = K();
  return $i = new i("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(t) {
      return t !== null ? t : [];
    }
  }), $i;
}
var Ai, yt;
function Vt() {
  if (yt) return Ai;
  yt = 1;
  const i = K();
  return Ai = new i("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(t) {
      return t !== null ? t : {};
    }
  }), Ai;
}
var ki, vt;
function Qt() {
  if (vt) return ki;
  vt = 1;
  const i = Jt();
  return ki = new i({
    explicit: [
      Wt(),
      Zt(),
      Vt()
    ]
  }), ki;
}
var Si, bt;
function Xt() {
  if (bt) return Si;
  bt = 1;
  const i = K();
  function t(s) {
    if (s === null) return !0;
    const a = s.length;
    return a === 1 && s === "~" || a === 4 && (s === "null" || s === "Null" || s === "NULL");
  }
  function n() {
    return null;
  }
  function o(s) {
    return s === null;
  }
  return Si = new i("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: t,
    construct: n,
    predicate: o,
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
  }), Si;
}
var Ci, xt;
function en() {
  if (xt) return Ci;
  xt = 1;
  const i = K();
  function t(s) {
    if (s === null) return !1;
    const a = s.length;
    return a === 4 && (s === "true" || s === "True" || s === "TRUE") || a === 5 && (s === "false" || s === "False" || s === "FALSE");
  }
  function n(s) {
    return s === "true" || s === "True" || s === "TRUE";
  }
  function o(s) {
    return Object.prototype.toString.call(s) === "[object Boolean]";
  }
  return Ci = new i("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: t,
    construct: n,
    predicate: o,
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
  }), Ci;
}
var Ei, _t;
function tn() {
  if (_t) return Ei;
  _t = 1;
  const i = Pe(), t = K();
  function n(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function o(c) {
    return c >= 48 && c <= 55;
  }
  function s(c) {
    return c >= 48 && c <= 57;
  }
  function a(c) {
    if (c === null) return !1;
    const d = c.length;
    let f = 0, k = !1;
    if (!d) return !1;
    let I = c[f];
    if ((I === "-" || I === "+") && (I = c[++f]), I === "0") {
      if (f + 1 === d) return !0;
      if (I = c[++f], I === "b") {
        for (f++; f < d; f++) {
          if (I = c[f], I !== "0" && I !== "1") return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
      if (I === "x") {
        for (f++; f < d; f++) {
          if (!n(c.charCodeAt(f))) return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
      if (I === "o") {
        for (f++; f < d; f++) {
          if (!o(c.charCodeAt(f))) return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
    }
    for (; f < d; f++) {
      if (!s(c.charCodeAt(f)))
        return !1;
      k = !0;
    }
    return k ? isFinite(l(c)) : !1;
  }
  function l(c) {
    let d = c, f = 1, k = d[0];
    if ((k === "-" || k === "+") && (k === "-" && (f = -1), d = d.slice(1), k = d[0]), d === "0") return 0;
    if (k === "0") {
      if (d[1] === "b") return f * parseInt(d.slice(2), 2);
      if (d[1] === "x") return f * parseInt(d.slice(2), 16);
      if (d[1] === "o") return f * parseInt(d.slice(2), 8);
    }
    return f * parseInt(d, 10);
  }
  function p(c) {
    return l(c);
  }
  function g(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && c % 1 === 0 && !i.isNegativeZero(c);
  }
  return Ei = new t("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: a,
    construct: p,
    predicate: g,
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
  }), Ei;
}
var Ti, wt;
function nn() {
  if (wt) return Ti;
  wt = 1;
  const i = Pe(), t = K(), n = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  ), o = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function s(c) {
    return c === null || !n.test(c) ? !1 : isFinite(parseFloat(c, 10)) ? !0 : o.test(c);
  }
  function a(c) {
    let d = c.toLowerCase();
    const f = d[0] === "-" ? -1 : 1;
    return "+-".indexOf(d[0]) >= 0 && (d = d.slice(1)), d === ".inf" ? f === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY : d === ".nan" ? NaN : f * parseFloat(d, 10);
  }
  const l = /^[-+]?[0-9]+e/;
  function p(c, d) {
    if (isNaN(c))
      switch (d) {
        case "lowercase":
          return ".nan";
        case "uppercase":
          return ".NAN";
        case "camelcase":
          return ".NaN";
      }
    else if (Number.POSITIVE_INFINITY === c)
      switch (d) {
        case "lowercase":
          return ".inf";
        case "uppercase":
          return ".INF";
        case "camelcase":
          return ".Inf";
      }
    else if (Number.NEGATIVE_INFINITY === c)
      switch (d) {
        case "lowercase":
          return "-.inf";
        case "uppercase":
          return "-.INF";
        case "camelcase":
          return "-.Inf";
      }
    else if (i.isNegativeZero(c))
      return "-0.0";
    const f = c.toString(10);
    return l.test(f) ? f.replace("e", ".e") : f;
  }
  function g(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && (c % 1 !== 0 || i.isNegativeZero(c));
  }
  return Ti = new t("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: s,
    construct: a,
    predicate: g,
    represent: p,
    defaultStyle: "lowercase"
  }), Ti;
}
var Oi, $t;
function rn() {
  return $t || ($t = 1, Oi = Qt().extend({
    implicit: [
      Xt(),
      en(),
      tn(),
      nn()
    ]
  })), Oi;
}
var Mi, At;
function on() {
  return At || (At = 1, Mi = rn()), Mi;
}
var Ri, kt;
function sn() {
  if (kt) return Ri;
  kt = 1;
  const i = K(), t = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  ), n = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function o(l) {
    return l === null ? !1 : t.exec(l) !== null || n.exec(l) !== null;
  }
  function s(l) {
    let p = 0, g = null, c = t.exec(l);
    if (c === null && (c = n.exec(l)), c === null) throw new Error("Date resolve error");
    const d = +c[1], f = +c[2] - 1, k = +c[3];
    if (!c[4])
      return new Date(Date.UTC(d, f, k));
    const I = +c[4], Y = +c[5], q = +c[6];
    if (c[7]) {
      for (p = c[7].slice(0, 3); p.length < 3; )
        p += "0";
      p = +p;
    }
    if (c[9]) {
      const le = +c[10], G = +(c[11] || 0);
      g = (le * 60 + G) * 6e4, c[9] === "-" && (g = -g);
    }
    const W = new Date(Date.UTC(d, f, k, I, Y, q, p));
    return g && W.setTime(W.getTime() - g), W;
  }
  function a(l) {
    return l.toISOString();
  }
  return Ri = new i("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: o,
    construct: s,
    instanceOf: Date,
    represent: a
  }), Ri;
}
var Ii, St;
function an() {
  if (St) return Ii;
  St = 1;
  const i = K();
  function t(n) {
    return n === "<<" || n === null;
  }
  return Ii = new i("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: t
  }), Ii;
}
var Li, Ct;
function ln() {
  if (Ct) return Li;
  Ct = 1;
  const i = K(), t = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=
\r`;
  function n(l) {
    if (l === null) return !1;
    let p = 0;
    const g = l.length, c = t;
    for (let d = 0; d < g; d++) {
      const f = c.indexOf(l.charAt(d));
      if (!(f > 64)) {
        if (f < 0) return !1;
        p += 6;
      }
    }
    return p % 8 === 0;
  }
  function o(l) {
    const p = l.replace(/[\r\n=]/g, ""), g = p.length, c = t;
    let d = 0;
    const f = [];
    for (let I = 0; I < g; I++)
      I % 4 === 0 && I && (f.push(d >> 16 & 255), f.push(d >> 8 & 255), f.push(d & 255)), d = d << 6 | c.indexOf(p.charAt(I));
    const k = g % 4 * 6;
    return k === 0 ? (f.push(d >> 16 & 255), f.push(d >> 8 & 255), f.push(d & 255)) : k === 18 ? (f.push(d >> 10 & 255), f.push(d >> 2 & 255)) : k === 12 && f.push(d >> 4 & 255), new Uint8Array(f);
  }
  function s(l) {
    let p = "", g = 0;
    const c = l.length, d = t;
    for (let k = 0; k < c; k++)
      k % 3 === 0 && k && (p += d[g >> 18 & 63], p += d[g >> 12 & 63], p += d[g >> 6 & 63], p += d[g & 63]), g = (g << 8) + l[k];
    const f = c % 3;
    return f === 0 ? (p += d[g >> 18 & 63], p += d[g >> 12 & 63], p += d[g >> 6 & 63], p += d[g & 63]) : f === 2 ? (p += d[g >> 10 & 63], p += d[g >> 4 & 63], p += d[g << 2 & 63], p += d[64]) : f === 1 && (p += d[g >> 2 & 63], p += d[g << 4 & 63], p += d[64], p += d[64]), p;
  }
  function a(l) {
    return Object.prototype.toString.call(l) === "[object Uint8Array]";
  }
  return Li = new i("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: n,
    construct: o,
    predicate: a,
    represent: s
  }), Li;
}
var Ni, Et;
function cn() {
  if (Et) return Ni;
  Et = 1;
  const i = K(), t = Object.prototype.hasOwnProperty, n = Object.prototype.toString;
  function o(a) {
    if (a === null) return !0;
    const l = {}, p = a;
    for (let g = 0, c = p.length; g < c; g += 1) {
      const d = p[g];
      let f = !1;
      if (n.call(d) !== "[object Object]") return !1;
      let k;
      for (k in d)
        if (t.call(d, k))
          if (!f) f = !0;
          else return !1;
      if (!f || t.call(l, k)) return !1;
      Object.defineProperty(l, k, { value: !0 });
    }
    return !0;
  }
  function s(a) {
    return a !== null ? a : [];
  }
  return Ni = new i("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: o,
    construct: s
  }), Ni;
}
var Di, Tt;
function un() {
  if (Tt) return Di;
  Tt = 1;
  const i = K(), t = Object.prototype.toString;
  function n(s) {
    if (s === null) return !0;
    const a = s, l = new Array(a.length);
    for (let p = 0, g = a.length; p < g; p += 1) {
      const c = a[p];
      if (t.call(c) !== "[object Object]") return !1;
      const d = Object.keys(c);
      if (d.length !== 1) return !1;
      l[p] = [d[0], c[d[0]]];
    }
    return !0;
  }
  function o(s) {
    if (s === null) return [];
    const a = s, l = new Array(a.length);
    for (let p = 0, g = a.length; p < g; p += 1) {
      const c = a[p], d = Object.keys(c);
      l[p] = [d[0], c[d[0]]];
    }
    return l;
  }
  return Di = new i("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: n,
    construct: o
  }), Di;
}
var Fi, Ot;
function dn() {
  if (Ot) return Fi;
  Ot = 1;
  const i = K(), t = Object.prototype.hasOwnProperty;
  function n(s) {
    if (s === null) return !0;
    const a = s;
    for (const l in a)
      if (t.call(a, l) && a[l] !== null)
        return !1;
    return !0;
  }
  function o(s) {
    return s !== null ? s : {};
  }
  return Fi = new i("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: n,
    construct: o
  }), Fi;
}
var Pi, Mt;
function Vi() {
  return Mt || (Mt = 1, Pi = on().extend({
    implicit: [
      sn(),
      an()
    ],
    explicit: [
      ln(),
      cn(),
      un(),
      dn()
    ]
  })), Pi;
}
var Rt;
function Jn() {
  if (Rt) return Xe;
  Rt = 1;
  const i = Pe(), t = qe(), n = jn(), o = Vi(), s = Object.prototype.hasOwnProperty, a = 1, l = 2, p = 3, g = 4, c = 1, d = 2, f = 3, k = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, I = /[\x85\u2028\u2029]/, Y = /[,\[\]{}]/, q = /^(?:!|!!|![0-9A-Za-z-]+!)$/, W = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function le(e) {
    return Object.prototype.toString.call(e);
  }
  function G(e) {
    return e === 10 || e === 13;
  }
  function j(e) {
    return e === 9 || e === 32;
  }
  function B(e) {
    return e === 9 || e === 32 || e === 10 || e === 13;
  }
  function re(e) {
    return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
  }
  function li(e) {
    if (e >= 48 && e <= 57)
      return e - 48;
    const u = e | 32;
    return u >= 97 && u <= 102 ? u - 97 + 10 : -1;
  }
  function ci(e) {
    return e === 120 ? 2 : e === 117 ? 4 : e === 85 ? 8 : 0;
  }
  function Ue(e) {
    return e >= 48 && e <= 57 ? e - 48 : -1;
  }
  function _e(e) {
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
  function ui(e) {
    return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode(
      (e - 65536 >> 10) + 55296,
      (e - 65536 & 1023) + 56320
    );
  }
  function we(e, u, y) {
    u === "__proto__" ? Object.defineProperty(e, u, {
      configurable: !0,
      enumerable: !0,
      writable: !0,
      value: y
    }) : e[u] = y;
  }
  const He = new Array(256), $e = new Array(256);
  for (let e = 0; e < 256; e++)
    He[e] = _e(e) ? 1 : 0, $e[e] = _e(e);
  function H(e, u) {
    this.input = e, this.filename = u.filename || null, this.schema = u.schema || o, this.onWarning = u.onWarning || null, this.legacy = u.legacy || !1, this.json = u.json || !1, this.listener = u.listener || null, this.maxDepth = typeof u.maxDepth == "number" ? u.maxDepth : 100, this.maxTotalMergeKeys = typeof u.maxTotalMergeKeys == "number" ? u.maxTotalMergeKeys : 1e4, this.implicitTypes = this.schema.compiledImplicit, this.typeMap = this.schema.compiledTypeMap, this.length = e.length, this.position = 0, this.line = 0, this.lineStart = 0, this.lineIndent = 0, this.depth = 0, this.totalMergeKeys = 0, this.firstTabInLine = -1, this.documents = [], this.anchorMapTransactions = [];
  }
  function Ye(e, u) {
    const y = {
      name: e.filename,
      buffer: e.input.slice(0, -1),
      // omit trailing \0
      position: e.position,
      line: e.line,
      column: e.position - e.lineStart
    };
    return y.snippet = n(y), new t(u, y);
  }
  function T(e, u) {
    throw Ye(e, u);
  }
  function fe(e, u) {
    e.onWarning && e.onWarning.call(null, Ye(e, u));
  }
  function V(e, u, y) {
    const x = e.anchorMapTransactions;
    if (x.length !== 0) {
      const m = x[x.length - 1];
      s.call(m, u) || (m[u] = {
        existed: s.call(e.anchorMap, u),
        value: e.anchorMap[u]
      });
    }
    e.anchorMap[u] = y;
  }
  function di(e) {
    e.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function ce(e) {
    const u = e.anchorMapTransactions.pop(), y = e.anchorMapTransactions;
    if (y.length === 0) return;
    const x = y[y.length - 1], m = Object.keys(u);
    for (let A = 0, r = m.length; A < r; A += 1) {
      const h = m[A];
      s.call(x, h) || (x[h] = u[h]);
    }
  }
  function hi(e) {
    const u = e.anchorMapTransactions.pop(), y = Object.keys(u);
    for (let x = y.length - 1; x >= 0; x -= 1) {
      const m = u[y[x]];
      m.existed ? e.anchorMap[y[x]] = m.value : delete e.anchorMap[y[x]];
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
  const Be = {
    YAML: function(u, y, x) {
      u.version !== null && T(u, "duplication of %YAML directive"), x.length !== 1 && T(u, "YAML directive accepts exactly one argument");
      const m = /^([0-9]+)\.([0-9]+)$/.exec(x[0]);
      m === null && T(u, "ill-formed argument of the YAML directive");
      const A = parseInt(m[1], 10), r = parseInt(m[2], 10);
      A !== 1 && T(u, "unacceptable YAML version of the document"), u.version = x[0], u.checkLineBreaks = r < 2, r !== 1 && r !== 2 && fe(u, "unsupported YAML version of the document");
    },
    TAG: function(u, y, x) {
      let m;
      x.length !== 2 && T(u, "TAG directive accepts exactly two arguments");
      const A = x[0];
      m = x[1], q.test(A) || T(u, "ill-formed tag handle (first argument) of the TAG directive"), s.call(u.tagMap, A) && T(u, 'there is a previously declared suffix for "' + A + '" tag handle'), W.test(m) || T(u, "ill-formed tag prefix (second argument) of the TAG directive");
      try {
        m = decodeURIComponent(m);
      } catch {
        T(u, "tag prefix is malformed: " + m);
      }
      u.tagMap[A] = m;
    }
  };
  function J(e, u, y, x) {
    if (u < y) {
      const m = e.input.slice(u, y);
      if (x)
        for (let A = 0, r = m.length; A < r; A += 1) {
          const h = m.charCodeAt(A);
          h === 9 || h >= 32 && h <= 1114111 || T(e, "expected valid JSON character");
        }
      else k.test(m) && T(e, "the stream contains non-printable characters");
      e.result += m;
    }
  }
  function oe(e, u, y, x) {
    i.isObject(y) || T(e, "cannot merge mappings; the provided source object is unacceptable");
    const m = Object.keys(y);
    for (let A = 0, r = m.length; A < r; A += 1) {
      const h = m[A];
      e.maxTotalMergeKeys !== -1 && ++e.totalMergeKeys > e.maxTotalMergeKeys && T(e, "merge keys exceeded maxTotalMergeKeys (" + e.maxTotalMergeKeys + ")"), s.call(u, h) || (we(u, h, y[h]), x[h] = !0);
    }
  }
  function Q(e, u, y, x, m, A, r, h, w) {
    if (Array.isArray(m)) {
      m = Array.prototype.slice.call(m);
      for (let v = 0, b = m.length; v < b; v += 1)
        Array.isArray(m[v]) && T(e, "nested arrays are not supported inside keys"), typeof m == "object" && le(m[v]) === "[object Object]" && (m[v] = "[object Object]");
    }
    if (typeof m == "object" && le(m) === "[object Object]" && (m = "[object Object]"), m = String(m), u === null && (u = {}), x === "tag:yaml.org,2002:merge")
      if (Array.isArray(A))
        for (let v = 0, b = A.length; v < b; v += 1)
          oe(e, u, A[v], y);
      else
        oe(e, u, A, y);
    else
      !e.json && !s.call(y, m) && s.call(u, m) && (e.line = r || e.line, e.lineStart = h || e.lineStart, e.position = w || e.position, T(e, "duplicated mapping key")), we(u, m, A), delete y[m];
    return u;
  }
  function ge(e) {
    const u = e.input.charCodeAt(e.position);
    u === 10 ? e.position++ : u === 13 ? (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++) : T(e, "a line break is expected"), e.line += 1, e.lineStart = e.position, e.firstTabInLine = -1;
  }
  function U(e, u, y) {
    let x = 0, m = e.input.charCodeAt(e.position);
    for (; m !== 0; ) {
      for (; j(m); )
        m === 9 && e.firstTabInLine === -1 && (e.firstTabInLine = e.position), m = e.input.charCodeAt(++e.position);
      if (u && m === 35)
        do
          m = e.input.charCodeAt(++e.position);
        while (m !== 10 && m !== 13 && m !== 0);
      if (G(m))
        for (ge(e), m = e.input.charCodeAt(e.position), x++, e.lineIndent = 0; m === 32; )
          e.lineIndent++, m = e.input.charCodeAt(++e.position);
      else
        break;
    }
    return y !== -1 && x !== 0 && e.lineIndent < y && fe(e, "deficient indentation"), x;
  }
  function ye(e) {
    let u = e.position, y = e.input.charCodeAt(u);
    return !!((y === 45 || y === 46) && y === e.input.charCodeAt(u + 1) && y === e.input.charCodeAt(u + 2) && (u += 3, y = e.input.charCodeAt(u), y === 0 || B(y)));
  }
  function X(e, u) {
    u === 1 ? e.result += " " : u > 1 && (e.result += i.repeat(`
`, u - 1));
  }
  function ze(e, u, y) {
    let x, m, A, r, h, w;
    const v = e.kind, b = e.result;
    let $ = e.input.charCodeAt(e.position);
    if (B($) || re($) || $ === 35 || $ === 38 || $ === 42 || $ === 33 || $ === 124 || $ === 62 || $ === 39 || $ === 34 || $ === 37 || $ === 64 || $ === 96)
      return !1;
    if ($ === 63 || $ === 45) {
      const _ = e.input.charCodeAt(e.position + 1);
      if (B(_) || y && re(_))
        return !1;
    }
    for (e.kind = "scalar", e.result = "", x = m = e.position, A = !1; $ !== 0; ) {
      if ($ === 58) {
        const _ = e.input.charCodeAt(e.position + 1);
        if (B(_) || y && re(_))
          break;
      } else if ($ === 35) {
        const _ = e.input.charCodeAt(e.position - 1);
        if (B(_))
          break;
      } else {
        if (e.position === e.lineStart && ye(e) || y && re($))
          break;
        if (G($))
          if (r = e.line, h = e.lineStart, w = e.lineIndent, U(e, !1, -1), e.lineIndent >= u) {
            A = !0, $ = e.input.charCodeAt(e.position);
            continue;
          } else {
            e.position = m, e.line = r, e.lineStart = h, e.lineIndent = w;
            break;
          }
      }
      A && (J(e, x, m, !1), X(e, e.line - r), x = m = e.position, A = !1), j($) || (m = e.position + 1), $ = e.input.charCodeAt(++e.position);
    }
    return J(e, x, m, !1), e.result ? !0 : (e.kind = v, e.result = b, !1);
  }
  function Ke(e, u) {
    let y, x, m = e.input.charCodeAt(e.position);
    if (m !== 39)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, y = x = e.position; (m = e.input.charCodeAt(e.position)) !== 0; )
      if (m === 39)
        if (J(e, y, e.position, !0), m = e.input.charCodeAt(++e.position), m === 39)
          y = e.position, e.position++, x = e.position;
        else
          return !0;
      else G(m) ? (J(e, y, x, !0), X(e, U(e, !1, u)), y = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a single quoted scalar") : (e.position++, j(m) || (x = e.position));
    T(e, "unexpected end of the stream within a single quoted scalar");
  }
  function ke(e, u) {
    let y, x, m, A = e.input.charCodeAt(e.position);
    if (A !== 34)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, y = x = e.position; (A = e.input.charCodeAt(e.position)) !== 0; ) {
      if (A === 34)
        return J(e, y, e.position, !0), e.position++, !0;
      if (A === 92) {
        if (J(e, y, e.position, !0), A = e.input.charCodeAt(++e.position), G(A))
          U(e, !1, u);
        else if (A < 256 && He[A])
          e.result += $e[A], e.position++;
        else if ((m = ci(A)) > 0) {
          let r = m, h = 0;
          for (; r > 0; r--)
            A = e.input.charCodeAt(++e.position), (m = li(A)) >= 0 ? h = (h << 4) + m : T(e, "expected hexadecimal character");
          e.result += ui(h), e.position++;
        } else
          T(e, "unknown escape sequence");
        y = x = e.position;
      } else G(A) ? (J(e, y, x, !0), X(e, U(e, !1, u)), y = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a double quoted scalar") : (e.position++, j(A) || (x = e.position));
    }
    T(e, "unexpected end of the stream within a double quoted scalar");
  }
  function Ge(e, u) {
    let y = !0, x, m, A;
    const r = e.tag;
    let h;
    const w = e.anchor;
    let v, b, $, _;
    const E = /* @__PURE__ */ Object.create(null);
    let S, O, R, D = e.input.charCodeAt(e.position);
    if (D === 91)
      v = 93, _ = !1, h = [];
    else if (D === 123)
      v = 125, _ = !0, h = {};
    else
      return !1;
    for (e.anchor !== null && V(e, e.anchor, h), D = e.input.charCodeAt(++e.position); D !== 0; ) {
      if (U(e, !0, u), D = e.input.charCodeAt(e.position), D === v)
        return e.position++, e.tag = r, e.anchor = w, e.kind = _ ? "mapping" : "sequence", e.result = h, !0;
      if (y ? D === 44 && T(e, "expected the node content, but found ','") : T(e, "missed comma between flow collection entries"), O = S = R = null, b = $ = !1, D === 63) {
        const P = e.input.charCodeAt(e.position + 1);
        B(P) && (b = $ = !0, e.position++, U(e, !0, u));
      }
      x = e.line, m = e.lineStart, A = e.position, ie(e, u, a, !1, !0), O = e.tag, S = e.result, U(e, !0, u), D = e.input.charCodeAt(e.position), ($ || e.line === x) && D === 58 && (b = !0, D = e.input.charCodeAt(++e.position), U(e, !0, u), ie(e, u, a, !1, !0), R = e.result), _ ? Q(e, h, E, O, S, R, x, m, A) : b ? h.push(Q(e, null, E, O, S, R, x, m, A)) : h.push(S), U(e, !0, u), D = e.input.charCodeAt(e.position), D === 44 ? (y = !0, D = e.input.charCodeAt(++e.position)) : y = !1;
    }
    T(e, "unexpected end of the stream within a flow collection");
  }
  function je(e, u) {
    let y, x = c, m = !1, A = !1, r = u, h = 0, w = !1, v, b = e.input.charCodeAt(e.position);
    if (b === 124)
      y = !1;
    else if (b === 62)
      y = !0;
    else
      return !1;
    for (e.kind = "scalar", e.result = ""; b !== 0; )
      if (b = e.input.charCodeAt(++e.position), b === 43 || b === 45)
        c === x ? x = b === 43 ? f : d : T(e, "repeat of a chomping mode identifier");
      else if ((v = Ue(b)) >= 0)
        v === 0 ? T(e, "bad explicit indentation width of a block scalar; it cannot be less than one") : A ? T(e, "repeat of an indentation width identifier") : (r = u + v - 1, A = !0);
      else
        break;
    if (j(b)) {
      do
        b = e.input.charCodeAt(++e.position);
      while (j(b));
      if (b === 35)
        do
          b = e.input.charCodeAt(++e.position);
        while (!G(b) && b !== 0);
    }
    for (; b !== 0; ) {
      for (ge(e), e.lineIndent = 0, b = e.input.charCodeAt(e.position); (!A || e.lineIndent < r) && b === 32; )
        e.lineIndent++, b = e.input.charCodeAt(++e.position);
      if (!A && e.lineIndent > r && (r = e.lineIndent), G(b)) {
        h++;
        continue;
      }
      if (!A && r === 0 && T(e, "missing indentation for block scalar"), e.lineIndent < r) {
        x === f ? e.result += i.repeat(`
`, m ? 1 + h : h) : x === c && m && (e.result += `
`);
        break;
      }
      y ? j(b) ? (w = !0, e.result += i.repeat(`
`, m ? 1 + h : h)) : w ? (w = !1, e.result += i.repeat(`
`, h + 1)) : h === 0 ? m && (e.result += " ") : e.result += i.repeat(`
`, h) : e.result += i.repeat(`
`, m ? 1 + h : h), m = !0, A = !0, h = 0;
      const $ = e.position;
      for (; !G(b) && b !== 0; )
        b = e.input.charCodeAt(++e.position);
      J(e, $, e.position, !1);
    }
    return !0;
  }
  function ee(e, u) {
    const y = e.tag, x = e.anchor, m = [];
    let A = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && V(e, e.anchor, m);
    let r = e.input.charCodeAt(e.position);
    for (; r !== 0 && (e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation")), r === 45); ) {
      const h = e.input.charCodeAt(e.position + 1);
      if (!B(h))
        break;
      if (A = !0, e.position++, U(e, !0, -1) && e.lineIndent <= u) {
        m.push(null), r = e.input.charCodeAt(e.position);
        continue;
      }
      const w = e.line;
      if (ie(e, u, p, !1, !0), m.push(e.result), U(e, !0, -1), r = e.input.charCodeAt(e.position), (e.line === w || e.lineIndent > u) && r !== 0)
        T(e, "bad indentation of a sequence entry");
      else if (e.lineIndent < u)
        break;
    }
    return A ? (e.tag = y, e.anchor = x, e.kind = "sequence", e.result = m, !0) : !1;
  }
  function Je(e, u, y) {
    let x, m, A, r;
    const h = e.tag, w = e.anchor, v = {}, b = /* @__PURE__ */ Object.create(null);
    let $ = null, _ = null, E = null, S = !1, O = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && V(e, e.anchor, v);
    let R = e.input.charCodeAt(e.position);
    for (; R !== 0; ) {
      !S && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation"));
      const D = e.input.charCodeAt(e.position + 1), P = e.line;
      if ((R === 63 || R === 58) && B(D))
        R === 63 ? (S && (Q(e, v, b, $, _, null, m, A, r), $ = _ = E = null), O = !0, S = !0, x = !0) : S ? (S = !1, x = !0) : T(e, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line"), e.position += 1, R = D;
      else {
        if (m = e.line, A = e.lineStart, r = e.position, !ie(e, y, l, !1, !0))
          break;
        if (e.line === P) {
          for (R = e.input.charCodeAt(e.position); j(R); )
            R = e.input.charCodeAt(++e.position);
          if (R === 58)
            R = e.input.charCodeAt(++e.position), B(R) || T(e, "a whitespace character is expected after the key-value separator within a block mapping"), S && (Q(e, v, b, $, _, null, m, A, r), $ = _ = E = null), O = !0, S = !1, x = !1, $ = e.tag, _ = e.result;
          else if (O)
            T(e, "can not read an implicit mapping pair; a colon is missed");
          else
            return e.tag = h, e.anchor = w, !0;
        } else if (O)
          T(e, "can not read a block mapping entry; a multiline key may not be an implicit key");
        else
          return e.tag = h, e.anchor = w, !0;
      }
      if ((e.line === P || e.lineIndent > u) && (S && (m = e.line, A = e.lineStart, r = e.position), ie(e, u, g, !0, x) && (S ? _ = e.result : E = e.result), S || (Q(e, v, b, $, _, E, m, A, r), $ = _ = E = null), U(e, !0, -1), R = e.input.charCodeAt(e.position)), (e.line === P || e.lineIndent > u) && R !== 0)
        T(e, "bad indentation of a mapping entry");
      else if (e.lineIndent < u)
        break;
    }
    return S && Q(e, v, b, $, _, null, m, A, r), O && (e.tag = h, e.anchor = w, e.kind = "mapping", e.result = v), O;
  }
  function pi(e) {
    let u = !1, y = !1, x, m, A = e.input.charCodeAt(e.position);
    if (A !== 33) return !1;
    e.tag !== null && T(e, "duplication of a tag property"), A = e.input.charCodeAt(++e.position), A === 60 ? (u = !0, A = e.input.charCodeAt(++e.position)) : A === 33 ? (y = !0, x = "!!", A = e.input.charCodeAt(++e.position)) : x = "!";
    let r = e.position;
    if (u) {
      do
        A = e.input.charCodeAt(++e.position);
      while (A !== 0 && A !== 62);
      e.position < e.length ? (m = e.input.slice(r, e.position), A = e.input.charCodeAt(++e.position)) : T(e, "unexpected end of the stream within a verbatim tag");
    } else {
      for (; A !== 0 && !B(A); )
        A === 33 && (y ? T(e, "tag suffix cannot contain exclamation marks") : (x = e.input.slice(r - 1, e.position + 1), q.test(x) || T(e, "named tag handle cannot contain such characters"), y = !0, r = e.position + 1)), A = e.input.charCodeAt(++e.position);
      m = e.input.slice(r, e.position), Y.test(m) && T(e, "tag suffix cannot contain flow indicator characters");
    }
    m && !W.test(m) && T(e, "tag name cannot contain such characters: " + m);
    try {
      m = decodeURIComponent(m);
    } catch {
      T(e, "tag name is malformed: " + m);
    }
    return u ? e.tag = m : s.call(e.tagMap, x) ? e.tag = e.tagMap[x] + m : x === "!" ? e.tag = "!" + m : x === "!!" ? e.tag = "tag:yaml.org,2002:" + m : T(e, 'undeclared tag handle "' + x + '"'), !0;
  }
  function We(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 38) return !1;
    e.anchor !== null && T(e, "duplication of an anchor property"), u = e.input.charCodeAt(++e.position);
    const y = e.position;
    for (; u !== 0 && !B(u) && !re(u); )
      u = e.input.charCodeAt(++e.position);
    return e.position === y && T(e, "name of an anchor node must contain at least one character"), e.anchor = e.input.slice(y, e.position), !0;
  }
  function Ze(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 42) return !1;
    u = e.input.charCodeAt(++e.position);
    const y = e.position;
    for (; u !== 0 && !B(u) && !re(u); )
      u = e.input.charCodeAt(++e.position);
    e.position === y && T(e, "name of an alias node must contain at least one character");
    const x = e.input.slice(y, e.position);
    return s.call(e.anchorMap, x) || T(e, 'unidentified alias "' + x + '"'), e.result = e.anchorMap[x], U(e, !0, -1), !0;
  }
  function fi(e, u, y, x) {
    const m = Ae(e);
    return di(e), me(e, u), e.tag = null, e.anchor = null, e.kind = null, e.result = null, Je(e, y, x) && e.kind === "mapping" ? (ce(e), !0) : (hi(e), me(e, m), !1);
  }
  function ie(e, u, y, x, m) {
    let A, r, h = 1, w = !1, v = !1, b = null, $, _, E;
    e.depth >= e.maxDepth && T(e, "nesting exceeded maxDepth (" + e.maxDepth + ")"), e.depth += 1, e.listener !== null && e.listener("open", e), e.tag = null, e.anchor = null, e.kind = null, e.result = null;
    const S = A = r = g === y || p === y;
    if (x && U(e, !0, -1) && (w = !0, e.lineIndent > u ? h = 1 : e.lineIndent === u ? h = 0 : e.lineIndent < u && (h = -1)), h === 1)
      for (; ; ) {
        const O = e.input.charCodeAt(e.position), R = Ae(e);
        if (w && (O === 33 && e.tag !== null || O === 38 && e.anchor !== null) || !pi(e) && !We(e))
          break;
        b === null && (b = R), U(e, !0, -1) ? (w = !0, r = S, e.lineIndent > u ? h = 1 : e.lineIndent === u ? h = 0 : e.lineIndent < u && (h = -1)) : r = !1;
      }
    if (r && (r = w || m), h === 1 || g === y)
      if (a === y || l === y ? _ = u : _ = u + 1, E = e.position - e.lineStart, h === 1)
        if (r && (ee(e, E) || Je(e, E, _)) || Ge(e, _))
          v = !0;
        else {
          const O = e.input.charCodeAt(e.position);
          b !== null && S && !r && O !== 124 && O !== 62 && fi(
            e,
            b,
            b.position - b.lineStart,
            _
          ) || A && je(e, _) || Ke(e, _) || ke(e, _) ? v = !0 : Ze(e) ? (v = !0, (e.tag !== null || e.anchor !== null) && T(e, "alias node should not have any properties")) : ze(e, _, a === y) && (v = !0, e.tag === null && (e.tag = "?")), e.anchor !== null && V(e, e.anchor, e.result);
        }
      else h === 0 && (v = r && ee(e, E));
    if (e.tag === null)
      e.anchor !== null && V(e, e.anchor, e.result);
    else if (e.tag === "?") {
      e.result !== null && e.kind !== "scalar" && T(e, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + e.kind + '"');
      for (let O = 0, R = e.implicitTypes.length; O < R; O += 1)
        if ($ = e.implicitTypes[O], $.resolve(e.result)) {
          e.result = $.construct(e.result), e.tag = $.tag, e.anchor !== null && V(e, e.anchor, e.result);
          break;
        }
    } else if (e.tag !== "!") {
      if (s.call(e.typeMap[e.kind || "fallback"], e.tag))
        $ = e.typeMap[e.kind || "fallback"][e.tag];
      else {
        $ = null;
        const O = e.typeMap.multi[e.kind || "fallback"];
        for (let R = 0, D = O.length; R < D; R += 1)
          if (e.tag.slice(0, O[R].tag.length) === O[R].tag) {
            $ = O[R];
            break;
          }
      }
      $ || T(e, "unknown tag !<" + e.tag + ">"), e.result !== null && $.kind !== e.kind && T(e, "unacceptable node kind for !<" + e.tag + '> tag; it should be "' + $.kind + '", not "' + e.kind + '"'), $.resolve(e.result, e.tag) ? (e.result = $.construct(e.result, e.tag), e.anchor !== null && V(e, e.anchor, e.result)) : T(e, "cannot resolve a node with !<" + e.tag + "> explicit tag");
    }
    return e.listener !== null && e.listener("close", e), e.depth -= 1, e.tag !== null || e.anchor !== null || v;
  }
  function mi(e) {
    const u = e.position;
    let y = !1, x;
    for (e.version = null, e.checkLineBreaks = e.legacy, e.tagMap = /* @__PURE__ */ Object.create(null), e.anchorMap = /* @__PURE__ */ Object.create(null); (x = e.input.charCodeAt(e.position)) !== 0 && (U(e, !0, -1), x = e.input.charCodeAt(e.position), !(e.lineIndent > 0 || x !== 37)); ) {
      y = !0, x = e.input.charCodeAt(++e.position);
      let m = e.position;
      for (; x !== 0 && !B(x); )
        x = e.input.charCodeAt(++e.position);
      const A = e.input.slice(m, e.position), r = [];
      for (A.length < 1 && T(e, "directive name must not be less than one character in length"); x !== 0; ) {
        for (; j(x); )
          x = e.input.charCodeAt(++e.position);
        if (x === 35) {
          do
            x = e.input.charCodeAt(++e.position);
          while (x !== 0 && !G(x));
          break;
        }
        if (G(x)) break;
        for (m = e.position; x !== 0 && !B(x); )
          x = e.input.charCodeAt(++e.position);
        r.push(e.input.slice(m, e.position));
      }
      x !== 0 && ge(e), s.call(Be, A) ? Be[A](e, A, r) : fe(e, 'unknown document directive "' + A + '"');
    }
    if (U(e, !0, -1), e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 ? (e.position += 3, U(e, !0, -1)) : y && T(e, "directives end mark is expected"), ie(e, e.lineIndent - 1, g, !1, !0), U(e, !0, -1), e.checkLineBreaks && I.test(e.input.slice(u, e.position)) && fe(e, "non-ASCII line breaks are interpreted as content"), e.documents.push(e.result), e.position === e.lineStart && ye(e)) {
      e.input.charCodeAt(e.position) === 46 && (e.position += 3, U(e, !0, -1));
      return;
    }
    e.position < e.length - 1 && T(e, "end of the stream or a document separator is expected");
  }
  function Ve(e, u) {
    e = String(e), u = u || {}, e.length !== 0 && (e.charCodeAt(e.length - 1) !== 10 && e.charCodeAt(e.length - 1) !== 13 && (e += `
`), e.charCodeAt(0) === 65279 && (e = e.slice(1)));
    const y = new H(e, u), x = e.indexOf("\0");
    for (x !== -1 && (y.position = x, T(y, "null byte is not allowed in input")), y.input += "\0"; y.input.charCodeAt(y.position) === 32; )
      y.lineIndent += 1, y.position += 1;
    for (; y.position < y.length - 1; )
      mi(y);
    return y.documents;
  }
  function Qe(e, u, y) {
    u !== null && typeof u == "object" && typeof y > "u" && (y = u, u = null);
    const x = Ve(e, y);
    if (typeof u != "function")
      return x;
    for (let m = 0, A = x.length; m < A; m += 1)
      u(x[m]);
  }
  function gi(e, u) {
    const y = Ve(e, u);
    if (y.length !== 0) {
      if (y.length === 1)
        return y[0];
      throw new t("expected a single document in the stream, but found more");
    }
  }
  return Xe.loadAll = Qe, Xe.load = gi, Xe;
}
var qi = {}, It;
function Wn() {
  if (It) return qi;
  It = 1;
  const i = Pe(), t = qe(), n = Vi(), o = Object.prototype.toString, s = Object.prototype.hasOwnProperty, a = 65279, l = 9, p = 10, g = 13, c = 32, d = 33, f = 34, k = 35, I = 37, Y = 38, q = 39, W = 42, le = 44, G = 45, j = 58, B = 61, re = 62, li = 63, ci = 64, Ue = 91, _e = 93, ui = 96, we = 123, He = 124, $e = 125, H = {};
  H[0] = "\\0", H[7] = "\\a", H[8] = "\\b", H[9] = "\\t", H[10] = "\\n", H[11] = "\\v", H[12] = "\\f", H[13] = "\\r", H[27] = "\\e", H[34] = '\\"', H[92] = "\\\\", H[133] = "\\N", H[160] = "\\_", H[8232] = "\\L", H[8233] = "\\P";
  const Ye = [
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
  function fe(r, h) {
    if (h === null) return {};
    const w = {}, v = Object.keys(h);
    for (let b = 0, $ = v.length; b < $; b += 1) {
      let _ = v[b], E = String(h[_]);
      _.slice(0, 2) === "!!" && (_ = "tag:yaml.org,2002:" + _.slice(2));
      const S = r.compiledTypeMap.fallback[_];
      S && s.call(S.styleAliases, E) && (E = S.styleAliases[E]), w[_] = E;
    }
    return w;
  }
  function V(r) {
    let h, w;
    const v = r.toString(16).toUpperCase();
    if (r <= 255)
      h = "x", w = 2;
    else if (r <= 65535)
      h = "u", w = 4;
    else if (r <= 4294967295)
      h = "U", w = 8;
    else
      throw new t("code point within a string may not be greater than 0xFFFFFFFF");
    return "\\" + h + i.repeat("0", w - v.length) + v;
  }
  const di = 1, ce = 2;
  function hi(r) {
    this.schema = r.schema || n, this.indent = Math.max(1, r.indent || 2), this.noArrayIndent = r.noArrayIndent || !1, this.skipInvalid = r.skipInvalid || !1, this.flowLevel = i.isNothing(r.flowLevel) ? -1 : r.flowLevel, this.styleMap = fe(this.schema, r.styles || null), this.sortKeys = r.sortKeys || !1, this.lineWidth = r.lineWidth || 80, this.noRefs = r.noRefs || !1, this.noCompatMode = r.noCompatMode || !1, this.condenseFlow = r.condenseFlow || !1, this.quotingType = r.quotingType === '"' ? ce : di, this.forceQuotes = r.forceQuotes || !1, this.replacer = typeof r.replacer == "function" ? r.replacer : null, this.implicitTypes = this.schema.compiledImplicit, this.explicitTypes = this.schema.compiledExplicit, this.tag = null, this.result = "", this.duplicates = [], this.usedDuplicates = null;
  }
  function Ae(r, h) {
    const w = i.repeat(" ", h);
    let v = 0, b = "";
    const $ = r.length;
    for (; v < $; ) {
      let _;
      const E = r.indexOf(`
`, v);
      E === -1 ? (_ = r.slice(v), v = $) : (_ = r.slice(v, E + 1), v = E + 1), _.length && _ !== `
` && (b += w), b += _;
    }
    return b;
  }
  function me(r, h) {
    return `
` + i.repeat(" ", r.indent * h);
  }
  function Be(r, h) {
    for (let w = 0, v = r.implicitTypes.length; w < v; w += 1)
      if (r.implicitTypes[w].resolve(h))
        return !0;
    return !1;
  }
  function J(r) {
    return r === c || r === l;
  }
  function oe(r) {
    return r >= 32 && r <= 126 || r >= 161 && r <= 55295 && r !== 8232 && r !== 8233 || r >= 57344 && r <= 65533 && r !== a || r >= 65536 && r <= 1114111;
  }
  function Q(r) {
    return oe(r) && r !== a && // - b-char
    r !== g && r !== p;
  }
  function ge(r, h, w) {
    const v = Q(r), b = v && !J(r);
    return (
      // ns-plain-safe
      (w ? v : v && // - c-flow-indicator
      r !== le && r !== Ue && r !== _e && r !== we && r !== $e) && // ns-plain-char
      r !== k && // false on '#'
      !(h === j && !b) || // false on ': '
      Q(h) && !J(h) && r === k || // change to true on '[^ ]#'
      h === j && b
    );
  }
  function U(r) {
    return oe(r) && r !== a && !J(r) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    r !== G && r !== li && r !== j && r !== le && r !== Ue && r !== _e && r !== we && r !== $e && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    r !== k && r !== Y && r !== W && r !== d && r !== He && r !== B && r !== re && r !== q && r !== f && // | “%” | “@” | “`”)
    r !== I && r !== ci && r !== ui;
  }
  function ye(r) {
    return !J(r) && r !== j;
  }
  function X(r, h) {
    const w = r.charCodeAt(h);
    let v;
    return w >= 55296 && w <= 56319 && h + 1 < r.length && (v = r.charCodeAt(h + 1), v >= 56320 && v <= 57343) ? (w - 55296) * 1024 + v - 56320 + 65536 : w;
  }
  function ze(r) {
    return /^\n* /.test(r);
  }
  const Ke = 1, ke = 2, Ge = 3, je = 4, ee = 5;
  function Je(r, h, w, v, b, $, _, E) {
    let S, O = 0, R = null, D = !1, P = !1;
    const Qi = v !== -1;
    let Se = -1, Ce = U(X(r, 0)) && ye(X(r, r.length - 1));
    if (h || _)
      for (S = 0; S < r.length; O >= 65536 ? S += 2 : S++) {
        if (O = X(r, S), !oe(O))
          return ee;
        Ce = Ce && ge(O, R, E), R = O;
      }
    else {
      for (S = 0; S < r.length; O >= 65536 ? S += 2 : S++) {
        if (O = X(r, S), O === p)
          D = !0, Qi && (P = P || // Foldable line = too long, and not more-indented.
          S - Se - 1 > v && r[Se + 1] !== " ", Se = S);
        else if (!oe(O))
          return ee;
        Ce = Ce && ge(O, R, E), R = O;
      }
      P = P || Qi && S - Se - 1 > v && r[Se + 1] !== " ";
    }
    return !D && !P ? Ce && !_ && !b(r) ? Ke : $ === ce ? ee : ke : w > 9 && ze(r) ? ee : _ ? $ === ce ? ee : ke : P ? je : Ge;
  }
  function pi(r, h, w, v, b) {
    r.dump = (function() {
      if (h.length === 0)
        return r.quotingType === ce ? '""' : "''";
      if (!r.noCompatMode && (Ye.indexOf(h) !== -1 || T.test(h)))
        return r.quotingType === ce ? '"' + h + '"' : "'" + h + "'";
      const $ = r.indent * Math.max(1, w), _ = r.lineWidth === -1 ? -1 : Math.max(Math.min(r.lineWidth, 40), r.lineWidth - $), E = v || // No block styles in flow mode.
      r.flowLevel > -1 && w >= r.flowLevel;
      function S(O) {
        return Be(r, O);
      }
      switch (Je(
        h,
        E,
        r.indent,
        _,
        S,
        r.quotingType,
        r.forceQuotes && !v,
        b
      )) {
        case Ke:
          return h;
        case ke:
          return "'" + h.replace(/'/g, "''") + "'";
        case Ge:
          return "|" + We(h, r.indent) + Ze(Ae(h, $));
        case je:
          return ">" + We(h, r.indent) + Ze(Ae(fi(h, _), $));
        case ee:
          return '"' + mi(h) + '"';
        default:
          throw new t("impossible error: invalid scalar style");
      }
    })();
  }
  function We(r, h) {
    const w = ze(r) ? String(h) : "", v = r[r.length - 1] === `
`, $ = v && (r[r.length - 2] === `
` || r === `
`) ? "+" : v ? "" : "-";
    return w + $ + `
`;
  }
  function Ze(r) {
    return r[r.length - 1] === `
` ? r.slice(0, -1) : r;
  }
  function fi(r, h) {
    const w = /(\n+)([^\n]*)/g;
    let v = (function() {
      let E = r.indexOf(`
`);
      return E = E !== -1 ? E : r.length, w.lastIndex = E, ie(r.slice(0, E), h);
    })(), b = r[0] === `
` || r[0] === " ", $, _;
    for (; _ = w.exec(r); ) {
      const E = _[1], S = _[2];
      $ = S[0] === " ", v += E + (!b && !$ && S !== "" ? `
` : "") + ie(S, h), b = $;
    }
    return v;
  }
  function ie(r, h) {
    if (r === "" || r[0] === " ") return r;
    const w = / [^ ]/g;
    let v, b = 0, $, _ = 0, E = 0, S = "";
    for (; v = w.exec(r); )
      E = v.index, E - b > h && ($ = _ > b ? _ : E, S += `
` + r.slice(b, $), b = $ + 1), _ = E;
    return S += `
`, r.length - b > h && _ > b ? S += r.slice(b, _) + `
` + r.slice(_ + 1) : S += r.slice(b), S.slice(1);
  }
  function mi(r) {
    let h = "", w = 0;
    for (let v = 0; v < r.length; w >= 65536 ? v += 2 : v++) {
      w = X(r, v);
      const b = H[w];
      !b && oe(w) ? (h += r[v], w >= 65536 && (h += r[v + 1])) : h += b || V(w);
    }
    return h;
  }
  function Ve(r, h, w) {
    let v = "";
    const b = r.tag;
    for (let $ = 0, _ = w.length; $ < _; $ += 1) {
      let E = w[$];
      r.replacer && (E = r.replacer.call(w, String($), E)), (y(r, h, E, !1, !1) || typeof E > "u" && y(r, h, null, !1, !1)) && (v !== "" && (v += "," + (r.condenseFlow ? "" : " ")), v += r.dump);
    }
    r.tag = b, r.dump = "[" + v + "]";
  }
  function Qe(r, h, w, v) {
    let b = "";
    const $ = r.tag;
    for (let _ = 0, E = w.length; _ < E; _ += 1) {
      let S = w[_];
      r.replacer && (S = r.replacer.call(w, String(_), S)), (y(r, h + 1, S, !0, !0, !1, !0) || typeof S > "u" && y(r, h + 1, null, !0, !0, !1, !0)) && ((!v || b !== "") && (b += me(r, h)), r.dump && p === r.dump.charCodeAt(0) ? b += "-" : b += "- ", b += r.dump);
    }
    r.tag = $, r.dump = b || "[]";
  }
  function gi(r, h, w) {
    let v = "";
    const b = r.tag, $ = Object.keys(w);
    for (let _ = 0, E = $.length; _ < E; _ += 1) {
      let S = "";
      v !== "" && (S += ", "), r.condenseFlow && (S += '"');
      const O = $[_];
      let R = w[O];
      r.replacer && (R = r.replacer.call(w, O, R)), y(r, h, O, !1, !1) && (r.dump.length > 1024 && (S += "? "), S += r.dump + (r.condenseFlow ? '"' : "") + ":" + (r.condenseFlow ? "" : " "), y(r, h, R, !1, !1) && (S += r.dump, v += S));
    }
    r.tag = b, r.dump = "{" + v + "}";
  }
  function e(r, h, w, v) {
    let b = "";
    const $ = r.tag, _ = Object.keys(w);
    if (r.sortKeys === !0)
      _.sort();
    else if (typeof r.sortKeys == "function")
      _.sort(r.sortKeys);
    else if (r.sortKeys)
      throw new t("sortKeys must be a boolean or a function");
    for (let E = 0, S = _.length; E < S; E += 1) {
      let O = "";
      (!v || b !== "") && (O += me(r, h));
      const R = _[E];
      let D = w[R];
      if (r.replacer && (D = r.replacer.call(w, R, D)), !y(r, h + 1, R, !0, !0, !0))
        continue;
      const P = r.tag !== null && r.tag !== "?" || r.dump && r.dump.length > 1024;
      P && (r.dump && p === r.dump.charCodeAt(0) ? O += "?" : O += "? "), O += r.dump, P && (O += me(r, h)), y(r, h + 1, D, !0, P) && (r.dump && p === r.dump.charCodeAt(0) ? O += ":" : O += ": ", O += r.dump, b += O);
    }
    r.tag = $, r.dump = b || "{}";
  }
  function u(r, h, w) {
    const v = w ? r.explicitTypes : r.implicitTypes;
    for (let b = 0, $ = v.length; b < $; b += 1) {
      const _ = v[b];
      if ((_.instanceOf || _.predicate) && (!_.instanceOf || typeof h == "object" && h instanceof _.instanceOf) && (!_.predicate || _.predicate(h))) {
        if (w ? _.multi && _.representName ? r.tag = _.representName(h) : r.tag = _.tag : r.tag = "?", _.represent) {
          const E = r.styleMap[_.tag] || _.defaultStyle;
          let S;
          if (o.call(_.represent) === "[object Function]")
            S = _.represent(h, E);
          else if (s.call(_.represent, E))
            S = _.represent[E](h, E);
          else
            throw new t("!<" + _.tag + '> tag resolver accepts not "' + E + '" style');
          r.dump = S;
        }
        return !0;
      }
    }
    return !1;
  }
  function y(r, h, w, v, b, $, _) {
    r.tag = null, r.dump = w, u(r, w, !1) || u(r, w, !0);
    const E = o.call(r.dump), S = v;
    v && (v = r.flowLevel < 0 || r.flowLevel > h);
    const O = E === "[object Object]" || E === "[object Array]";
    let R, D;
    if (O && (R = r.duplicates.indexOf(w), D = R !== -1), (r.tag !== null && r.tag !== "?" || D || r.indent !== 2 && h > 0) && (b = !1), D && r.usedDuplicates[R])
      r.dump = "*ref_" + R;
    else {
      if (O && D && !r.usedDuplicates[R] && (r.usedDuplicates[R] = !0), E === "[object Object]")
        v && Object.keys(r.dump).length !== 0 ? (e(r, h, r.dump, b), D && (r.dump = "&ref_" + R + r.dump)) : (gi(r, h, r.dump), D && (r.dump = "&ref_" + R + " " + r.dump));
      else if (E === "[object Array]")
        v && r.dump.length !== 0 ? (r.noArrayIndent && !_ && h > 0 ? Qe(r, h - 1, r.dump, b) : Qe(r, h, r.dump, b), D && (r.dump = "&ref_" + R + r.dump)) : (Ve(r, h, r.dump), D && (r.dump = "&ref_" + R + " " + r.dump));
      else if (E === "[object String]")
        r.tag !== "?" && pi(r, r.dump, h, $, S);
      else {
        if (E === "[object Undefined]")
          return !1;
        if (r.skipInvalid) return !1;
        throw new t("unacceptable kind of an object to dump " + E);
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
  function x(r, h) {
    const w = [], v = [];
    m(r, w, v);
    const b = v.length;
    for (let $ = 0; $ < b; $ += 1)
      h.duplicates.push(w[v[$]]);
    h.usedDuplicates = new Array(b);
  }
  function m(r, h, w) {
    if (r !== null && typeof r == "object") {
      const v = h.indexOf(r);
      if (v !== -1)
        w.indexOf(v) === -1 && w.push(v);
      else if (h.push(r), Array.isArray(r))
        for (let b = 0, $ = r.length; b < $; b += 1)
          m(r[b], h, w);
      else {
        const b = Object.keys(r);
        for (let $ = 0, _ = b.length; $ < _; $ += 1)
          m(r[b[$]], h, w);
      }
    }
  }
  function A(r, h) {
    h = h || {};
    const w = new hi(h);
    w.noRefs || x(r, w);
    let v = r;
    return w.replacer && (v = w.replacer.call({ "": v }, "", v)), y(w, 0, v, !0, !0) ? w.dump + `
` : "";
  }
  return qi.dump = A, qi;
}
var Lt;
function Zn() {
  if (Lt) return z;
  Lt = 1;
  const i = Jn(), t = Wn();
  function n(o, s) {
    return function() {
      throw new Error("Function yaml." + o + " is removed in js-yaml 4. Use yaml." + s + " instead, which is now safe by default.");
    };
  }
  return z.Type = K(), z.Schema = Jt(), z.FAILSAFE_SCHEMA = Qt(), z.JSON_SCHEMA = rn(), z.CORE_SCHEMA = on(), z.DEFAULT_SCHEMA = Vi(), z.load = i.load, z.loadAll = i.loadAll, z.dump = t.dump, z.YAMLException = qe(), z.types = {
    binary: ln(),
    float: nn(),
    map: Vt(),
    null: Xt(),
    pairs: un(),
    set: dn(),
    timestamp: sn(),
    bool: en(),
    int: tn(),
    merge: an(),
    omap: cn(),
    seq: Zt(),
    str: Wt()
  }, z.safeLoad = n("safeLoad", "load"), z.safeLoadAll = n("safeLoadAll", "loadAll"), z.safeDump = n("safeDump", "dump"), z;
}
var Vn = Zn();
const Qn = /* @__PURE__ */ Gn(Vn), {
  Type: wr,
  Schema: $r,
  FAILSAFE_SCHEMA: Ar,
  JSON_SCHEMA: hn,
  CORE_SCHEMA: kr,
  DEFAULT_SCHEMA: Sr,
  load: Xn,
  loadAll: Cr,
  dump: er,
  YAMLException: Er,
  types: Tr,
  safeLoad: Or,
  safeLoadAll: Mr,
  safeDump: Rr
} = Qn, de = (i) => er(i, { schema: hn, noRefs: !0, lineWidth: -1 });
function Te(i, t = !1) {
  const n = i.trim() ? Xn(i, { schema: hn }) : [], s = (Array.isArray(n) ? n : [n]).map((a) => {
    if (t && typeof a == "string" && /{{|{%/.test(a))
      return { condition: "template", value_template: a };
    if (!a || typeof a != "object" || Array.isArray(a))
      throw new ne(t ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions.");
    return a;
  });
  try {
    JSON.stringify(s, (a, l) => {
      if (typeof l == "number" && !Number.isFinite(l)) throw new TypeError();
      return l;
    });
  } catch {
    throw new ne("Remove circular references and non-finite numbers from the YAML.");
  }
  return s;
}
class ne extends Error {
}
function pn(i, t = 0) {
  if (i instanceof Error) return i.message;
  if (typeof i == "string") return i;
  if (i && typeof i == "object" && t < 3) {
    const n = i, o = pn(n.message ?? n.error ?? n.reason, t + 1), s = typeof n.code == "string" ? n.code : "";
    if (s && o) return `${o} (${s})`;
    if (o || s) return o || s;
    try {
      return JSON.stringify(i);
    } catch {
      return "";
    }
  }
  return "";
}
const ir = (i) => {
  const t = pn(i) || "No details were returned.", n = t.toLowerCase();
  let o = "Home Assistant couldn’t save this deferred action.";
  return /revision/.test(n) ? o = "This action changed elsewhere. Close the editor, reopen it, and try again." : /permission|unauthorized|admin/.test(n) ? o = "You need administrator access to manage deferred actions." : /job_key|same key/.test(n) ? o = "Check that the job key is available." : /valid_until/.test(n) ? o = "‘Don’t run after’ must be later than the scheduled time." : /invalid_time|execution time|execute_at/.test(n) ? o = "Check the scheduled time and time zone." : /storage|disk/.test(n) ? o = "Home Assistant couldn’t confirm the save. Check storage before trying again." : /condition/.test(n) ? o = "One or more conditions are incomplete or invalid." : /sequence|action/.test(n) && (o = "The action sequence is incomplete or invalid."), { message: o, details: t };
}, tr = (i) => {
  if (i instanceof ne) return { message: i.message };
  const t = ir(i);
  return { message: t.message, ...t.details === t.message ? {} : { details: t.details } };
}, nr = {
  action: { action: {} },
  condition: { condition: {} },
  target: { target: {} },
  entity: { entity: { multiple: !0 } }
};
async function rr(i) {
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
const ni = /* @__PURE__ */ new WeakMap();
function or(i) {
  return ni.has(i) || ni.set(i, structuredClone(i)), ni.get(i);
}
function sr(i) {
  const t = structuredClone(i);
  return i && ni.set(t, i), t;
}
function ei(i, t, n, o, s) {
  return C`<ha-selector
    .hass=${i} .narrow=${s} .selector=${nr[t]} .name=${t} .value=${or(n)}
    @value-changed=${(a) => {
    a.stopPropagation(), o(sr(a.detail.value));
  }}
  ></ha-selector>`;
}
const ar = (i) => i ? Array.isArray(i) ? i : [i] : [];
function Nt(i, t, n) {
  const o = [
    ["entity_id", "Entities", Object.entries(i.states ?? {}).map(([s, a]) => [s, a.attributes.friendly_name ?? s])],
    ["device_id", "Devices", Object.entries(i.devices ?? {}).map(([s, a]) => [s, a.name_by_user ?? a.name ?? s])],
    ["area_id", "Areas", Object.entries(i.areas ?? {}).map(([s, a]) => [s, a.name])]
  ];
  return C`<div class="fallback-target">${o.map(([s, a, l]) => {
    const p = ar(t[s]), g = new Map(p.map((c) => [c, c]));
    for (const [c, d] of l) c && d && g.set(c, d);
    return g.size ? C`<label>${a}<select multiple @change=${(c) => {
      const d = Array.from(c.currentTarget.selectedOptions, (k) => k.value), f = { ...t };
      d.length ? f[s] = d : delete f[s], n(f);
    }}>${Array.from(g, ([c, d]) => C`<option value=${c} .selected=${p.includes(c)}>${d} (${c})</option>`)}</select></label>` : M;
  })}</div>`;
}
function Ui(i, t = Date.now()) {
  const n = Math.round((new Date(i).getTime() - t) / 1e3), o = Math.abs(n), [s, a] = o >= 86400 ? [Math.round(o / 86400), "day"] : o >= 3600 ? [Math.round(o / 3600), "hour"] : o >= 60 ? [Math.round(o / 60), "minute"] : [o, "second"];
  return `${n < 0 ? "overdue by" : "in"} ${s} ${a}${s === 1 ? "" : "s"}`;
}
const te = (i, t) => new Intl.DateTimeFormat(void 0, {
  dateStyle: "medium",
  timeStyle: "short",
  ...t ? { timeZone: t } : {}
}).format(new Date(i)), Dt = (i, t) => {
  const n = new Intl.DateTimeFormat("en-CA", { timeZone: t, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(i), o = (s) => n.find((a) => a.type === s)?.value ?? "";
  return `${o("year")}-${o("month")}-${o("day")}`;
}, lr = (i, t = /* @__PURE__ */ new Date(), n = "UTC") => {
  const o = [...i].sort((f, k) => f.execute_at.localeCompare(k.execute_at)), s = Dt(t, n), [a, l, p] = s.split("-").map(Number), g = new Date(Date.UTC(a, l - 1, p + 1)).toISOString().slice(0, 10);
  let c = !1;
  const d = /* @__PURE__ */ new Map();
  for (const f of o) {
    const k = new Date(f.execute_at);
    let I;
    if (f.status === "paused") I = "Paused";
    else if (k.getTime() < t.getTime()) I = "Overdue";
    else if (!c)
      I = "Next", c = !0;
    else {
      const Y = Dt(k, n);
      I = Y === s ? "Later today" : Y === g ? "Tomorrow" : "Later";
    }
    d.set(I, [...d.get(I) ?? [], f]);
  }
  return ["Paused", "Overdue", "Next", "Later today", "Tomorrow", "Later"].flatMap((f) => d.has(f) ? [{ label: f, jobs: d.get(f) }] : []);
}, cr = (i, t) => {
  const n = t.trim().toLocaleLowerCase();
  return n ? [i.name, i.description, i.job_key, ...i.tags, ...i.target_entities, ...i.explicit_target_entities].filter(Boolean).some((o) => String(o).toLocaleLowerCase().includes(n)) : !0;
}, Ft = (i) => i.status === "completed" ? i.terminal_reason || "Script finished" : i.status === "cancelled" ? /replac/i.test(i.terminal_reason ?? "") ? "Replaced by another scheduled action" : i.terminal_reason || "Cancelled before it ran" : i.status === "missed" ? i.terminal_reason || "Missed its run window" : i.status === "skipped" ? /condition/i.test(i.terminal_reason ?? "") ? "Skipped because conditions were not met" : i.terminal_reason || "Skipped" : i.status === "expired" ? "Expired after its ‘don’t run after’ time" : i.status === "failed" ? /interrupt|restart|shutdown/i.test(`${i.terminal_reason ?? ""} ${i.last_error ?? ""}`) ? "Interrupted while running" : "Failed while running" : i.status, Pt = (i) => typeof i.action == "string" || typeof i.service == "string" ? "service call" : i.if ? "If / Then" : i.choose ? "Choose" : i.repeat ? "Repeat" : i.parallel ? "Parallel" : i.delay !== void 0 ? "Delay" : i.wait_template ? "Wait for template" : "advanced action", ur = (i) => {
  if (!i.length) return "No actions configured";
  if (i.length === 1) {
    const n = i[0], o = n.action ?? n.service;
    return typeof o == "string" ? `Run ${o}` : `Run ${Pt(n)} block`;
  }
  const t = i.map(Pt);
  return `Run ${i.length} steps (${t.slice(0, 3).join(", ")}${t.length > 3 ? ", …" : ""}) in order`;
}, Hi = (i) => {
  const t = i.runFor ? `Run ${i.runFor.start}, then ${i.runFor.end} after ${i.runFor.duration}` : ur(i.sequence), n = i.hasConditions ? ` Conditions are checked at run time; if unmet, ${i.conditionFailure === "fail" ? "the job fails" : i.conditionFailure === "cancel" ? "the job is cancelled" : "this run is skipped"}.` : "", o = `${i.overdue ? ` ${i.overdue}.` : ""}${i.validUntil ? ` It will not run after ${i.validUntil}.` : ""}`;
  return `${i.when}: ${t}.${n}${o}`;
}, dr = [5, 15, 30, 60], Yi = (i) => i?.explicit_target_entities ?? [], Z = (i) => ["completed", "cancelled", "failed", "missed", "skipped", "expired"].includes(i), qt = (i) => {
  const t = i.overdue_policy ? "job override" : "inherited";
  return i.effective_overdue_policy === "execute_within_grace" ? `Run only if less than ${i.effective_overdue_grace_minutes} minutes late (${t})` : `${i.effective_overdue_policy === "execute" ? "Run when Home Assistant comes back" : "Don’t run"} (${t})`;
};
function hr(i, t) {
  const n = Z(i.status), o = Z(t.status);
  if (n !== o) return n ? 1 : -1;
  const s = (l) => Date.parse(l.completed_at || l.modified_at || l.execute_at);
  return (n ? s(t) - s(i) : Date.parse(i.execute_at) - Date.parse(t.execute_at)) || i.id.localeCompare(t.id);
}
const pr = (i) => new Intl.DateTimeFormat("en-GB", {
  timeZone: i,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
}), Bi = (i, t) => {
  const n = pr(t).formatToParts(i), o = (s) => Number(n.find((a) => a.type === s)?.value);
  return { year: o("year"), month: o("month"), day: o("day"), hour: o("hour"), minute: o("minute"), second: o("second") };
}, fr = (i) => {
  const t = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(i);
  if (!t) throw new RangeError("Invalid local date/time");
  const n = { year: Number(t[1]), month: Number(t[2]), day: Number(t[3]), hour: Number(t[4]), minute: Number(t[5]), second: Number(t[6] ?? 0) }, o = new Date(Date.UTC(n.year, n.month - 1, n.day, n.hour, n.minute, n.second));
  if (o.getUTCFullYear() !== n.year || o.getUTCMonth() + 1 !== n.month || o.getUTCDate() !== n.day || o.getUTCHours() !== n.hour || o.getUTCMinutes() !== n.minute || o.getUTCSeconds() !== n.second) throw new RangeError("Invalid local date/time");
  return n;
}, mr = (i, t) => i.year === t.year && i.month === t.month && i.day === t.day && i.hour === t.hour && i.minute === t.minute && i.second === t.second, Ut = (i) => Date.UTC(i.year, i.month - 1, i.day, i.hour, i.minute, i.second), ii = (i) => String(i).padStart(2, "0"), gr = 3600 * 1e3, yr = (i, t) => {
  const n = Ut(i), o = /* @__PURE__ */ new Set();
  for (let s = -48; s <= 48; s += 6) {
    const a = n + s * gr;
    o.add(Ut(Bi(new Date(a), t)) - a);
  }
  return [...new Set([...o].map((s) => n - s).filter((s) => mr(Bi(new Date(s), t), i)))].sort((s, a) => s - a);
}, Oe = (i, t) => {
  const n = new Date(i);
  if (Number.isNaN(n.getTime())) throw new RangeError("Invalid timestamp");
  const o = Bi(n, t);
  return `${o.year}-${ii(o.month)}-${ii(o.day)}T${ii(o.hour)}:${ii(o.minute)}`;
}, Ht = (i, t) => {
  const n = yr(fr(i), t);
  if (!n.length) throw new RangeError("This wall-clock time does not exist in the selected timezone");
  if (n.length > 1) throw new RangeError("This wall-clock time occurs twice because the clocks change; use an explicit-offset API timestamp to choose the intended occurrence");
  return new Date(n[0]).toISOString();
};
var vr = Object.defineProperty, br = Object.getOwnPropertyDescriptor, N = (i, t, n, o) => {
  for (var s = o > 1 ? void 0 : o ? br(t, n) : t, a = i.length - 1, l; a >= 0; a--)
    (l = i[a]) && (s = (o ? l(t, n, s) : l(s)) || s);
  return o && s && vr(t, n, s), s;
};
const Yt = {
  "light.turn_on": "light.turn_off",
  "switch.turn_on": "switch.turn_off",
  "fan.turn_on": "fan.turn_off",
  "input_boolean.turn_on": "input_boolean.turn_off",
  "media_player.media_play": "media_player.media_pause"
};
let L = class extends Re {
  constructor() {
    super(...arguments), this.jobs = [], this.summary = { pending: 0, paused: 0, failed: 0 }, this.tab = "Pending", this.creationKind = "later", this.scheduleMode = "delay", this.narrow = !1, this.visualActions = [], this.resolutionEntities = [], this.actionYaml = "", this.conditionMode = "visual", this.visualConditions = [], this.conditionsYaml = "", this.conditionFailure = "skip", this.overduePolicy = "", this.overdueGraceMinutes = "", this.validUntil = "", this.editTime = "", this.runForTarget = {}, this.runForStart = "light.turn_on", this.runForEnd = "light.turn_off", this.jobKey = "", this.previewDelay = 20, this.previewUnit = "minutes", this.saving = !1, this.operations = /* @__PURE__ */ new Set(), this.quarantined = 0, this.refreshAgain = !1, this.onReady = () => {
      const i = this.connectionGeneration;
      queueMicrotask(() => {
        i === this.connectionGeneration && this.bindConnection();
      });
    }, this.search = "", this.tagFilter = "", this.connectionGeneration = 0, this.refreshing = !1, this.bufferedPush = [];
  }
  connectedCallback() {
    super.connectedCallback(), this.clock = window.setInterval(() => this.requestUpdate(), 1e3), this.hasUpdated && this.bindConnection();
  }
  disconnectedCallback() {
    this.detachConnection(), this.clock && window.clearInterval(this.clock), this.clock = void 0, window.clearTimeout(this.editorTimer), super.disconnectedCallback();
  }
  firstUpdated() {
    this.bindConnection(), this.prepareEditors();
  }
  async prepareEditors() {
    let i;
    try {
      this.nativeReady = await Promise.race([
        rr(this.hass),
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
    i.has("hass") && this.trackedConnection !== this.hass?.connection && this.bindConnection(), ["editor", "creationKind", "conditionMode", "nativeReady"].some((t) => i.has(t)) && (window.clearTimeout(this.editorTimer), !(!this.editor || !this.nativeReady) && (this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const t = this.renderRoot.querySelectorAll("ha-selector");
      Array.from(t).some((n) => !customElements.get("ha-selector-" + n.name)) && (this.editor.mode === "visual" && this.switchActionMode(), this.conditionMode === "visual" && this.switchConditionMode(), this.nativeReady = !1);
    }, 1e4)));
  }
  detachConnection() {
    this.connectionGeneration += 1, this.trackedConnection?.removeEventListener?.("ready", this.onReady), this.trackedConnection = void 0, this.unsubscribe && Promise.resolve(this.unsubscribe()).catch(() => {
    }), this.unsubscribe = void 0, this.refreshing = !1, this.refreshAgain = !1, this.bufferedPush = [];
  }
  bindConnection() {
    this.detachConnection(), !(!this.isConnected || !this.hass?.connection) && (this.trackedConnection = this.hass.connection, this.trackedConnection.addEventListener?.("ready", this.onReady), this.initialize(this.connectionGeneration));
  }
  async initialize(i) {
    this.refreshing = !0;
    try {
      const t = await Kn(this.hass, (n) => {
        i === this.connectionGeneration && this.handlePush(n);
      });
      if (i !== this.connectionGeneration) {
        await t();
        return;
      }
      this.unsubscribe = t;
    } catch (t) {
      i === this.connectionGeneration && this.setError(t);
    }
    i === this.connectionGeneration && (this.refreshing = !1, await this.refresh());
  }
  async refresh() {
    if (this.refreshing) {
      this.refreshAgain = !0;
      return;
    }
    this.refreshing = !0;
    const i = this.connectionGeneration;
    try {
      const t = await Un(this.hass);
      if (i !== this.connectionGeneration) return;
      this.jobs = t.jobs, this.quarantined = t.quarantined ?? 0, this.selected && (this.selected = t.jobs.find((n) => n.id === this.selected?.id)), this.recalculate();
    } catch (t) {
      i === this.connectionGeneration && this.setError(t);
    } finally {
      if (i === this.connectionGeneration) {
        this.refreshing = !1;
        const t = this.bufferedPush.splice(0), n = this.refreshAgain || t.some((o) => o.event === "history_cleaned");
        this.refreshAgain = !1;
        for (const o of t) o.event !== "history_cleaned" && this.applyPush(o);
        n && this.refresh();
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
    if (i.event === "job_deleted" && i.job_id)
      this.jobs = this.jobs.filter((t) => t.id !== i.job_id), this.selected?.id === i.job_id && (this.selected = void 0);
    else if (i.job) {
      const t = this.jobs.findIndex((n) => n.id === i.job?.id);
      if (t >= 0 && this.jobs[t].revision > i.job.revision) return;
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
    return this.jobs.filter((i) => this.tab === "All" || this.tab === "Pending" && ["pending", "executing"].includes(i.status) || this.tab === "Paused" && i.status === "paused" || this.tab === "Failed" && i.status === "failed" || this.tab === "History" && Z(i.status)).filter((i) => cr(i, this.search)).filter((i) => !this.tagFilter || i.tags.includes(this.tagFilter)).sort(hr);
  }
  get timeZone() {
    return this.hass?.config?.time_zone ?? "UTC";
  }
  async operate(i, t, n = {}) {
    if (this.menuJobId = void 0, ["cancel", "delete", "execute_now", "stop"].includes(i)) {
      this.confirmAction = { operation: i, job: t };
      return;
    }
    await this.performOperation(i, t, n);
  }
  async performOperation(i, t, n = {}) {
    const o = i + "/" + t.id;
    if (!this.operations.has(o)) {
      this.operations = new Set(this.operations).add(o), this.error = void 0, this.errorDetails = void 0;
      try {
        await zn(this.hass, i, t.id, { ...n, expected_revision: t.revision }), i === "delete" && (this.selected = void 0);
      } catch (s) {
        this.setError(s);
      } finally {
        const s = new Set(this.operations);
        s.delete(o), this.operations = s;
      }
    }
  }
  setError(i) {
    const t = tr(i);
    this.error = t.message, this.errorDetails = t.details;
  }
  openEditor(i) {
    const t = i?.sequence ?? [];
    this.visualActions = structuredClone(t), this.actionYaml = de(t), this.visualConditions = structuredClone(i?.conditions ?? []), this.conditionMode = this.nativeReady === !1 ? "yaml" : "visual", this.conditionsYaml = i?.conditions.length ? de(i.conditions) : "", this.runForTarget = {}, this.runForStart = this.hass.services?.light?.turn_on ? "light.turn_on" : "switch.turn_on", this.runForEnd = Yt[this.runForStart] ?? "", this.resolutionEntities = [...Yi(i)], this.conditionFailure = i?.condition_failure ?? "skip", this.overduePolicy = i?.overdue_policy ?? "", this.overdueGraceMinutes = i?.overdue_grace ? String(i.effective_overdue_grace_minutes) : "", this.validUntil = i?.valid_until ? Oe(i.valid_until, this.timeZone) : "", this.editTime = i ? Oe(i.execute_at, this.timeZone) : "", this.scheduleMode = i ? "absolute" : "delay", this.creationKind = "later", this.jobKey = i?.job_key ?? "", this.previewDelay = 20, this.previewUnit = "minutes", this.editor = { job: i, mode: this.nativeReady === !1 ? "yaml" : "visual" }, this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0;
  }
  openRunFor() {
    this.openEditor(), this.creationKind = "run_for";
  }
  primaryOperation(i) {
    if (i.status === "executing") return { label: "Stop", icon: "mdi:stop", operation: "stop" };
    if (i.status === "pending") return { label: "Pause", icon: "mdi:pause", operation: "pause" };
    if (i.status === "paused") return { label: "Resume", icon: "mdi:play", operation: "resume" };
    if (["failed", "missed"].includes(i.status)) return { label: "Run now", icon: "mdi:play", operation: "execute_now" };
    if (["completed", "cancelled", "skipped", "expired"].includes(i.status)) return { label: "Schedule again", icon: "mdi:calendar-plus", operation: "duplicate" };
  }
  renderMenu(i) {
    return this.menuJobId !== i.id ? M : C`<div class="menu" @click=${(t) => t.stopPropagation()}>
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
    }}><ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend</button>`}` : M}
      ${["pending", "paused", "failed", "missed"].includes(i.status) ? C`<button @click=${() => this.operate("execute_now", i)}><ha-icon icon="mdi:play"></ha-icon>Run now</button>` : M}
      <button @click=${() => {
      this.quickDialog = { job: i, kind: "duplicate" }, this.menuJobId = void 0;
    }}><ha-icon icon=${Z(i.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon>${Z(i.status) ? "Schedule again" : "Duplicate"}</button>
      ${["pending", "paused"].includes(i.status) ? C`<button class="warning" @click=${() => this.operate("cancel", i)}><ha-icon icon="mdi:cancel"></ha-icon>Cancel</button>` : M}
      ${i.status !== "executing" ? C`<button class="danger" @click=${() => this.operate("delete", i)}><ha-icon icon="mdi:delete-outline"></ha-icon>Delete</button>` : M}
    </div>`;
  }
  renderTime(i) {
    if (i.status === "pending") return C`${te(i.execute_at, this.timeZone)} · ${Ui(i.execute_at)}`;
    if (Z(i.status)) {
      const t = i.completed_at || i.modified_at;
      return C`${i.completed_at ? "Finished" : "Last updated"} ${te(t, this.timeZone)}`;
    }
    return C`Scheduled for ${te(i.execute_at, this.timeZone)}`;
  }
  renderJob(i) {
    const t = this.primaryOperation(i);
    return C`<article class="job" @click=${() => {
      this.selected = i;
    }}>
      <div class="job-icon"><ha-icon icon=${i.status === "failed" ? "mdi:alert-circle-outline" : "mdi:clock-outline"}></ha-icon></div>
      <div class="job-body">
        <div class="job-head"><h3>${i.name}</h3>${i.status !== "pending" ? C`<span class="status ${i.status}">${i.status}</span>` : M}</div>
        <div class="time">${this.renderTime(i)}</div>
        ${i.needs_review && ["pending", "paused"].includes(i.status) ? C`<p class="review">Review the actions and save to confirm who should run them.</p>` : M}
        ${i.waiting_for_targets ? C`<p>Waiting for targets to become available</p>` : M}
        <p>${i.action_summary}</p>
        ${Z(i.status) || i.status === "failed" ? C`<p class="compact outcome">${Ft(i)}</p>` : i.terminal_reason ? C`<p class="compact">${i.terminal_reason}</p>` : M}
        ${i.last_error ? C`<div class="error compact">${i.last_error}</div>` : M}
      </div>
      <div class="row-actions" @click=${(n) => n.stopPropagation()}>
        ${t ? C`<button class="quiet" ?disabled=${this.operations.has(t.operation + "/" + i.id)} @click=${() => t.operation === "duplicate" ? this.quickDialog = { job: i, kind: "duplicate" } : this.operate(t.operation, i)}><ha-icon icon=${t.icon}></ha-icon>${t.label}</button>` : M}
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
      <section class="detail-summary"><div><span>Scheduled</span><strong>${te(i.execute_at, this.timeZone)}</strong><small>${i.status === "pending" ? Ui(i.execute_at) : Z(i.status) ? this.renderTime(i) : ""}</small></div><div><span>Outcome / action</span><strong>${Z(i.status) || i.status === "failed" ? Ft(i) : i.action_summary}</strong></div></section>
      ${!this.editor && !this.quickDialog && !this.confirmAction ? this.renderError() : M}
      <section class="preview"><ha-icon icon="mdi:eye-outline"></ha-icon><div><strong>What will happen</strong><span>${Hi({ sequence: i.sequence, when: `At ${te(i.execute_at, this.timeZone)}`, hasConditions: i.has_conditions, conditionFailure: i.condition_failure, overdue: qt(i), validUntil: i.valid_until ? te(i.valid_until, this.timeZone) : void 0 })}</span></div></section>
      ${i.description ? C`<p>${i.description}</p>` : M}
      <div class="detail-actions">
        ${["pending", "paused"].includes(i.status) ? C`<button class="primary" @click=${() => this.openEditor(i)}>Edit action</button><button @click=${() => {
      this.quickDialog = { job: i, kind: "reschedule" };
    }}>Change time</button>` : M}
      </div>
      ${i.status === "pending" ? C`<div class="snooze"><span>Snooze</span><div class="chips">${dr.map((t) => C`<button @click=${() => this.operate("snooze", i, { duration: { minutes: t } })}>+${t < 60 ? `${t} min` : "1 hour"}</button>`)}</div><button class="link" @click=${() => {
      this.quickDialog = { job: i, kind: "snooze" };
    }}>Custom</button></div>` : M}
      <details><summary>Additional information</summary><dl>
        ${Object.entries({
      "Job ID": i.id,
      Status: i.status,
      "Scheduled UTC": i.execute_at,
      "Don’t run after": i.valid_until ? `${te(i.valid_until, this.timeZone)} (${i.valid_until})` : "—",
      Conditions: i.has_conditions ? `Yes — ${i.condition_failure === "skip" ? "skip this run" : i.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met` : "None",
      "Overdue behavior": qt(i),
      Created: i.created_at,
      Modified: i.modified_at,
      Completed: i.completed_at || "—",
      Source: i.source,
      "Job key": i.job_key || "—",
      Tags: i.tags.join(", ") || "—",
      "Resolved targets": i.target_entities.join(", ") || "—",
      "Resolution hints": Yi(i).join(", ") || "—",
      Revision: String(i.revision),
      "Terminal reason": i.terminal_reason || "—",
      "Last error": i.last_error || "—"
    }).map(([t, n]) => C`<dt>${t}</dt><dd>${n}</dd>`)}
      </dl></details>
      <details><summary>Action sequence YAML</summary><pre>${de(i.sequence)}</pre></details>
      ${i.has_conditions ? C`<details><summary>Execution conditions YAML</summary><pre>${de(i.conditions)}</pre></details>` : M}
      <details><summary>Attribution and diagnostics</summary><pre>${JSON.stringify(i.attribution, null, 2)}</pre>${Object.keys(i.linkage).length ? C`<pre>${JSON.stringify(i.linkage, null, 2)}</pre>` : M}</details>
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
    }}><ha-icon icon="mdi:close"></ha-icon></button>${this.renderError()}</header>
      <div class="editor-body">
        ${this.nativeReady === !1 ? C`<p role="status">Home Assistant’s editors are unavailable. Use YAML or select targets below.</p>` : M}
        ${i ? M : C`<div class="segmented creation-kind"><button type="button" class=${this.creationKind === "later" ? "active" : ""} @click=${() => {
      this.creationKind = "later";
    }}>Do something later</button><button type="button" class=${t ? "active" : ""} @click=${() => {
      this.creationKind = "run_for";
    }}>Run something for a while</button></div>`}
        <label class="editor-name">Name<input name="name" required .value=${i?.name ?? ""} placeholder="Turn off office heater"></label>
        ${t ? this.renderRunForFields() : C`
          ${this.renderScheduleFields()}
          <section class="editor-section action-editor"><div class="section-head"><div><h3>Actions</h3><small>What should Home Assistant do?</small></div><div class="section-tools"><span class="section-status">${this.editorActionStatus()}</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchActionMode()}>${this.editor?.mode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div></div>
            ${this.editor?.mode === "visual" ? this.nativeReady ? ei(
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
            ${this.nativeReady === !1 ? this.renderFallbackTargets() : M}
          </section>
          ${this.renderNormalOptions(i)}
        `}
        <details class="editor-disclosure advanced developer-options"><summary><span class="disclosure-copy"><strong>Developer and automation options</strong><small>Job key, tags, and resolution hints</small></span><span class="disclosure-meta"><span class="section-status">Advanced</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
          <label>Job key<input name="job_key" .value=${this.jobKey} @input=${(n) => {
      this.jobKey = n.currentTarget.value;
    }}><small>Optional stable identifier for automations.</small></label>
          ${!i && this.jobKey.trim() ? C`<label>When another action has this job key<select name="conflict_mode"><option value="keep_all">Keep both actions</option><option value="replace_same_key">Replace the existing action</option><option value="cancel_same_key">Cancel the existing action</option><option value="reject_same_key">Do not create this action</option></select></label>` : M}
          <label>Tags<input name="tags" .value=${i?.tags.join(", ") ?? ""} placeholder="heating, office"><small>Separate tags with commas.</small></label>
          ${t ? M : C`<div class="hints">Resolution entity hints
            ${this.nativeReady ? ei(
      this.hass,
      "entity",
      this.resolutionEntities,
      (n) => {
        this.resolutionEntities = n ?? [];
      },
      this.narrow
    ) : C`<input aria-label="Resolution entity hints" .value=${this.resolutionEntities.join(", ")}
                @change=${(n) => {
      this.resolutionEntities = n.currentTarget.value.split(",").map((o) => o.trim()).filter(Boolean);
    }}>`}
            <small>Use these to find a job without changing its targets.</small>
          </div>`}
        </div></details>
      </div>
      <footer class="editor-footer"><div class="editor-footer-preview"><ha-icon icon="mdi:eye-outline"></ha-icon><div><strong>Summary</strong><span>${this.editorPreview(i)}</span></div></div><div class="footer-actions"><button type="button" @click=${() => {
      this.editor = void 0;
    }}>Cancel</button><button class="primary" ?disabled=${this.saving}>${i ? "Save" : "Create"}</button></div></footer>
    </form></div>`;
  }
  renderScheduleFields() {
    return this.editor?.job ? C`<section class="editor-section schedule-editor">
      <label>Scheduled time (${this.timeZone})<input name="execute_at" type="datetime-local" required
        .value=${this.editTime} @input=${(i) => {
      this.editTime = i.currentTarget.value;
    }}></label>
    </section>` : C`<section class="editor-section schedule-editor"><div class="section-head"><div><h3>When</h3><small>Times use Home Assistant’s time zone (${this.timeZone}).</small></div><span class="section-status">${this.editorScheduleStatus()}</span></div><div class="segmented"><button type="button" class=${this.scheduleMode === "delay" ? "active" : ""} @click=${() => {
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
        ${this.nativeReady ? ei(this.hass, "target", this.runForTarget, (i) => {
      this.runForTarget = i ?? {};
    }, this.narrow) : Nt(this.hass, this.runForTarget, (i) => {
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
    if (!i || i.length !== 1) return M;
    const [t] = i;
    return !t || !(t.action || t.service) || t.entity_id || t.data && typeof t.data == "object" && "entity_id" in t.data || t.target && (typeof t.target != "object" || Array.isArray(t.target)) ? M : C`<details><summary>Choose action targets</summary>
      ${Nt(
      this.hass,
      t.target ?? {},
      (n) => {
        this.actionYaml = de([{ ...t, target: n }]);
      }
    )}
    </details>`;
  }
  renderService(i, t, n) {
    const o = Object.entries(this.hass.services ?? {}).flatMap(([s, a]) => Object.keys(a).map((l) => `${s}.${l}`)).sort();
    return t && !o.includes(t) && o.unshift(t), C`<label>${i}<select aria-label=${i} required
      @change=${(s) => n(s.currentTarget.value)}>
      <option value="" .selected=${!t}>Choose an action</option>
      ${o.map((s) => C`<option value=${s} .selected=${s === t}>${s}</option>`)}
    </select></label>`;
  }
  renderNormalOptions(i) {
    const t = this.editorConditionCount(), n = t === void 0 ? "Check YAML" : t === 0 ? "None" : `${t} ${t === 1 ? "condition" : "conditions"}`, o = t === void 0 || t > 0, s = !!(i?.description || this.validUntil || this.overduePolicy);
    return C`
      <details class="editor-disclosure conditions-editor"><summary><span class="disclosure-copy"><strong>Conditions</strong><small>Only run this action when specific conditions are true.</small></span><span class="disclosure-meta"><span class="section-status">${n}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <div class="section-head"><span class="hint">Conditions are checked when the action is due.</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchConditionMode()}>${this.conditionMode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div>
        ${this.conditionMode === "visual" ? this.nativeReady ? ei(
      this.hass,
      "condition",
      this.visualConditions,
      (a) => {
        (!a || Array.isArray(a)) && (this.visualConditions = a ?? []);
      },
      this.narrow
    ) : C`<p role="status">Loading Home Assistant editors…</p>` : C`<label>Conditions YAML<textarea class="yaml small-yaml" .value=${this.conditionsYaml} @input=${(a) => {
      this.conditionsYaml = a.currentTarget.value;
    }}></textarea><small>Existing and advanced Home Assistant conditions are preserved here.</small></label>`}
        ${o ? C`<label>If the conditions aren’t met<select name="condition_failure" .value=${this.conditionFailure} @change=${(a) => {
      this.conditionFailure = a.currentTarget.value;
    }}><option value="skip">Skip this run and keep it in history</option><option value="cancel">Cancel the action</option><option value="fail">Mark the action as failed</option></select></label>` : M}
      </div></details>
      <details class="editor-disclosure more-options"><summary><span class="disclosure-copy"><strong>More options</strong><small>Description, expiry, and offline behaviour</small></span><span class="disclosure-meta"><span class="section-status">${s ? "Configured" : "Optional"}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <label>Description<textarea name="description" .value=${i?.description ?? ""}></textarea></label>
        <label>Don’t run after<input name="valid_until" type="datetime-local" .value=${this.validUntil} @input=${(a) => {
      this.validUntil = a.currentTarget.value;
    }}><small>The action will never begin at or after this cutoff.</small></label>
        <label>If Home Assistant was offline when this was due<select name="overdue_policy" .value=${this.overduePolicy} @change=${(a) => {
      this.overduePolicy = a.currentTarget.value;
    }}><option value="">Use the integration default</option><option value="execute">Run it when Home Assistant comes back</option><option value="execute_within_grace">Run it only if it is less than the grace period late</option><option value="skip">Don’t run it</option></select></label>
        ${this.overduePolicy === "execute_within_grace" ? C`<label>Grace period (minutes)<input name="overdue_grace_minutes" type="number" min="0" .value=${this.overdueGraceMinutes} @input=${(a) => {
      this.overdueGraceMinutes = a.currentTarget.value;
    }} placeholder="Use integration default"><small>How late the action may be and still run.</small></label>` : C`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes}>`}
      </div></details>`;
  }
  async saveEditor(i) {
    i.preventDefault(), this.error = void 0, this.errorDetails = void 0;
    const t = this.editor?.job, n = i.currentTarget, o = new FormData(n);
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const d = Number(o.get("delay_value")), f = String(o.get("delay_unit"));
        if (!Number.isFinite(d) || d <= 0) throw new ne("Duration must be greater than zero");
        if (!this.runForStart || !this.runForEnd || !Object.values(this.runForTarget).some((k) => k?.length)) throw new ne("Choose a target, start action, and end action");
        this.saving = !0, await Yn(this.hass, {
          name: String(o.get("name")),
          description: String(o.get("description") ?? "") || void 0,
          duration: { [f]: d },
          start_action: this.runForStart,
          end_action: this.runForEnd,
          target: this.runForTarget,
          job_key: String(o.get("job_key") ?? "") || void 0,
          tags: String(o.get("tags") ?? "").split(",").map((k) => k.trim()).filter(Boolean),
          conflict_mode: String(o.get("conflict_mode") ?? "keep_all")
        }), await this.refresh(), this.editor = void 0;
        return;
      }
      const s = this.editor?.mode === "visual" ? this.visualActions : Te(this.actionYaml);
      if (!s.length) throw new ne("Add at least one action.");
      const a = this.conditionMode === "visual" ? this.visualConditions : Te(this.conditionsYaml, !0), l = String(o.get("overdue_grace_minutes") ?? ""), p = t?.overdue_grace ? String(t.effective_overdue_grace_minutes) : "", g = t?.valid_until && this.validUntil === Oe(t.valid_until, this.timeZone) ? t.valid_until : this.validUntil ? this.localWallTimeToIso(this.validUntil) : null, c = {
        name: String(o.get("name")).trim(),
        description: String(o.get("description") ?? "") || null,
        job_key: this.jobKey.trim() || null,
        tags: String(o.get("tags") ?? "").split(",").map((d) => d.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence: s,
        conditions: a,
        condition_failure: this.conditionFailure,
        overdue_policy: this.overduePolicy || null,
        overdue_grace: l === p ? t?.overdue_grace ?? null : l ? { minutes: Number(l) } : null,
        valid_until: g
      };
      if (this.saving = !0, t) {
        const d = { ...t, target_entities: Yi(t) }, f = Object.fromEntries(
          Object.entries(c).filter(([k, I]) => JSON.stringify(d[k] ?? null) !== JSON.stringify(I))
        );
        this.editTime !== Oe(t.execute_at, this.timeZone) && (f.execute_at = this.localWallTimeToIso(this.editTime)), t.needs_review && !Object.keys(f).length && (f.name = t.name), Object.keys(f).length && await Bn(this.hass, { job_id: t.id, expected_revision: t.revision, ...f });
      } else {
        let d;
        if (this.scheduleMode === "absolute") {
          const f = String(o.get("date")), k = String(o.get("time"));
          d = { execute_at: this.localWallTimeToIso(`${f}T${k}`) };
        } else {
          const f = Number(o.get("delay_value")), k = String(o.get("delay_unit"));
          if (!Number.isFinite(f) || f <= 0) throw new ne("Delay must be greater than zero");
          d = { delay: { [k]: f } };
        }
        await Hn(this.hass, { ...c, ...d, conflict_mode: String(o.get("conflict_mode") ?? "keep_all") });
      }
      this.editor = void 0;
    } catch (s) {
      this.setError(s);
    } finally {
      this.saving = !1;
    }
  }
  switchActionMode() {
    if (this.editor)
      try {
        this.editor.mode === "visual" ? (this.actionYaml = de(this.visualActions), this.editor = { ...this.editor, mode: "yaml" }) : (this.visualActions = Te(this.actionYaml), this.editor = { ...this.editor, mode: "visual" });
      } catch (i) {
        this.setError(i);
      }
  }
  switchConditionMode() {
    try {
      this.conditionMode === "visual" ? (this.conditionsYaml = de(this.visualConditions), this.conditionMode = "yaml") : (this.visualConditions = Te(this.conditionsYaml, !0), this.conditionMode = "visual");
    } catch (i) {
      this.setError(i);
    }
  }
  actionLabel(i, t) {
    const n = i.split(".").pop()?.replaceAll("_", " ") ?? "Run action", o = t.entity_id ?? t.device_id ?? t.area_id ?? t.floor_id ?? t.label_id, a = (Array.isArray(o) ? o[0] : o)?.split(".").pop()?.replaceAll("_", " ");
    return `${n.charAt(0).toUpperCase()}${n.slice(1)}${a ? ` ${a}` : ""}`;
  }
  editorPreview(i) {
    const t = this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !i) return Hi({ sequence: [], when: "Now", runFor: { start: this.runForStart, end: this.runForEnd, duration: `${this.previewDelay} ${this.previewUnit}` } });
    if (!t) return "Preview unavailable until the action YAML is a valid list.";
    const n = this.conditionMode === "visual" ? this.visualConditions : this.previewYamlList(this.conditionsYaml, !0);
    return n ? Hi({
      sequence: t,
      when: i ? `Scheduled for ${this.editTime.replace("T", " ")} (${this.timeZone})` : this.scheduleMode === "delay" ? `In ${this.previewDelay} ${this.previewUnit}` : "At the selected date and time",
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
      return Ht(i, this.timeZone);
    } catch (t) {
      throw (t instanceof Error ? t.message : "").includes("twice") ? new ne(`This time occurs twice in ${this.timeZone}. Choose another time or use an action with an explicit UTC offset.`) : new ne(`Choose a valid date and time in the Home Assistant time zone (${this.timeZone}).`);
    }
  }
  previewValidUntil() {
    try {
      return te(Ht(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return;
    }
  }
  renderQuickDialog() {
    const i = this.quickDialog;
    if (!i) return M;
    const [t, n] = Oe(i.job.execute_at, this.timeZone).split("T"), o = { reschedule: "Reschedule action", extend: "Change remaining time", snooze: "Snooze action", duplicate: Z(i.job.status) ? "Schedule action again" : "Duplicate action" };
    return C`<div class="overlay"><form class="dialog small" @submit=${(s) => this.submitQuickDialog(s)}><header><h2>${o[i.kind]}</h2><button type="button" class="icon" @click=${() => {
      this.quickDialog = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      ${this.renderError()}
      ${i.kind === "reschedule" ? C`<small>${this.timeZone}</small><div class="two"><label>Date<input name="date" type="date" .value=${t} required></label><label>Time<input name="time" type="time" .value=${n} required></label></div>` : C`<label>${i.kind === "extend" ? "Minutes to add (negative reduces time)" : i.kind === "snooze" ? "Minutes to snooze" : "Run the copy in how many minutes?"}<input name="minutes" type="number" min=${i.kind === "extend" ? M : "1"} .value=${i.kind === "extend" ? "15" : "20"} required></label>`}
      <footer><button type="button" @click=${() => {
      this.quickDialog = void 0;
    }}>Cancel</button><button class="primary" ?disabled=${this.operations.has(i.kind + "/" + i.job.id)}>${i.kind === "duplicate" ? Z(i.job.status) ? "Schedule again" : "Duplicate" : "Apply"}</button></footer></form></div>`;
  }
  async submitQuickDialog(i) {
    i.preventDefault();
    const t = this.quickDialog;
    if (!t) return;
    this.error = void 0, this.errorDetails = void 0;
    const n = new FormData(i.currentTarget);
    if (t.kind === "reschedule")
      try {
        const o = this.localWallTimeToIso(`${String(n.get("date"))}T${String(n.get("time"))}`);
        await this.operate("reschedule", t.job, { execute_at: o });
      } catch (o) {
        this.setError(o);
        return;
      }
    else {
      const o = Number(n.get("minutes"));
      if (!Number.isFinite(o) || (["duplicate", "snooze"].includes(t.kind) ? o <= 0 : o === 0)) {
        this.error = "Enter a valid number of minutes";
        return;
      }
      await this.operate(t.kind, t.job, ["extend", "snooze"].includes(t.kind) ? { duration: { minutes: o } } : { delay: { minutes: o } });
    }
    !this.error && this.quickDialog === t && (this.quickDialog = void 0);
  }
  renderConfirmation() {
    const i = this.confirmAction;
    if (!i) return M;
    const t = i.operation === "delete", n = i.operation === "cancel", o = i.operation === "stop", s = o ? "Stop this running action?" : t ? "Delete this record permanently?" : n ? "Cancel this deferred action?" : "Run this action now?", a = o ? "This stops the remaining steps. Earlier device changes will remain." : t ? "This permanently removes the record and its history. This cannot be undone." : n ? "The action will not run, but the cancelled record will remain in history." : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return C`<div class="overlay" @click=${() => {
      this.confirmAction = void 0;
    }}><section class="dialog small confirmation" role="alertdialog" aria-modal="true" @click=${(l) => l.stopPropagation()}>
      <header><h2>${s}</h2><button class="icon" title="Close" @click=${() => {
      this.confirmAction = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      ${this.renderError()}
      <p><strong>${i.job.name}</strong></p><p>${a}</p>
      <footer><button @click=${() => {
      this.confirmAction = void 0;
    }}>Keep it</button><button class=${t ? "danger" : n ? "warning" : "primary"} ?disabled=${this.operations.has(i.operation + "/" + i.job.id)} @click=${async () => {
      const l = this.confirmAction;
      this.confirmAction = void 0, l && await this.performOperation(l.operation, l.job);
    }}>${o ? "Stop" : t ? "Delete permanently" : n ? "Cancel action" : "Run now"}</button></footer>
    </section></div>`;
  }
  renderError() {
    return this.error ? C`<div class="banner" role="alert">
      <div>${this.error}${this.errorDetails ? C`<details><summary>Technical details</summary><code>${this.errorDetails}</code></details>` : M}</div>
      <button type="button" class="icon" aria-label="Dismiss error" @click=${() => {
      this.error = void 0, this.errorDetails = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button>
    </div>` : M;
  }
  render() {
    const i = this.visibleJobs(), t = i.filter((a) => ["pending", "paused", "executing"].includes(a.status)), n = i.filter((a) => !["pending", "paused", "executing"].includes(a.status)), o = lr(t, /* @__PURE__ */ new Date(), this.timeZone), s = [...new Set(this.jobs.flatMap((a) => a.tags))].sort();
    return C`<ha-card>
      <header class="top"><h1>Deferred Actions</h1><div class="create-actions"><button @click=${() => this.openRunFor()}><ha-icon icon="mdi:timer-play-outline"></ha-icon>Run for a while</button><button class="primary" @click=${() => this.openEditor()}><ha-icon icon="mdi:clock-plus-outline"></ha-icon>Do something later</button></div></header>
      ${!this.editor && !this.quickDialog && !this.selected && !this.confirmAction ? this.renderError() : M}
      <nav>${["Pending", "Paused", "Failed", "History"].map((a) => C`<button class=${this.tab === a ? "active" : ""} @click=${() => {
      this.tab = a;
    }}>${a}<span>${a === "Pending" ? this.summary.pending : a === "Paused" ? this.summary.paused : a === "Failed" ? this.summary.failed : ""}</span></button>`)}<button class=${this.tab === "All" ? "active" : ""} title="All actions" @click=${() => {
      this.tab = "All";
    }}><ha-icon icon="mdi:format-list-bulleted"></ha-icon></button></nav>
      ${this.quarantined ? C`<p class="review" role="status">${this.quarantined} saved records need review. Check Home Assistant Repairs before restoring a backup.</p>` : M}
      <section class="next"><ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary.next_execution_local ? C`<small>${te(this.summary.next_execution_local, this.timeZone)} · ${Ui(this.summary.next_execution_local)}</small>` : M}</section>
      <section class="queue-tools"><label><ha-icon icon="mdi:magnify"></ha-icon><input type="search" placeholder="Search name, key, tags, or targets" .value=${this.search} @input=${(a) => {
      this.search = a.currentTarget.value;
    }}></label><select aria-label="Filter by tag" .value=${this.tagFilter} @change=${(a) => {
      this.tagFilter = a.currentTarget.value;
    }}><option value="">All tags</option>${s.map((a) => C`<option value=${a}>${a}</option>`)}</select></section>
      <main>${i.length ? C`${o.map((a) => C`<section class="queue-group"><h2>${a.label}<span>${a.jobs.length}</span></h2>${a.jobs.map((l) => this.renderJob(l))}</section>`)}${n.length ? C`<section class="queue-group">${t.length ? C`<h2>${this.tab === "History" ? "History" : "Other"}<span>${n.length}</span></h2>` : M}${n.map((a) => this.renderJob(a))}</section>` : M}` : C`<div class="empty"><ha-icon icon="mdi:calendar-check"></ha-icon><p>No matching ${this.tab.toLowerCase()} deferred actions.</p></div>`}</main>
      ${this.selected ? this.renderDetails(this.selected) : M}${this.editor ? this.renderEditor() : M}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }
};
L.styles = mn`
    .review {color: var(--warning-color); font-weight: 500}
    .dialog .banner {flex: 1 0 100%; max-height: 23vh; overflow: auto; overflow-wrap: anywhere; box-sizing: border-box}
    .dialog .banner code {white-space: pre-wrap}
    .dialog .editor-header {flex-wrap: wrap}
    ha-selector {display: block; min-width: 0; margin: 12px 0}
    .run-target h4 {margin-bottom: 4px}
    .fallback-target {display: grid; grid-template-columns: repeat(auto-fit,minmax(170px,1fr)); gap: 12px}
    :host{display:block;isolation:isolate;color:var(--primary-text-color);background:var(--primary-background-color);min-height:100vh}ha-card{max-width:980px;margin:24px auto;padding:24px;background:var(--card-background-color);box-sizing:border-box}.top{display:flex;justify-content:space-between;align-items:center;gap:16px}.top h1{margin:0;font-size:28px}.create-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--divider-color);border-radius:10px;padding:9px 12px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer}button.primary{background:var(--primary-color);color:var(--text-primary-color);border-color:var(--primary-color)}button.danger{color:var(--error-color)}button.warning{color:var(--warning-color)}button.quiet,button.icon,button.link{background:none}button.icon{padding:8px;border:0}button.link{border:0;color:var(--primary-color);padding:4px}button:disabled{opacity:.5}nav{display:flex;align-items:end;gap:4px;overflow:auto;border-bottom:1px solid var(--divider-color);margin-top:20px}nav button{border:0;background:none;border-radius:0}nav button span{min-width:20px;padding:2px 6px;border-radius:999px;background:var(--secondary-background-color);font-size:12px}nav button.active{color:var(--primary-color);border-bottom:3px solid var(--primary-color)}.next{display:flex;align-items:center;gap:8px;padding:12px 4px;color:var(--secondary-text-color)}.next strong{color:var(--primary-text-color)}.next small{margin-left:auto}main{display:flex;flex-direction:column;border-top:1px solid var(--divider-color)}.job{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:16px 4px;border-bottom:1px solid var(--divider-color);cursor:pointer}.job:hover{background:var(--secondary-background-color)}.job-icon{color:var(--primary-color)}.job-head{display:flex;align-items:center;gap:8px}.job h3{margin:0;font-size:16px}.job p{margin:5px 0 0;color:var(--secondary-text-color)}.job p.outcome{color:var(--primary-text-color);font-weight:500}.time{color:var(--secondary-text-color);font-size:13px;margin-top:4px}.status{font-size:12px;border-radius:999px;padding:3px 7px;background:var(--secondary-background-color);text-transform:capitalize}.status.failed{color:var(--error-color)}.row-actions{display:flex;align-items:center;gap:4px}.row-actions ha-icon{--mdc-icon-size:18px}.menu-wrap{position:relative}.menu{position:absolute;z-index:4;right:0;top:100%;display:flex;flex-direction:column;min-width:210px;padding:6px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;box-shadow:var(--ha-card-box-shadow,0 4px 14px rgba(0,0,0,.2))}.menu button{justify-content:flex-start;border:0;background:none}.queue-tools{display:flex;gap:10px;margin:4px 0 12px}.queue-tools label{display:flex;align-items:center;gap:8px;flex:1;border:1px solid var(--divider-color);border-radius:10px;padding:0 10px}.queue-tools input,.queue-tools select{font:inherit;color:var(--primary-text-color);background:transparent;border:0;padding:10px;min-width:0}.queue-tools select{border:1px solid var(--divider-color);border-radius:10px}.queue-group>h2{display:flex;gap:8px;align-items:center;margin:18px 4px 4px;font-size:14px;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.04em}.queue-group>h2 span{font-size:11px;border-radius:999px;padding:2px 6px;background:var(--secondary-background-color)}.error,.banner{color:var(--error-color);padding:10px;background:color-mix(in srgb,var(--error-color) 10%,transparent);border-radius:10px}.error.compact{margin-top:8px}.banner{display:flex;justify-content:space-between;margin:12px 0}.banner details{color:var(--secondary-text-color);font-size:12px}.empty{text-align:center;padding:56px;color:var(--secondary-text-color)}.empty ha-icon{--mdc-icon-size:48px}.overlay{position:fixed;z-index:10;inset:0;background:rgba(0,0,0,.48);display:grid;place-items:center;padding:16px}.dialog{width:min(620px,100%);max-height:90vh;overflow:auto;background:var(--card-background-color);border-radius:16px;padding:20px;box-sizing:border-box}.dialog.wide{width:min(820px,100%)}.dialog.small{width:min(480px,100%)}.dialog header,.dialog footer,.section-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.dialog header h2,.section-head h3{margin:0}.dialog header>div{display:flex;align-items:center;gap:10px}.dialog label{display:flex;flex-direction:column;gap:6px;margin:14px 0}.dialog label.checkbox{flex-direction:row;align-items:center}.dialog input,.dialog textarea,.dialog select{font:inherit;padding:10px;border:1px solid var(--divider-color);border-radius:8px;color:var(--primary-text-color);background:var(--primary-background-color)}.dialog textarea{min-height:70px}.dialog textarea.yaml{min-height:260px;font-family:monospace}.dialog textarea.small-yaml{min-height:150px}.dialog textarea.typed-yaml{min-height:48px;font-family:monospace}.dialog footer{margin-top:20px;justify-content:flex-end}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}fieldset,.action-editor,.advanced,.normal-options{border:1px solid var(--divider-color);border-radius:12px;padding:14px;margin-top:16px}.segmented,.delay-row,.chips,.detail-actions{display:flex;gap:8px}.creation-kind{margin:16px 0}.segmented button{flex:1}.segmented .active{border-color:var(--primary-color);color:var(--primary-color)}.delay-row input{flex:1;min-width:0}.delay-row select{min-width:130px}.chips{flex-wrap:wrap;margin-top:10px}.chips button{padding:6px 9px}.advanced summary,details summary{cursor:pointer;font-weight:600}.visual-card{border:1px solid var(--divider-color);border-radius:10px;padding:12px;margin:12px 0;background:var(--primary-background-color)}.sequence.depth-1,.conditions.depth-1,.sequence.depth-2,.conditions.depth-2,.sequence.depth-3,.conditions.depth-3{border-left:3px solid color-mix(in srgb,var(--primary-color) 35%,var(--divider-color));padding-left:10px}.branch{border:1px dashed var(--divider-color);border-radius:10px;padding:10px;margin:10px 0}.branch h4,.block h4{margin:8px 0}.yaml-required{border-radius:8px;padding:10px;background:color-mix(in srgb,var(--warning-color) 9%,transparent)}.yaml-required p,.hint{color:var(--secondary-text-color)}.yaml-required pre{max-height:180px}.data-row{display:grid;grid-template-columns:minmax(120px,1fr) 110px minmax(140px,1fr) auto;gap:8px;align-items:center;margin:8px 0}.null-value{padding:10px;color:var(--secondary-text-color);font-style:italic}.weekdays{display:flex;flex-wrap:wrap;gap:8px}.weekdays label{flex-direction:row;margin:0;padding:7px 9px;border:1px solid var(--divider-color);border-radius:8px}.preview{display:flex;gap:12px;align-items:center;padding:14px;margin-top:16px;border-radius:12px;background:color-mix(in srgb,var(--primary-color) 9%,transparent)}.preview div{display:flex;flex-direction:column;gap:3px}.timeline{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px}.timeline div{display:flex;flex-direction:column;padding:12px;border-radius:10px;background:var(--secondary-background-color)}.timeline span{color:var(--secondary-text-color);font-size:12px}.detail-summary{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}.detail-summary>div{display:flex;flex-direction:column;gap:4px;padding:14px;border:1px solid var(--divider-color);border-radius:12px}.detail-summary span,.detail-summary small{color:var(--secondary-text-color)}details{margin-top:14px}dl{display:grid;grid-template-columns:minmax(130px,auto) 1fr;gap:8px 16px}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere}pre{padding:12px;overflow:auto;background:var(--secondary-background-color);border-radius:10px;white-space:pre-wrap}.editor-dialog{width:min(1000px,100%);padding:0}.editor-header{position:sticky;z-index:3;top:0;padding:22px 28px;background:var(--card-background-color);border-bottom:1px solid var(--divider-color)}.editor-body{padding:0 28px 24px}.editor-name{margin:20px 0 4px}.editor-section{margin-top:20px;padding:22px 0 0;border-top:1px solid var(--divider-color)}.editor-section>.section-head{margin-bottom:16px}.section-head>div:first-child,.disclosure-copy,.editor-footer-preview div{display:flex;flex-direction:column;gap:3px}.section-head small,.disclosure-copy small,.editor-footer-preview span{color:var(--secondary-text-color);font-weight:400}.section-tools,.disclosure-meta,.footer-actions{display:flex;align-items:center;gap:10px}.section-status{display:inline-flex;align-items:center;white-space:nowrap;padding:4px 8px;border-radius:999px;background:var(--secondary-background-color);color:var(--secondary-text-color);font-size:12px;font-weight:500}.editor-mode-toggle{font-size:13px}.action-editor,.advanced{border:0;border-radius:0;padding:22px 0 0}.action-editor .visual-card{padding:18px;margin:14px 0}.chips button.active{border-color:var(--primary-color);color:var(--primary-color)}.editor-disclosure{margin-top:0;padding:0;border:0;border-top:1px solid var(--divider-color);border-radius:0}.editor-disclosure>summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 0;list-style:none}.editor-disclosure>summary::-webkit-details-marker{display:none}.editor-disclosure>summary::marker{content:""}.disclosure-copy{min-width:0}.disclosure-copy strong{font-size:16px}.disclosure-copy small{font-size:13px}.disclosure-meta ha-icon{transition:transform .16s ease}.editor-disclosure[open] .disclosure-meta ha-icon{transform:rotate(180deg)}.disclosure-body{padding:0 0 22px}.disclosure-body>.section-head{margin:0 0 10px}.editor-footer{position:sticky;z-index:3;bottom:0;margin:0;padding:14px 28px;display:flex;align-items:center;gap:20px;background:var(--card-background-color);border-top:1px solid var(--divider-color);box-shadow:0 -8px 24px rgba(0,0,0,.12)}.editor-footer-preview{display:flex;align-items:center;gap:10px;flex:1;min-width:0}.editor-footer-preview ha-icon{flex:none;color:var(--primary-color)}.editor-footer-preview span{font-size:13px;line-height:1.35}.footer-actions{flex:none}@media(max-width:700px){ha-card{margin:0;padding:16px;min-height:100vh;border-radius:0}.top{align-items:flex-start;flex-direction:column}.create-actions{width:100%}.create-actions button{flex:1}.top h1{font-size:24px}.next{flex-wrap:wrap}.next small{width:100%;margin-left:32px}.queue-tools{flex-direction:column}.job{grid-template-columns:auto 1fr}.row-actions{grid-column:2}.row-actions .quiet{flex:1}.overlay{padding:0}.dialog{width:100%;height:100%;max-height:none;border-radius:0}.two,.detail-summary,.timeline{grid-template-columns:1fr}.timeline>ha-icon{transform:rotate(90deg);justify-self:center}.data-row{grid-template-columns:1fr auto}.data-row input,.data-row select,.data-row .null-value{grid-column:1}.data-row button{grid-column:2;grid-row:1/4}.creation-kind{flex-direction:column}dl{grid-template-columns:1fr}dd{margin-bottom:8px}}@media(max-width:700px){.editor-dialog{height:100%;max-height:none;border-radius:0}.editor-header{padding:16px}.editor-body{padding:0 16px 20px}.editor-section>.section-head{align-items:flex-start;flex-wrap:wrap}.section-tools{width:100%;justify-content:space-between}.editor-disclosure>summary{padding:16px 0}.disclosure-meta{gap:6px}.editor-footer{padding:12px 16px;gap:10px;align-items:stretch;flex-direction:column}.editor-footer-preview{align-items:flex-start}.footer-actions{justify-content:flex-end}.footer-actions button{flex:1}}
  `;
N([
  Zi({ attribute: !1 })
], L.prototype, "hass", 2);
N([
  F()
], L.prototype, "jobs", 2);
N([
  F()
], L.prototype, "summary", 2);
N([
  F()
], L.prototype, "tab", 2);
N([
  F()
], L.prototype, "selected", 2);
N([
  F()
], L.prototype, "editor", 2);
N([
  F()
], L.prototype, "creationKind", 2);
N([
  F()
], L.prototype, "scheduleMode", 2);
N([
  Zi({ type: Boolean })
], L.prototype, "narrow", 2);
N([
  F()
], L.prototype, "nativeReady", 2);
N([
  F()
], L.prototype, "visualActions", 2);
N([
  F()
], L.prototype, "resolutionEntities", 2);
N([
  F()
], L.prototype, "actionYaml", 2);
N([
  F()
], L.prototype, "conditionMode", 2);
N([
  F()
], L.prototype, "visualConditions", 2);
N([
  F()
], L.prototype, "conditionsYaml", 2);
N([
  F()
], L.prototype, "conditionFailure", 2);
N([
  F()
], L.prototype, "overduePolicy", 2);
N([
  F()
], L.prototype, "overdueGraceMinutes", 2);
N([
  F()
], L.prototype, "validUntil", 2);
N([
  F()
], L.prototype, "editTime", 2);
N([
  F()
], L.prototype, "runForTarget", 2);
N([
  F()
], L.prototype, "runForStart", 2);
N([
  F()
], L.prototype, "runForEnd", 2);
N([
  F()
], L.prototype, "jobKey", 2);
N([
  F()
], L.prototype, "previewDelay", 2);
N([
  F()
], L.prototype, "previewUnit", 2);
N([
  F()
], L.prototype, "confirmAction", 2);
N([
  F()
], L.prototype, "errorDetails", 2);
N([
  F()
], L.prototype, "menuJobId", 2);
N([
  F()
], L.prototype, "quickDialog", 2);
N([
  F()
], L.prototype, "error", 2);
N([
  F()
], L.prototype, "saving", 2);
N([
  F()
], L.prototype, "operations", 2);
N([
  F()
], L.prototype, "quarantined", 2);
N([
  F()
], L.prototype, "search", 2);
N([
  F()
], L.prototype, "tagFilter", 2);
L = N([
  Fn("deferred-actions-panel")
], L);
export {
  L as DeferredActionsPanel
};
