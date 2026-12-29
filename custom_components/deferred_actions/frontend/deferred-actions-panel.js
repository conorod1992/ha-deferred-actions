const ii = globalThis, zi = ii.ShadowRoot && (ii.ShadyCSS === void 0 || ii.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Ki = /* @__PURE__ */ Symbol(), Xi = /* @__PURE__ */ new WeakMap();
let Bt = class {
  constructor(t, r, o) {
    if (this._$cssResult$ = !0, o !== Ki) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = r;
  }
  get styleSheet() {
    let t = this.o;
    const r = this.t;
    if (zi && t === void 0) {
      const o = r !== void 0 && r.length === 1;
      o && (t = Xi.get(r)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), o && Xi.set(r, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const fn = (i) => new Bt(typeof i == "string" ? i : i + "", void 0, Ki), mn = (i, ...t) => {
  const r = i.length === 1 ? i[0] : t.reduce((o, s, l) => o + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + i[l + 1], i[0]);
  return new Bt(r, i, Ki);
}, gn = (i, t) => {
  if (zi) i.adoptedStyleSheets = t.map((r) => r instanceof CSSStyleSheet ? r : r.styleSheet);
  else for (const r of t) {
    const o = document.createElement("style"), s = ii.litNonce;
    s !== void 0 && o.setAttribute("nonce", s), o.textContent = r.cssText, i.appendChild(o);
  }
}, et = zi ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((t) => {
  let r = "";
  for (const o of t.cssRules) r += o.cssText;
  return fn(r);
})(i) : i;
const { is: yn, defineProperty: vn, getOwnPropertyDescriptor: bn, getOwnPropertyNames: xn, getOwnPropertySymbols: wn, getPrototypeOf: _n } = Object, oi = globalThis, it = oi.trustedTypes, $n = it ? it.emptyScript : "", An = oi.reactiveElementPolyfillSupport, Me = (i, t) => i, ni = { toAttribute(i, t) {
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
  let r = i;
  switch (t) {
    case Boolean:
      r = i !== null;
      break;
    case Number:
      r = i === null ? null : Number(i);
      break;
    case Object:
    case Array:
      try {
        r = JSON.parse(i);
      } catch {
        r = null;
      }
  }
  return r;
} }, ji = (i, t) => !yn(i, t), tt = { attribute: !0, type: String, converter: ni, reflect: !1, useDefault: !1, hasChanged: ji };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), oi.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let ve = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, r = tt) {
    if (r.state && (r.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((r = Object.create(r)).wrapped = !0), this.elementProperties.set(t, r), !r.noAccessor) {
      const o = /* @__PURE__ */ Symbol(), s = this.getPropertyDescriptor(t, o, r);
      s !== void 0 && vn(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, r, o) {
    const { get: s, set: l } = bn(this.prototype, t) ?? { get() {
      return this[r];
    }, set(a) {
      this[r] = a;
    } };
    return { get: s, set(a) {
      const h = s?.call(this);
      l?.call(this, a), this.requestUpdate(t, h, o);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? tt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Me("elementProperties"))) return;
    const t = _n(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Me("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Me("properties"))) {
      const r = this.properties, o = [...xn(r), ...wn(r)];
      for (const s of o) this.createProperty(s, r[s]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const r = litPropertyMetadata.get(t);
      if (r !== void 0) for (const [o, s] of r) this.elementProperties.set(o, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [r, o] of this.elementProperties) {
      const s = this._$Eu(r, o);
      s !== void 0 && this._$Eh.set(s, r);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const r = [];
    if (Array.isArray(t)) {
      const o = new Set(t.flat(1 / 0).reverse());
      for (const s of o) r.unshift(et(s));
    } else t !== void 0 && r.push(et(t));
    return r;
  }
  static _$Eu(t, r) {
    const o = r.attribute;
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
    const t = /* @__PURE__ */ new Map(), r = this.constructor.elementProperties;
    for (const o of r.keys()) this.hasOwnProperty(o) && (t.set(o, this[o]), delete this[o]);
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
  attributeChangedCallback(t, r, o) {
    this._$AK(t, o);
  }
  _$ET(t, r) {
    const o = this.constructor.elementProperties.get(t), s = this.constructor._$Eu(t, o);
    if (s !== void 0 && o.reflect === !0) {
      const l = (o.converter?.toAttribute !== void 0 ? o.converter : ni).toAttribute(r, o.type);
      this._$Em = t, l == null ? this.removeAttribute(s) : this.setAttribute(s, l), this._$Em = null;
    }
  }
  _$AK(t, r) {
    const o = this.constructor, s = o._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const l = o.getPropertyOptions(s), a = typeof l.converter == "function" ? { fromAttribute: l.converter } : l.converter?.fromAttribute !== void 0 ? l.converter : ni;
      this._$Em = s;
      const h = a.fromAttribute(r, l.type);
      this[s] = h ?? this._$Ej?.get(s) ?? h, this._$Em = null;
    }
  }
  requestUpdate(t, r, o, s = !1, l) {
    if (t !== void 0) {
      const a = this.constructor;
      if (s === !1 && (l = this[t]), o ??= a.getPropertyOptions(t), !((o.hasChanged ?? ji)(l, r) || o.useDefault && o.reflect && l === this._$Ej?.get(t) && !this.hasAttribute(a._$Eu(t, o)))) return;
      this.C(t, r, o);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, r, { useDefault: o, reflect: s, wrapped: l }, a) {
    o && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, a ?? r ?? this[t]), l !== !0 || a !== void 0) || (this._$AL.has(t) || (this.hasUpdated || o || (r = void 0), this._$AL.set(t, r)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (r) {
      Promise.reject(r);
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
        for (const [s, l] of this._$Ep) this[s] = l;
        this._$Ep = void 0;
      }
      const o = this.constructor.elementProperties;
      if (o.size > 0) for (const [s, l] of o) {
        const { wrapped: a } = l, h = this[s];
        a !== !0 || this._$AL.has(s) || h === void 0 || this.C(s, void 0, l, h);
      }
    }
    let t = !1;
    const r = this._$AL;
    try {
      t = this.shouldUpdate(r), t ? (this.willUpdate(r), this._$EO?.forEach((o) => o.hostUpdate?.()), this.update(r)) : this._$EM();
    } catch (o) {
      throw t = !1, this._$EM(), o;
    }
    t && this._$AE(r);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((r) => r.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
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
    this._$Eq &&= this._$Eq.forEach((r) => this._$ET(r, this[r])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
ve.elementStyles = [], ve.shadowRootOptions = { mode: "open" }, ve[Me("elementProperties")] = /* @__PURE__ */ new Map(), ve[Me("finalized")] = /* @__PURE__ */ new Map(), An?.({ ReactiveElement: ve }), (oi.reactiveElementVersions ??= []).push("2.1.2");
const Ji = globalThis, nt = (i) => i, ri = Ji.trustedTypes, rt = ri ? ri.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, zt = "$lit$", oe = `lit$${Math.random().toFixed(9).slice(2)}$`, Kt = "?" + oe, kn = `<${Kt}>`, he = document, Ie = () => he.createComment(""), Le = (i) => i === null || typeof i != "object" && typeof i != "function", Gi = Array.isArray, Sn = (i) => Gi(i) || typeof i?.[Symbol.iterator] == "function", yi = `[ \t
\f\r]`, Ee = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ot = /-->/g, st = />/g, ae = RegExp(`>|${yi}(?:([^\\s"'>=/]+)(${yi}*=${yi}*(?:[^ \t
\f\r"'\`<>=]|("|')|))|$)`, "g"), lt = /'/g, at = /"/g, jt = /^(?:script|style|textarea|title)$/i, Cn = (i) => (t, ...r) => ({ _$litType$: i, strings: t, values: r }), E = Cn(1), be = /* @__PURE__ */ Symbol.for("lit-noChange"), M = /* @__PURE__ */ Symbol.for("lit-nothing"), ct = /* @__PURE__ */ new WeakMap(), pe = he.createTreeWalker(he, 129);
function Jt(i, t) {
  if (!Gi(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return rt !== void 0 ? rt.createHTML(t) : t;
}
const En = (i, t) => {
  const r = i.length - 1, o = [];
  let s, l = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", a = Ee;
  for (let h = 0; h < r; h++) {
    const g = i[h];
    let c, d, f = -1, k = 0;
    for (; k < g.length && (a.lastIndex = k, d = a.exec(g), d !== null); ) k = a.lastIndex, a === Ee ? d[1] === "!--" ? a = ot : d[1] !== void 0 ? a = st : d[2] !== void 0 ? (jt.test(d[2]) && (s = RegExp("</" + d[2], "g")), a = ae) : d[3] !== void 0 && (a = ae) : a === ae ? d[0] === ">" ? (a = s ?? Ee, f = -1) : d[1] === void 0 ? f = -2 : (f = a.lastIndex - d[2].length, c = d[1], a = d[3] === void 0 ? ae : d[3] === '"' ? at : lt) : a === at || a === lt ? a = ae : a === ot || a === st ? a = Ee : (a = ae, s = void 0);
    const I = a === ae && i[h + 1].startsWith("/>") ? " " : "";
    l += a === Ee ? g + kn : f >= 0 ? (o.push(c), g.slice(0, f) + zt + g.slice(f) + oe + I) : g + oe + (f === -2 ? h : I);
  }
  return [Jt(i, l + (i[r] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), o];
};
class Ne {
  constructor({ strings: t, _$litType$: r }, o) {
    let s;
    this.parts = [];
    let l = 0, a = 0;
    const h = t.length - 1, g = this.parts, [c, d] = En(t, r);
    if (this.el = Ne.createElement(c, o), pe.currentNode = this.el.content, r === 2 || r === 3) {
      const f = this.el.content.firstChild;
      f.replaceWith(...f.childNodes);
    }
    for (; (s = pe.nextNode()) !== null && g.length < h; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const f of s.getAttributeNames()) if (f.endsWith(zt)) {
          const k = d[a++], I = s.getAttribute(f).split(oe), Y = /([.?@])?(.*)/.exec(k);
          g.push({ type: 1, index: l, name: Y[2], strings: I, ctor: Y[1] === "." ? On : Y[1] === "?" ? Mn : Y[1] === "@" ? Rn : si }), s.removeAttribute(f);
        } else f.startsWith(oe) && (g.push({ type: 6, index: l }), s.removeAttribute(f));
        if (jt.test(s.tagName)) {
          const f = s.textContent.split(oe), k = f.length - 1;
          if (k > 0) {
            s.textContent = ri ? ri.emptyScript : "";
            for (let I = 0; I < k; I++) s.append(f[I], Ie()), pe.nextNode(), g.push({ type: 2, index: ++l });
            s.append(f[k], Ie());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Kt) g.push({ type: 2, index: l });
      else {
        let f = -1;
        for (; (f = s.data.indexOf(oe, f + 1)) !== -1; ) g.push({ type: 7, index: l }), f += oe.length - 1;
      }
      l++;
    }
  }
  static createElement(t, r) {
    const o = he.createElement("template");
    return o.innerHTML = t, o;
  }
}
function xe(i, t, r = i, o) {
  if (t === be) return t;
  let s = o !== void 0 ? r._$Co?.[o] : r._$Cl;
  const l = Le(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== l && (s?._$AO?.(!1), l === void 0 ? s = void 0 : (s = new l(i), s._$AT(i, r, o)), o !== void 0 ? (r._$Co ??= [])[o] = s : r._$Cl = s), s !== void 0 && (t = xe(i, s._$AS(i, t.values), s, o)), t;
}
class Tn {
  constructor(t, r) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = r;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: r }, parts: o } = this._$AD, s = (t?.creationScope ?? he).importNode(r, !0);
    pe.currentNode = s;
    let l = pe.nextNode(), a = 0, h = 0, g = o[0];
    for (; g !== void 0; ) {
      if (a === g.index) {
        let c;
        g.type === 2 ? c = new De(l, l.nextSibling, this, t) : g.type === 1 ? c = new g.ctor(l, g.name, g.strings, this, t) : g.type === 6 && (c = new In(l, this, t)), this._$AV.push(c), g = o[++h];
      }
      a !== g?.index && (l = pe.nextNode(), a++);
    }
    return pe.currentNode = he, s;
  }
  p(t) {
    let r = 0;
    for (const o of this._$AV) o !== void 0 && (o.strings !== void 0 ? (o._$AI(t, o, r), r += o.strings.length - 2) : o._$AI(t[r])), r++;
  }
}
class De {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, r, o, s) {
    this.type = 2, this._$AH = M, this._$AN = void 0, this._$AA = t, this._$AB = r, this._$AM = o, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const r = this._$AM;
    return r !== void 0 && t?.nodeType === 11 && (t = r.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, r = this) {
    t = xe(this, t, r), Le(t) ? t === M || t == null || t === "" ? (this._$AH !== M && this._$AR(), this._$AH = M) : t !== this._$AH && t !== be && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Sn(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== M && Le(this._$AH) ? this._$AA.nextSibling.data = t : this.T(he.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: r, _$litType$: o } = t, s = typeof o == "number" ? this._$AC(t) : (o.el === void 0 && (o.el = Ne.createElement(Jt(o.h, o.h[0]), this.options)), o);
    if (this._$AH?._$AD === s) this._$AH.p(r);
    else {
      const l = new Tn(s, this), a = l.u(this.options);
      l.p(r), this.T(a), this._$AH = l;
    }
  }
  _$AC(t) {
    let r = ct.get(t.strings);
    return r === void 0 && ct.set(t.strings, r = new Ne(t)), r;
  }
  k(t) {
    Gi(this._$AH) || (this._$AH = [], this._$AR());
    const r = this._$AH;
    let o, s = 0;
    for (const l of t) s === r.length ? r.push(o = new De(this.O(Ie()), this.O(Ie()), this, this.options)) : o = r[s], o._$AI(l), s++;
    s < r.length && (this._$AR(o && o._$AB.nextSibling, s), r.length = s);
  }
  _$AR(t = this._$AA.nextSibling, r) {
    for (this._$AP?.(!1, !0, r); t !== this._$AB; ) {
      const o = nt(t).nextSibling;
      nt(t).remove(), t = o;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class si {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, r, o, s, l) {
    this.type = 1, this._$AH = M, this._$AN = void 0, this.element = t, this.name = r, this._$AM = s, this.options = l, o.length > 2 || o[0] !== "" || o[1] !== "" ? (this._$AH = Array(o.length - 1).fill(new String()), this.strings = o) : this._$AH = M;
  }
  _$AI(t, r = this, o, s) {
    const l = this.strings;
    let a = !1;
    if (l === void 0) t = xe(this, t, r, 0), a = !Le(t) || t !== this._$AH && t !== be, a && (this._$AH = t);
    else {
      const h = t;
      let g, c;
      for (t = l[0], g = 0; g < l.length - 1; g++) c = xe(this, h[o + g], r, g), c === be && (c = this._$AH[g]), a ||= !Le(c) || c !== this._$AH[g], c === M ? t = M : t !== M && (t += (c ?? "") + l[g + 1]), this._$AH[g] = c;
    }
    a && !s && this.j(t);
  }
  j(t) {
    t === M ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class On extends si {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === M ? void 0 : t;
  }
}
class Mn extends si {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== M);
  }
}
class Rn extends si {
  constructor(t, r, o, s, l) {
    super(t, r, o, s, l), this.type = 5;
  }
  _$AI(t, r = this) {
    if ((t = xe(this, t, r, 0) ?? M) === be) return;
    const o = this._$AH, s = t === M && o !== M || t.capture !== o.capture || t.once !== o.once || t.passive !== o.passive, l = t !== M && (o === M || s);
    s && this.element.removeEventListener(this.name, this, o), l && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class In {
  constructor(t, r, o) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = r, this.options = o;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    xe(this, t);
  }
}
const Ln = Ji.litHtmlPolyfillSupport;
Ln?.(Ne, De), (Ji.litHtmlVersions ??= []).push("3.3.3");
const Nn = (i, t, r) => {
  const o = r?.renderBefore ?? t;
  let s = o._$litPart$;
  if (s === void 0) {
    const l = r?.renderBefore ?? null;
    o._$litPart$ = s = new De(t.insertBefore(Ie(), l), l, void 0, r ?? {});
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
    const r = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = Nn(r, this.renderRoot, this.renderOptions);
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
const Fn = (i) => (t, r) => {
  r !== void 0 ? r.addInitializer(() => {
    customElements.define(i, t);
  }) : customElements.define(i, t);
};
const Pn = { attribute: !0, type: String, converter: ni, reflect: !1, hasChanged: ji }, Un = (i = Pn, t, r) => {
  const { kind: o, metadata: s } = r;
  let l = globalThis.litPropertyMetadata.get(s);
  if (l === void 0 && globalThis.litPropertyMetadata.set(s, l = /* @__PURE__ */ new Map()), o === "setter" && ((i = Object.create(i)).wrapped = !0), l.set(r.name, i), o === "accessor") {
    const { name: a } = r;
    return { set(h) {
      const g = t.get.call(this);
      t.set.call(this, h), this.requestUpdate(a, g, i, !0, h);
    }, init(h) {
      return h !== void 0 && this.C(a, void 0, i, h), h;
    } };
  }
  if (o === "setter") {
    const { name: a } = r;
    return function(h) {
      const g = this[a];
      t.call(this, h), this.requestUpdate(a, g, i, !0, h);
    };
  }
  throw Error("Unsupported decorator location: " + o);
};
function Zi(i) {
  return (t, r) => typeof r == "object" ? Un(i, t, r) : ((o, s, l) => {
    const a = s.hasOwnProperty(l);
    return s.constructor.createProperty(l, o), a ? Object.getOwnPropertyDescriptor(s, l) : void 0;
  })(i, t, r);
}
function F(i) {
  return Zi({ ...i, state: !0, attribute: !1 });
}
const li = (i, t, r = {}) => i.callWS({ type: `deferred_actions/${t}`, data: r }), qn = (i) => li(i, "list", { limit: null }), Hn = (i, t) => li(i, "create", t), Yn = (i, t) => i.callService("deferred_actions", "run_for", t, void 0, !0, !0), Bn = (i, t) => li(i, "update", t), zn = (i, t, r, o = {}) => li(i, t, { job_id: r, ...o }), Kn = (i, t) => i.connection.subscribeMessage(t, { type: "deferred_actions/subscribe" });
function jn(i) {
  return i && i.__esModule && Object.prototype.hasOwnProperty.call(i, "default") ? i.default : i;
}
var z = {}, Qe = {}, re = {}, ut;
function Fe() {
  if (ut) return re;
  ut = 1;
  function i(a) {
    return typeof a > "u" || a === null;
  }
  function t(a) {
    return typeof a == "object" && a !== null;
  }
  function r(a) {
    return Array.isArray(a) ? a : i(a) ? [] : [a];
  }
  function o(a, h) {
    if (h) {
      const g = Object.keys(h);
      for (let c = 0, d = g.length; c < d; c += 1) {
        const f = g[c];
        a[f] = h[f];
      }
    }
    return a;
  }
  function s(a, h) {
    let g = "";
    for (let c = 0; c < h; c += 1)
      g += a;
    return g;
  }
  function l(a) {
    return a === 0 && Number.NEGATIVE_INFINITY === 1 / a;
  }
  return re.isNothing = i, re.isObject = t, re.toArray = r, re.repeat = s, re.isNegativeZero = l, re.extend = o, re;
}
var vi, dt;
function Pe() {
  if (dt) return vi;
  dt = 1;
  function i(r, o) {
    let s = "";
    const l = r.reason || "(unknown reason)";
    return r.mark ? (r.mark.name && (s += 'in "' + r.mark.name + '" '), s += "(" + (r.mark.line + 1) + ":" + (r.mark.column + 1) + ")", !o && r.mark.snippet && (s += `

` + r.mark.snippet), l + " " + s) : l;
  }
  function t(r, o) {
    Error.call(this), this.name = "YAMLException", this.reason = r, this.mark = o, this.message = i(this, !1), Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = new Error().stack || "";
  }
  return t.prototype = Object.create(Error.prototype), t.prototype.constructor = t, t.prototype.toString = function(o) {
    return this.name + ": " + i(this, o);
  }, vi = t, vi;
}
var bi, pt;
function Jn() {
  if (pt) return bi;
  pt = 1;
  const i = Fe();
  function t(s, l, a, h, g) {
    let c = "", d = "";
    const f = Math.floor(g / 2) - 1;
    return h - l > f && (c = " ... ", l = h - f + c.length), a - h > f && (d = " ...", a = h + f - d.length), {
      str: c + s.slice(l, a).replace(/\t/g, "→") + d,
      pos: h - l + c.length
      // relative position
    };
  }
  function r(s, l) {
    return i.repeat(" ", l - s.length) + s;
  }
  function o(s, l) {
    if (l = Object.create(l || null), !s.buffer) return null;
    l.maxLength || (l.maxLength = 79), typeof l.indent != "number" && (l.indent = 1), typeof l.linesBefore != "number" && (l.linesBefore = 3), typeof l.linesAfter != "number" && (l.linesAfter = 2);
    const a = /\r?\n|\r|\0/g, h = [0], g = [];
    let c, d = -1;
    for (; c = a.exec(s.buffer); )
      g.push(c.index), h.push(c.index + c[0].length), s.position <= c.index && d < 0 && (d = h.length - 2);
    d < 0 && (d = h.length - 1);
    let f = "";
    const k = Math.min(s.line + l.linesAfter, g.length).toString().length, I = l.maxLength - (l.indent + k + 3);
    for (let U = 1; U <= l.linesBefore && !(d - U < 0); U++) {
      const W = t(
        s.buffer,
        h[d - U],
        g[d - U],
        s.position - (h[d] - h[d - U]),
        I
      );
      f = i.repeat(" ", l.indent) + r((s.line - U + 1).toString(), k) + " | " + W.str + `
` + f;
    }
    const Y = t(s.buffer, h[d], g[d], s.position, I);
    f += i.repeat(" ", l.indent) + r((s.line + 1).toString(), k) + " | " + Y.str + `
`, f += i.repeat("-", l.indent + k + 3 + Y.pos) + `^
`;
    for (let U = 1; U <= l.linesAfter && !(d + U >= g.length); U++) {
      const W = t(
        s.buffer,
        h[d + U],
        g[d + U],
        s.position - (h[d] - h[d + U]),
        I
      );
      f += i.repeat(" ", l.indent) + r((s.line + U + 1).toString(), k) + " | " + W.str + `
`;
    }
    return f.replace(/\n$/, "");
  }
  return bi = o, bi;
}
var xi, ht;
function K() {
  if (ht) return xi;
  ht = 1;
  const i = Pe(), t = [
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
  ], r = [
    "scalar",
    "sequence",
    "mapping"
  ];
  function o(l) {
    const a = {};
    return l !== null && Object.keys(l).forEach(function(h) {
      l[h].forEach(function(g) {
        a[String(g)] = h;
      });
    }), a;
  }
  function s(l, a) {
    if (a = a || {}, Object.keys(a).forEach(function(h) {
      if (t.indexOf(h) === -1)
        throw new i('Unknown option "' + h + '" is met in definition of "' + l + '" YAML type.');
    }), this.options = a, this.tag = l, this.kind = a.kind || null, this.resolve = a.resolve || function() {
      return !0;
    }, this.construct = a.construct || function(h) {
      return h;
    }, this.instanceOf = a.instanceOf || null, this.predicate = a.predicate || null, this.represent = a.represent || null, this.representName = a.representName || null, this.defaultStyle = a.defaultStyle || null, this.multi = a.multi || !1, this.styleAliases = o(a.styleAliases || null), r.indexOf(this.kind) === -1)
      throw new i('Unknown kind "' + this.kind + '" is specified for "' + l + '" YAML type.');
  }
  return xi = s, xi;
}
var wi, ft;
function Gt() {
  if (ft) return wi;
  ft = 1;
  const i = Pe(), t = K();
  function r(l, a) {
    const h = [];
    return l[a].forEach(function(g) {
      let c = h.length;
      h.forEach(function(d, f) {
        d.tag === g.tag && d.kind === g.kind && d.multi === g.multi && (c = f);
      }), h[c] = g;
    }), h;
  }
  function o() {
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
    function a(h) {
      h.multi ? (l.multi[h.kind].push(h), l.multi.fallback.push(h)) : l[h.kind][h.tag] = l.fallback[h.tag] = h;
    }
    for (let h = 0, g = arguments.length; h < g; h += 1)
      arguments[h].forEach(a);
    return l;
  }
  function s(l) {
    return this.extend(l);
  }
  return s.prototype.extend = function(a) {
    let h = [], g = [];
    if (a instanceof t)
      g.push(a);
    else if (Array.isArray(a))
      g = g.concat(a);
    else if (a && (Array.isArray(a.implicit) || Array.isArray(a.explicit)))
      a.implicit && (h = h.concat(a.implicit)), a.explicit && (g = g.concat(a.explicit));
    else
      throw new i("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    h.forEach(function(d) {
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
    return c.implicit = (this.implicit || []).concat(h), c.explicit = (this.explicit || []).concat(g), c.compiledImplicit = r(c, "implicit"), c.compiledExplicit = r(c, "explicit"), c.compiledTypeMap = o(c.compiledImplicit, c.compiledExplicit), c;
  }, wi = s, wi;
}
var _i, mt;
function Wt() {
  if (mt) return _i;
  mt = 1;
  const i = K();
  return _i = new i("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(t) {
      return t !== null ? t : "";
    }
  }), _i;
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
  const i = Gt();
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
    const l = s.length;
    return l === 1 && s === "~" || l === 4 && (s === "null" || s === "Null" || s === "NULL");
  }
  function r() {
    return null;
  }
  function o(s) {
    return s === null;
  }
  return Si = new i("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: t,
    construct: r,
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
    const l = s.length;
    return l === 4 && (s === "true" || s === "True" || s === "TRUE") || l === 5 && (s === "false" || s === "False" || s === "FALSE");
  }
  function r(s) {
    return s === "true" || s === "True" || s === "TRUE";
  }
  function o(s) {
    return Object.prototype.toString.call(s) === "[object Boolean]";
  }
  return Ci = new i("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: t,
    construct: r,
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
var Ei, wt;
function tn() {
  if (wt) return Ei;
  wt = 1;
  const i = Fe(), t = K();
  function r(c) {
    return c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102;
  }
  function o(c) {
    return c >= 48 && c <= 55;
  }
  function s(c) {
    return c >= 48 && c <= 57;
  }
  function l(c) {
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
        return k && isFinite(a(c));
      }
      if (I === "x") {
        for (f++; f < d; f++) {
          if (!r(c.charCodeAt(f))) return !1;
          k = !0;
        }
        return k && isFinite(a(c));
      }
      if (I === "o") {
        for (f++; f < d; f++) {
          if (!o(c.charCodeAt(f))) return !1;
          k = !0;
        }
        return k && isFinite(a(c));
      }
    }
    for (; f < d; f++) {
      if (!s(c.charCodeAt(f)))
        return !1;
      k = !0;
    }
    return k ? isFinite(a(c)) : !1;
  }
  function a(c) {
    let d = c, f = 1, k = d[0];
    if ((k === "-" || k === "+") && (k === "-" && (f = -1), d = d.slice(1), k = d[0]), d === "0") return 0;
    if (k === "0") {
      if (d[1] === "b") return f * parseInt(d.slice(2), 2);
      if (d[1] === "x") return f * parseInt(d.slice(2), 16);
      if (d[1] === "o") return f * parseInt(d.slice(2), 8);
    }
    return f * parseInt(d, 10);
  }
  function h(c) {
    return a(c);
  }
  function g(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && c % 1 === 0 && !i.isNegativeZero(c);
  }
  return Ei = new t("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: l,
    construct: h,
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
var Ti, _t;
function nn() {
  if (_t) return Ti;
  _t = 1;
  const i = Fe(), t = K(), r = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  ), o = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function s(c) {
    return c === null || !r.test(c) ? !1 : isFinite(parseFloat(c, 10)) ? !0 : o.test(c);
  }
  function l(c) {
    let d = c.toLowerCase();
    const f = d[0] === "-" ? -1 : 1;
    return "+-".indexOf(d[0]) >= 0 && (d = d.slice(1)), d === ".inf" ? f === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY : d === ".nan" ? NaN : f * parseFloat(d, 10);
  }
  const a = /^[-+]?[0-9]+e/;
  function h(c, d) {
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
    return a.test(f) ? f.replace("e", ".e") : f;
  }
  function g(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && (c % 1 !== 0 || i.isNegativeZero(c));
  }
  return Ti = new t("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: s,
    construct: l,
    predicate: g,
    represent: h,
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
  ), r = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function o(a) {
    return a === null ? !1 : t.exec(a) !== null || r.exec(a) !== null;
  }
  function s(a) {
    let h = 0, g = null, c = t.exec(a);
    if (c === null && (c = r.exec(a)), c === null) throw new Error("Date resolve error");
    const d = +c[1], f = +c[2] - 1, k = +c[3];
    if (!c[4])
      return new Date(Date.UTC(d, f, k));
    const I = +c[4], Y = +c[5], U = +c[6];
    if (c[7]) {
      for (h = c[7].slice(0, 3); h.length < 3; )
        h += "0";
      h = +h;
    }
    if (c[9]) {
      const se = +c[10], j = +(c[11] || 0);
      g = (se * 60 + j) * 6e4, c[9] === "-" && (g = -g);
    }
    const W = new Date(Date.UTC(d, f, k, I, Y, U, h));
    return g && W.setTime(W.getTime() - g), W;
  }
  function l(a) {
    return a.toISOString();
  }
  return Ri = new i("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: o,
    construct: s,
    instanceOf: Date,
    represent: l
  }), Ri;
}
var Ii, St;
function ln() {
  if (St) return Ii;
  St = 1;
  const i = K();
  function t(r) {
    return r === "<<" || r === null;
  }
  return Ii = new i("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: t
  }), Ii;
}
var Li, Ct;
function an() {
  if (Ct) return Li;
  Ct = 1;
  const i = K(), t = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=
\r`;
  function r(a) {
    if (a === null) return !1;
    let h = 0;
    const g = a.length, c = t;
    for (let d = 0; d < g; d++) {
      const f = c.indexOf(a.charAt(d));
      if (!(f > 64)) {
        if (f < 0) return !1;
        h += 6;
      }
    }
    return h % 8 === 0;
  }
  function o(a) {
    const h = a.replace(/[\r\n=]/g, ""), g = h.length, c = t;
    let d = 0;
    const f = [];
    for (let I = 0; I < g; I++)
      I % 4 === 0 && I && (f.push(d >> 16 & 255), f.push(d >> 8 & 255), f.push(d & 255)), d = d << 6 | c.indexOf(h.charAt(I));
    const k = g % 4 * 6;
    return k === 0 ? (f.push(d >> 16 & 255), f.push(d >> 8 & 255), f.push(d & 255)) : k === 18 ? (f.push(d >> 10 & 255), f.push(d >> 2 & 255)) : k === 12 && f.push(d >> 4 & 255), new Uint8Array(f);
  }
  function s(a) {
    let h = "", g = 0;
    const c = a.length, d = t;
    for (let k = 0; k < c; k++)
      k % 3 === 0 && k && (h += d[g >> 18 & 63], h += d[g >> 12 & 63], h += d[g >> 6 & 63], h += d[g & 63]), g = (g << 8) + a[k];
    const f = c % 3;
    return f === 0 ? (h += d[g >> 18 & 63], h += d[g >> 12 & 63], h += d[g >> 6 & 63], h += d[g & 63]) : f === 2 ? (h += d[g >> 10 & 63], h += d[g >> 4 & 63], h += d[g << 2 & 63], h += d[64]) : f === 1 && (h += d[g >> 2 & 63], h += d[g << 4 & 63], h += d[64], h += d[64]), h;
  }
  function l(a) {
    return Object.prototype.toString.call(a) === "[object Uint8Array]";
  }
  return Li = new i("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: r,
    construct: o,
    predicate: l,
    represent: s
  }), Li;
}
var Ni, Et;
function cn() {
  if (Et) return Ni;
  Et = 1;
  const i = K(), t = Object.prototype.hasOwnProperty, r = Object.prototype.toString;
  function o(l) {
    if (l === null) return !0;
    const a = {}, h = l;
    for (let g = 0, c = h.length; g < c; g += 1) {
      const d = h[g];
      let f = !1;
      if (r.call(d) !== "[object Object]") return !1;
      let k;
      for (k in d)
        if (t.call(d, k))
          if (!f) f = !0;
          else return !1;
      if (!f || t.call(a, k)) return !1;
      Object.defineProperty(a, k, { value: !0 });
    }
    return !0;
  }
  function s(l) {
    return l !== null ? l : [];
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
  function r(s) {
    if (s === null) return !0;
    const l = s, a = new Array(l.length);
    for (let h = 0, g = l.length; h < g; h += 1) {
      const c = l[h];
      if (t.call(c) !== "[object Object]") return !1;
      const d = Object.keys(c);
      if (d.length !== 1) return !1;
      a[h] = [d[0], c[d[0]]];
    }
    return !0;
  }
  function o(s) {
    if (s === null) return [];
    const l = s, a = new Array(l.length);
    for (let h = 0, g = l.length; h < g; h += 1) {
      const c = l[h], d = Object.keys(c);
      a[h] = [d[0], c[d[0]]];
    }
    return a;
  }
  return Di = new i("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: r,
    construct: o
  }), Di;
}
var Fi, Ot;
function dn() {
  if (Ot) return Fi;
  Ot = 1;
  const i = K(), t = Object.prototype.hasOwnProperty;
  function r(s) {
    if (s === null) return !0;
    const l = s;
    for (const a in l)
      if (t.call(l, a) && l[a] !== null)
        return !1;
    return !0;
  }
  function o(s) {
    return s !== null ? s : {};
  }
  return Fi = new i("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: r,
    construct: o
  }), Fi;
}
var Pi, Mt;
function Vi() {
  return Mt || (Mt = 1, Pi = on().extend({
    implicit: [
      sn(),
      ln()
    ],
    explicit: [
      an(),
      cn(),
      un(),
      dn()
    ]
  })), Pi;
}
var Rt;
function Gn() {
  if (Rt) return Qe;
  Rt = 1;
  const i = Fe(), t = Pe(), r = Jn(), o = Vi(), s = Object.prototype.hasOwnProperty, l = 1, a = 2, h = 3, g = 4, c = 1, d = 2, f = 3, k = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, I = /[\x85\u2028\u2029]/, Y = /[,\[\]{}]/, U = /^(?:!|!!|![0-9A-Za-z-]+!)$/, W = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function se(e) {
    return Object.prototype.toString.call(e);
  }
  function j(e) {
    return e === 10 || e === 13;
  }
  function J(e) {
    return e === 9 || e === 32;
  }
  function B(e) {
    return e === 9 || e === 32 || e === 10 || e === 13;
  }
  function te(e) {
    return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
  }
  function ai(e) {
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
  function ui(e) {
    return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode(
      (e - 65536 >> 10) + 55296,
      (e - 65536 & 1023) + 56320
    );
  }
  function _e(e, u, y) {
    u === "__proto__" ? Object.defineProperty(e, u, {
      configurable: !0,
      enumerable: !0,
      writable: !0,
      value: y
    }) : e[u] = y;
  }
  const qe = new Array(256), $e = new Array(256);
  for (let e = 0; e < 256; e++)
    qe[e] = we(e) ? 1 : 0, $e[e] = we(e);
  function H(e, u) {
    this.input = e, this.filename = u.filename || null, this.schema = u.schema || o, this.onWarning = u.onWarning || null, this.legacy = u.legacy || !1, this.json = u.json || !1, this.listener = u.listener || null, this.maxDepth = typeof u.maxDepth == "number" ? u.maxDepth : 100, this.maxTotalMergeKeys = typeof u.maxTotalMergeKeys == "number" ? u.maxTotalMergeKeys : 1e4, this.implicitTypes = this.schema.compiledImplicit, this.typeMap = this.schema.compiledTypeMap, this.length = e.length, this.position = 0, this.line = 0, this.lineStart = 0, this.lineIndent = 0, this.depth = 0, this.totalMergeKeys = 0, this.firstTabInLine = -1, this.documents = [], this.anchorMapTransactions = [];
  }
  function He(e, u) {
    const y = {
      name: e.filename,
      buffer: e.input.slice(0, -1),
      // omit trailing \0
      position: e.position,
      line: e.line,
      column: e.position - e.lineStart
    };
    return y.snippet = r(y), new t(u, y);
  }
  function T(e, u) {
    throw He(e, u);
  }
  function fe(e, u) {
    e.onWarning && e.onWarning.call(null, He(e, u));
  }
  function Z(e, u, y) {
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
  function le(e) {
    const u = e.anchorMapTransactions.pop(), y = e.anchorMapTransactions;
    if (y.length === 0) return;
    const x = y[y.length - 1], m = Object.keys(u);
    for (let A = 0, n = m.length; A < n; A += 1) {
      const p = m[A];
      s.call(x, p) || (x[p] = u[p]);
    }
  }
  function pi(e) {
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
  const Ye = {
    YAML: function(u, y, x) {
      u.version !== null && T(u, "duplication of %YAML directive"), x.length !== 1 && T(u, "YAML directive accepts exactly one argument");
      const m = /^([0-9]+)\.([0-9]+)$/.exec(x[0]);
      m === null && T(u, "ill-formed argument of the YAML directive");
      const A = parseInt(m[1], 10), n = parseInt(m[2], 10);
      A !== 1 && T(u, "unacceptable YAML version of the document"), u.version = x[0], u.checkLineBreaks = n < 2, n !== 1 && n !== 2 && fe(u, "unsupported YAML version of the document");
    },
    TAG: function(u, y, x) {
      let m;
      x.length !== 2 && T(u, "TAG directive accepts exactly two arguments");
      const A = x[0];
      m = x[1], U.test(A) || T(u, "ill-formed tag handle (first argument) of the TAG directive"), s.call(u.tagMap, A) && T(u, 'there is a previously declared suffix for "' + A + '" tag handle'), W.test(m) || T(u, "ill-formed tag prefix (second argument) of the TAG directive");
      try {
        m = decodeURIComponent(m);
      } catch {
        T(u, "tag prefix is malformed: " + m);
      }
      u.tagMap[A] = m;
    }
  };
  function G(e, u, y, x) {
    if (u < y) {
      const m = e.input.slice(u, y);
      if (x)
        for (let A = 0, n = m.length; A < n; A += 1) {
          const p = m.charCodeAt(A);
          p === 9 || p >= 32 && p <= 1114111 || T(e, "expected valid JSON character");
        }
      else k.test(m) && T(e, "the stream contains non-printable characters");
      e.result += m;
    }
  }
  function ne(e, u, y, x) {
    i.isObject(y) || T(e, "cannot merge mappings; the provided source object is unacceptable");
    const m = Object.keys(y);
    for (let A = 0, n = m.length; A < n; A += 1) {
      const p = m[A];
      e.maxTotalMergeKeys !== -1 && ++e.totalMergeKeys > e.maxTotalMergeKeys && T(e, "merge keys exceeded maxTotalMergeKeys (" + e.maxTotalMergeKeys + ")"), s.call(u, p) || (_e(u, p, y[p]), x[p] = !0);
    }
  }
  function V(e, u, y, x, m, A, n, p, _) {
    if (Array.isArray(m)) {
      m = Array.prototype.slice.call(m);
      for (let v = 0, b = m.length; v < b; v += 1)
        Array.isArray(m[v]) && T(e, "nested arrays are not supported inside keys"), typeof m == "object" && se(m[v]) === "[object Object]" && (m[v] = "[object Object]");
    }
    if (typeof m == "object" && se(m) === "[object Object]" && (m = "[object Object]"), m = String(m), u === null && (u = {}), x === "tag:yaml.org,2002:merge")
      if (Array.isArray(A))
        for (let v = 0, b = A.length; v < b; v += 1)
          ne(e, u, A[v], y);
      else
        ne(e, u, A, y);
    else
      !e.json && !s.call(y, m) && s.call(u, m) && (e.line = n || e.line, e.lineStart = p || e.lineStart, e.position = _ || e.position, T(e, "duplicated mapping key")), _e(u, m, A), delete y[m];
    return u;
  }
  function ge(e) {
    const u = e.input.charCodeAt(e.position);
    u === 10 ? e.position++ : u === 13 ? (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++) : T(e, "a line break is expected"), e.line += 1, e.lineStart = e.position, e.firstTabInLine = -1;
  }
  function q(e, u, y) {
    let x = 0, m = e.input.charCodeAt(e.position);
    for (; m !== 0; ) {
      for (; J(m); )
        m === 9 && e.firstTabInLine === -1 && (e.firstTabInLine = e.position), m = e.input.charCodeAt(++e.position);
      if (u && m === 35)
        do
          m = e.input.charCodeAt(++e.position);
        while (m !== 10 && m !== 13 && m !== 0);
      if (j(m))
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
  function Q(e, u) {
    u === 1 ? e.result += " " : u > 1 && (e.result += i.repeat(`
`, u - 1));
  }
  function Be(e, u, y) {
    let x, m, A, n, p, _;
    const v = e.kind, b = e.result;
    let $ = e.input.charCodeAt(e.position);
    if (B($) || te($) || $ === 35 || $ === 38 || $ === 42 || $ === 33 || $ === 124 || $ === 62 || $ === 39 || $ === 34 || $ === 37 || $ === 64 || $ === 96)
      return !1;
    if ($ === 63 || $ === 45) {
      const w = e.input.charCodeAt(e.position + 1);
      if (B(w) || y && te(w))
        return !1;
    }
    for (e.kind = "scalar", e.result = "", x = m = e.position, A = !1; $ !== 0; ) {
      if ($ === 58) {
        const w = e.input.charCodeAt(e.position + 1);
        if (B(w) || y && te(w))
          break;
      } else if ($ === 35) {
        const w = e.input.charCodeAt(e.position - 1);
        if (B(w))
          break;
      } else {
        if (e.position === e.lineStart && ye(e) || y && te($))
          break;
        if (j($))
          if (n = e.line, p = e.lineStart, _ = e.lineIndent, q(e, !1, -1), e.lineIndent >= u) {
            A = !0, $ = e.input.charCodeAt(e.position);
            continue;
          } else {
            e.position = m, e.line = n, e.lineStart = p, e.lineIndent = _;
            break;
          }
      }
      A && (G(e, x, m, !1), Q(e, e.line - n), x = m = e.position, A = !1), J($) || (m = e.position + 1), $ = e.input.charCodeAt(++e.position);
    }
    return G(e, x, m, !1), e.result ? !0 : (e.kind = v, e.result = b, !1);
  }
  function ze(e, u) {
    let y, x, m = e.input.charCodeAt(e.position);
    if (m !== 39)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, y = x = e.position; (m = e.input.charCodeAt(e.position)) !== 0; )
      if (m === 39)
        if (G(e, y, e.position, !0), m = e.input.charCodeAt(++e.position), m === 39)
          y = e.position, e.position++, x = e.position;
        else
          return !0;
      else j(m) ? (G(e, y, x, !0), Q(e, q(e, !1, u)), y = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a single quoted scalar") : (e.position++, J(m) || (x = e.position));
    T(e, "unexpected end of the stream within a single quoted scalar");
  }
  function ke(e, u) {
    let y, x, m, A = e.input.charCodeAt(e.position);
    if (A !== 34)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, y = x = e.position; (A = e.input.charCodeAt(e.position)) !== 0; ) {
      if (A === 34)
        return G(e, y, e.position, !0), e.position++, !0;
      if (A === 92) {
        if (G(e, y, e.position, !0), A = e.input.charCodeAt(++e.position), j(A))
          q(e, !1, u);
        else if (A < 256 && qe[A])
          e.result += $e[A], e.position++;
        else if ((m = ci(A)) > 0) {
          let n = m, p = 0;
          for (; n > 0; n--)
            A = e.input.charCodeAt(++e.position), (m = ai(A)) >= 0 ? p = (p << 4) + m : T(e, "expected hexadecimal character");
          e.result += ui(p), e.position++;
        } else
          T(e, "unknown escape sequence");
        y = x = e.position;
      } else j(A) ? (G(e, y, x, !0), Q(e, q(e, !1, u)), y = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a double quoted scalar") : (e.position++, J(A) || (x = e.position));
    }
    T(e, "unexpected end of the stream within a double quoted scalar");
  }
  function Ke(e, u) {
    let y = !0, x, m, A;
    const n = e.tag;
    let p;
    const _ = e.anchor;
    let v, b, $, w;
    const C = /* @__PURE__ */ Object.create(null);
    let S, O, R, D = e.input.charCodeAt(e.position);
    if (D === 91)
      v = 93, w = !1, p = [];
    else if (D === 123)
      v = 125, w = !0, p = {};
    else
      return !1;
    for (e.anchor !== null && Z(e, e.anchor, p), D = e.input.charCodeAt(++e.position); D !== 0; ) {
      if (q(e, !0, u), D = e.input.charCodeAt(e.position), D === v)
        return e.position++, e.tag = n, e.anchor = _, e.kind = w ? "mapping" : "sequence", e.result = p, !0;
      if (y ? D === 44 && T(e, "expected the node content, but found ','") : T(e, "missed comma between flow collection entries"), O = S = R = null, b = $ = !1, D === 63) {
        const P = e.input.charCodeAt(e.position + 1);
        B(P) && (b = $ = !0, e.position++, q(e, !0, u));
      }
      x = e.line, m = e.lineStart, A = e.position, ee(e, u, l, !1, !0), O = e.tag, S = e.result, q(e, !0, u), D = e.input.charCodeAt(e.position), ($ || e.line === x) && D === 58 && (b = !0, D = e.input.charCodeAt(++e.position), q(e, !0, u), ee(e, u, l, !1, !0), R = e.result), w ? V(e, p, C, O, S, R, x, m, A) : b ? p.push(V(e, null, C, O, S, R, x, m, A)) : p.push(S), q(e, !0, u), D = e.input.charCodeAt(e.position), D === 44 ? (y = !0, D = e.input.charCodeAt(++e.position)) : y = !1;
    }
    T(e, "unexpected end of the stream within a flow collection");
  }
  function je(e, u) {
    let y, x = c, m = !1, A = !1, n = u, p = 0, _ = !1, v, b = e.input.charCodeAt(e.position);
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
        v === 0 ? T(e, "bad explicit indentation width of a block scalar; it cannot be less than one") : A ? T(e, "repeat of an indentation width identifier") : (n = u + v - 1, A = !0);
      else
        break;
    if (J(b)) {
      do
        b = e.input.charCodeAt(++e.position);
      while (J(b));
      if (b === 35)
        do
          b = e.input.charCodeAt(++e.position);
        while (!j(b) && b !== 0);
    }
    for (; b !== 0; ) {
      for (ge(e), e.lineIndent = 0, b = e.input.charCodeAt(e.position); (!A || e.lineIndent < n) && b === 32; )
        e.lineIndent++, b = e.input.charCodeAt(++e.position);
      if (!A && e.lineIndent > n && (n = e.lineIndent), j(b)) {
        p++;
        continue;
      }
      if (!A && n === 0 && T(e, "missing indentation for block scalar"), e.lineIndent < n) {
        x === f ? e.result += i.repeat(`
`, m ? 1 + p : p) : x === c && m && (e.result += `
`);
        break;
      }
      y ? J(b) ? (_ = !0, e.result += i.repeat(`
`, m ? 1 + p : p)) : _ ? (_ = !1, e.result += i.repeat(`
`, p + 1)) : p === 0 ? m && (e.result += " ") : e.result += i.repeat(`
`, p) : e.result += i.repeat(`
`, m ? 1 + p : p), m = !0, A = !0, p = 0;
      const $ = e.position;
      for (; !j(b) && b !== 0; )
        b = e.input.charCodeAt(++e.position);
      G(e, $, e.position, !1);
    }
    return !0;
  }
  function X(e, u) {
    const y = e.tag, x = e.anchor, m = [];
    let A = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && Z(e, e.anchor, m);
    let n = e.input.charCodeAt(e.position);
    for (; n !== 0 && (e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation")), n === 45); ) {
      const p = e.input.charCodeAt(e.position + 1);
      if (!B(p))
        break;
      if (A = !0, e.position++, q(e, !0, -1) && e.lineIndent <= u) {
        m.push(null), n = e.input.charCodeAt(e.position);
        continue;
      }
      const _ = e.line;
      if (ee(e, u, h, !1, !0), m.push(e.result), q(e, !0, -1), n = e.input.charCodeAt(e.position), (e.line === _ || e.lineIndent > u) && n !== 0)
        T(e, "bad indentation of a sequence entry");
      else if (e.lineIndent < u)
        break;
    }
    return A ? (e.tag = y, e.anchor = x, e.kind = "sequence", e.result = m, !0) : !1;
  }
  function Je(e, u, y) {
    let x, m, A, n;
    const p = e.tag, _ = e.anchor, v = {}, b = /* @__PURE__ */ Object.create(null);
    let $ = null, w = null, C = null, S = !1, O = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && Z(e, e.anchor, v);
    let R = e.input.charCodeAt(e.position);
    for (; R !== 0; ) {
      !S && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation"));
      const D = e.input.charCodeAt(e.position + 1), P = e.line;
      if ((R === 63 || R === 58) && B(D))
        R === 63 ? (S && (V(e, v, b, $, w, null, m, A, n), $ = w = C = null), O = !0, S = !0, x = !0) : S ? (S = !1, x = !0) : T(e, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line"), e.position += 1, R = D;
      else {
        if (m = e.line, A = e.lineStart, n = e.position, !ee(e, y, a, !1, !0))
          break;
        if (e.line === P) {
          for (R = e.input.charCodeAt(e.position); J(R); )
            R = e.input.charCodeAt(++e.position);
          if (R === 58)
            R = e.input.charCodeAt(++e.position), B(R) || T(e, "a whitespace character is expected after the key-value separator within a block mapping"), S && (V(e, v, b, $, w, null, m, A, n), $ = w = C = null), O = !0, S = !1, x = !1, $ = e.tag, w = e.result;
          else if (O)
            T(e, "can not read an implicit mapping pair; a colon is missed");
          else
            return e.tag = p, e.anchor = _, !0;
        } else if (O)
          T(e, "can not read a block mapping entry; a multiline key may not be an implicit key");
        else
          return e.tag = p, e.anchor = _, !0;
      }
      if ((e.line === P || e.lineIndent > u) && (S && (m = e.line, A = e.lineStart, n = e.position), ee(e, u, g, !0, x) && (S ? w = e.result : C = e.result), S || (V(e, v, b, $, w, C, m, A, n), $ = w = C = null), q(e, !0, -1), R = e.input.charCodeAt(e.position)), (e.line === P || e.lineIndent > u) && R !== 0)
        T(e, "bad indentation of a mapping entry");
      else if (e.lineIndent < u)
        break;
    }
    return S && V(e, v, b, $, w, null, m, A, n), O && (e.tag = p, e.anchor = _, e.kind = "mapping", e.result = v), O;
  }
  function hi(e) {
    let u = !1, y = !1, x, m, A = e.input.charCodeAt(e.position);
    if (A !== 33) return !1;
    e.tag !== null && T(e, "duplication of a tag property"), A = e.input.charCodeAt(++e.position), A === 60 ? (u = !0, A = e.input.charCodeAt(++e.position)) : A === 33 ? (y = !0, x = "!!", A = e.input.charCodeAt(++e.position)) : x = "!";
    let n = e.position;
    if (u) {
      do
        A = e.input.charCodeAt(++e.position);
      while (A !== 0 && A !== 62);
      e.position < e.length ? (m = e.input.slice(n, e.position), A = e.input.charCodeAt(++e.position)) : T(e, "unexpected end of the stream within a verbatim tag");
    } else {
      for (; A !== 0 && !B(A); )
        A === 33 && (y ? T(e, "tag suffix cannot contain exclamation marks") : (x = e.input.slice(n - 1, e.position + 1), U.test(x) || T(e, "named tag handle cannot contain such characters"), y = !0, n = e.position + 1)), A = e.input.charCodeAt(++e.position);
      m = e.input.slice(n, e.position), Y.test(m) && T(e, "tag suffix cannot contain flow indicator characters");
    }
    m && !W.test(m) && T(e, "tag name cannot contain such characters: " + m);
    try {
      m = decodeURIComponent(m);
    } catch {
      T(e, "tag name is malformed: " + m);
    }
    return u ? e.tag = m : s.call(e.tagMap, x) ? e.tag = e.tagMap[x] + m : x === "!" ? e.tag = "!" + m : x === "!!" ? e.tag = "tag:yaml.org,2002:" + m : T(e, 'undeclared tag handle "' + x + '"'), !0;
  }
  function Ge(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 38) return !1;
    e.anchor !== null && T(e, "duplication of an anchor property"), u = e.input.charCodeAt(++e.position);
    const y = e.position;
    for (; u !== 0 && !B(u) && !te(u); )
      u = e.input.charCodeAt(++e.position);
    return e.position === y && T(e, "name of an anchor node must contain at least one character"), e.anchor = e.input.slice(y, e.position), !0;
  }
  function We(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 42) return !1;
    u = e.input.charCodeAt(++e.position);
    const y = e.position;
    for (; u !== 0 && !B(u) && !te(u); )
      u = e.input.charCodeAt(++e.position);
    e.position === y && T(e, "name of an alias node must contain at least one character");
    const x = e.input.slice(y, e.position);
    return s.call(e.anchorMap, x) || T(e, 'unidentified alias "' + x + '"'), e.result = e.anchorMap[x], q(e, !0, -1), !0;
  }
  function fi(e, u, y, x) {
    const m = Ae(e);
    return di(e), me(e, u), e.tag = null, e.anchor = null, e.kind = null, e.result = null, Je(e, y, x) && e.kind === "mapping" ? (le(e), !0) : (pi(e), me(e, m), !1);
  }
  function ee(e, u, y, x, m) {
    let A, n, p = 1, _ = !1, v = !1, b = null, $, w, C;
    e.depth >= e.maxDepth && T(e, "nesting exceeded maxDepth (" + e.maxDepth + ")"), e.depth += 1, e.listener !== null && e.listener("open", e), e.tag = null, e.anchor = null, e.kind = null, e.result = null;
    const S = A = n = g === y || h === y;
    if (x && q(e, !0, -1) && (_ = !0, e.lineIndent > u ? p = 1 : e.lineIndent === u ? p = 0 : e.lineIndent < u && (p = -1)), p === 1)
      for (; ; ) {
        const O = e.input.charCodeAt(e.position), R = Ae(e);
        if (_ && (O === 33 && e.tag !== null || O === 38 && e.anchor !== null) || !hi(e) && !Ge(e))
          break;
        b === null && (b = R), q(e, !0, -1) ? (_ = !0, n = S, e.lineIndent > u ? p = 1 : e.lineIndent === u ? p = 0 : e.lineIndent < u && (p = -1)) : n = !1;
      }
    if (n && (n = _ || m), p === 1 || g === y)
      if (l === y || a === y ? w = u : w = u + 1, C = e.position - e.lineStart, p === 1)
        if (n && (X(e, C) || Je(e, C, w)) || Ke(e, w))
          v = !0;
        else {
          const O = e.input.charCodeAt(e.position);
          b !== null && S && !n && O !== 124 && O !== 62 && fi(
            e,
            b,
            b.position - b.lineStart,
            w
          ) || A && je(e, w) || ze(e, w) || ke(e, w) ? v = !0 : We(e) ? (v = !0, (e.tag !== null || e.anchor !== null) && T(e, "alias node should not have any properties")) : Be(e, w, l === y) && (v = !0, e.tag === null && (e.tag = "?")), e.anchor !== null && Z(e, e.anchor, e.result);
        }
      else p === 0 && (v = n && X(e, C));
    if (e.tag === null)
      e.anchor !== null && Z(e, e.anchor, e.result);
    else if (e.tag === "?") {
      e.result !== null && e.kind !== "scalar" && T(e, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + e.kind + '"');
      for (let O = 0, R = e.implicitTypes.length; O < R; O += 1)
        if ($ = e.implicitTypes[O], $.resolve(e.result)) {
          e.result = $.construct(e.result), e.tag = $.tag, e.anchor !== null && Z(e, e.anchor, e.result);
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
      $ || T(e, "unknown tag !<" + e.tag + ">"), e.result !== null && $.kind !== e.kind && T(e, "unacceptable node kind for !<" + e.tag + '> tag; it should be "' + $.kind + '", not "' + e.kind + '"'), $.resolve(e.result, e.tag) ? (e.result = $.construct(e.result, e.tag), e.anchor !== null && Z(e, e.anchor, e.result)) : T(e, "cannot resolve a node with !<" + e.tag + "> explicit tag");
    }
    return e.listener !== null && e.listener("close", e), e.depth -= 1, e.tag !== null || e.anchor !== null || v;
  }
  function mi(e) {
    const u = e.position;
    let y = !1, x;
    for (e.version = null, e.checkLineBreaks = e.legacy, e.tagMap = /* @__PURE__ */ Object.create(null), e.anchorMap = /* @__PURE__ */ Object.create(null); (x = e.input.charCodeAt(e.position)) !== 0 && (q(e, !0, -1), x = e.input.charCodeAt(e.position), !(e.lineIndent > 0 || x !== 37)); ) {
      y = !0, x = e.input.charCodeAt(++e.position);
      let m = e.position;
      for (; x !== 0 && !B(x); )
        x = e.input.charCodeAt(++e.position);
      const A = e.input.slice(m, e.position), n = [];
      for (A.length < 1 && T(e, "directive name must not be less than one character in length"); x !== 0; ) {
        for (; J(x); )
          x = e.input.charCodeAt(++e.position);
        if (x === 35) {
          do
            x = e.input.charCodeAt(++e.position);
          while (x !== 0 && !j(x));
          break;
        }
        if (j(x)) break;
        for (m = e.position; x !== 0 && !B(x); )
          x = e.input.charCodeAt(++e.position);
        n.push(e.input.slice(m, e.position));
      }
      x !== 0 && ge(e), s.call(Ye, A) ? Ye[A](e, A, n) : fe(e, 'unknown document directive "' + A + '"');
    }
    if (q(e, !0, -1), e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 ? (e.position += 3, q(e, !0, -1)) : y && T(e, "directives end mark is expected"), ee(e, e.lineIndent - 1, g, !1, !0), q(e, !0, -1), e.checkLineBreaks && I.test(e.input.slice(u, e.position)) && fe(e, "non-ASCII line breaks are interpreted as content"), e.documents.push(e.result), e.position === e.lineStart && ye(e)) {
      e.input.charCodeAt(e.position) === 46 && (e.position += 3, q(e, !0, -1));
      return;
    }
    e.position < e.length - 1 && T(e, "end of the stream or a document separator is expected");
  }
  function Ze(e, u) {
    e = String(e), u = u || {}, e.length !== 0 && (e.charCodeAt(e.length - 1) !== 10 && e.charCodeAt(e.length - 1) !== 13 && (e += `
`), e.charCodeAt(0) === 65279 && (e = e.slice(1)));
    const y = new H(e, u), x = e.indexOf("\0");
    for (x !== -1 && (y.position = x, T(y, "null byte is not allowed in input")), y.input += "\0"; y.input.charCodeAt(y.position) === 32; )
      y.lineIndent += 1, y.position += 1;
    for (; y.position < y.length - 1; )
      mi(y);
    return y.documents;
  }
  function Ve(e, u, y) {
    u !== null && typeof u == "object" && typeof y > "u" && (y = u, u = null);
    const x = Ze(e, y);
    if (typeof u != "function")
      return x;
    for (let m = 0, A = x.length; m < A; m += 1)
      u(x[m]);
  }
  function gi(e, u) {
    const y = Ze(e, u);
    if (y.length !== 0) {
      if (y.length === 1)
        return y[0];
      throw new t("expected a single document in the stream, but found more");
    }
  }
  return Qe.loadAll = Ve, Qe.load = gi, Qe;
}
var Ui = {}, It;
function Wn() {
  if (It) return Ui;
  It = 1;
  const i = Fe(), t = Pe(), r = Vi(), o = Object.prototype.toString, s = Object.prototype.hasOwnProperty, l = 65279, a = 9, h = 10, g = 13, c = 32, d = 33, f = 34, k = 35, I = 37, Y = 38, U = 39, W = 42, se = 44, j = 45, J = 58, B = 61, te = 62, ai = 63, ci = 64, Ue = 91, we = 93, ui = 96, _e = 123, qe = 124, $e = 125, H = {};
  H[0] = "\\0", H[7] = "\\a", H[8] = "\\b", H[9] = "\\t", H[10] = "\\n", H[11] = "\\v", H[12] = "\\f", H[13] = "\\r", H[27] = "\\e", H[34] = '\\"', H[92] = "\\\\", H[133] = "\\N", H[160] = "\\_", H[8232] = "\\L", H[8233] = "\\P";
  const He = [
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
  function fe(n, p) {
    if (p === null) return {};
    const _ = {}, v = Object.keys(p);
    for (let b = 0, $ = v.length; b < $; b += 1) {
      let w = v[b], C = String(p[w]);
      w.slice(0, 2) === "!!" && (w = "tag:yaml.org,2002:" + w.slice(2));
      const S = n.compiledTypeMap.fallback[w];
      S && s.call(S.styleAliases, C) && (C = S.styleAliases[C]), _[w] = C;
    }
    return _;
  }
  function Z(n) {
    let p, _;
    const v = n.toString(16).toUpperCase();
    if (n <= 255)
      p = "x", _ = 2;
    else if (n <= 65535)
      p = "u", _ = 4;
    else if (n <= 4294967295)
      p = "U", _ = 8;
    else
      throw new t("code point within a string may not be greater than 0xFFFFFFFF");
    return "\\" + p + i.repeat("0", _ - v.length) + v;
  }
  const di = 1, le = 2;
  function pi(n) {
    this.schema = n.schema || r, this.indent = Math.max(1, n.indent || 2), this.noArrayIndent = n.noArrayIndent || !1, this.skipInvalid = n.skipInvalid || !1, this.flowLevel = i.isNothing(n.flowLevel) ? -1 : n.flowLevel, this.styleMap = fe(this.schema, n.styles || null), this.sortKeys = n.sortKeys || !1, this.lineWidth = n.lineWidth || 80, this.noRefs = n.noRefs || !1, this.noCompatMode = n.noCompatMode || !1, this.condenseFlow = n.condenseFlow || !1, this.quotingType = n.quotingType === '"' ? le : di, this.forceQuotes = n.forceQuotes || !1, this.replacer = typeof n.replacer == "function" ? n.replacer : null, this.implicitTypes = this.schema.compiledImplicit, this.explicitTypes = this.schema.compiledExplicit, this.tag = null, this.result = "", this.duplicates = [], this.usedDuplicates = null;
  }
  function Ae(n, p) {
    const _ = i.repeat(" ", p);
    let v = 0, b = "";
    const $ = n.length;
    for (; v < $; ) {
      let w;
      const C = n.indexOf(`
`, v);
      C === -1 ? (w = n.slice(v), v = $) : (w = n.slice(v, C + 1), v = C + 1), w.length && w !== `
` && (b += _), b += w;
    }
    return b;
  }
  function me(n, p) {
    return `
` + i.repeat(" ", n.indent * p);
  }
  function Ye(n, p) {
    for (let _ = 0, v = n.implicitTypes.length; _ < v; _ += 1)
      if (n.implicitTypes[_].resolve(p))
        return !0;
    return !1;
  }
  function G(n) {
    return n === c || n === a;
  }
  function ne(n) {
    return n >= 32 && n <= 126 || n >= 161 && n <= 55295 && n !== 8232 && n !== 8233 || n >= 57344 && n <= 65533 && n !== l || n >= 65536 && n <= 1114111;
  }
  function V(n) {
    return ne(n) && n !== l && // - b-char
    n !== g && n !== h;
  }
  function ge(n, p, _) {
    const v = V(n), b = v && !G(n);
    return (
      // ns-plain-safe
      (_ ? v : v && // - c-flow-indicator
      n !== se && n !== Ue && n !== we && n !== _e && n !== $e) && // ns-plain-char
      n !== k && // false on '#'
      !(p === J && !b) || // false on ': '
      V(p) && !G(p) && n === k || // change to true on '[^ ]#'
      p === J && b
    );
  }
  function q(n) {
    return ne(n) && n !== l && !G(n) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    n !== j && n !== ai && n !== J && n !== se && n !== Ue && n !== we && n !== _e && n !== $e && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    n !== k && n !== Y && n !== W && n !== d && n !== qe && n !== B && n !== te && n !== U && n !== f && // | “%” | “@” | “`”)
    n !== I && n !== ci && n !== ui;
  }
  function ye(n) {
    return !G(n) && n !== J;
  }
  function Q(n, p) {
    const _ = n.charCodeAt(p);
    let v;
    return _ >= 55296 && _ <= 56319 && p + 1 < n.length && (v = n.charCodeAt(p + 1), v >= 56320 && v <= 57343) ? (_ - 55296) * 1024 + v - 56320 + 65536 : _;
  }
  function Be(n) {
    return /^\n* /.test(n);
  }
  const ze = 1, ke = 2, Ke = 3, je = 4, X = 5;
  function Je(n, p, _, v, b, $, w, C) {
    let S, O = 0, R = null, D = !1, P = !1;
    const Qi = v !== -1;
    let Se = -1, Ce = q(Q(n, 0)) && ye(Q(n, n.length - 1));
    if (p || w)
      for (S = 0; S < n.length; O >= 65536 ? S += 2 : S++) {
        if (O = Q(n, S), !ne(O))
          return X;
        Ce = Ce && ge(O, R, C), R = O;
      }
    else {
      for (S = 0; S < n.length; O >= 65536 ? S += 2 : S++) {
        if (O = Q(n, S), O === h)
          D = !0, Qi && (P = P || // Foldable line = too long, and not more-indented.
          S - Se - 1 > v && n[Se + 1] !== " ", Se = S);
        else if (!ne(O))
          return X;
        Ce = Ce && ge(O, R, C), R = O;
      }
      P = P || Qi && S - Se - 1 > v && n[Se + 1] !== " ";
    }
    return !D && !P ? Ce && !w && !b(n) ? ze : $ === le ? X : ke : _ > 9 && Be(n) ? X : w ? $ === le ? X : ke : P ? je : Ke;
  }
  function hi(n, p, _, v, b) {
    n.dump = (function() {
      if (p.length === 0)
        return n.quotingType === le ? '""' : "''";
      if (!n.noCompatMode && (He.indexOf(p) !== -1 || T.test(p)))
        return n.quotingType === le ? '"' + p + '"' : "'" + p + "'";
      const $ = n.indent * Math.max(1, _), w = n.lineWidth === -1 ? -1 : Math.max(Math.min(n.lineWidth, 40), n.lineWidth - $), C = v || // No block styles in flow mode.
      n.flowLevel > -1 && _ >= n.flowLevel;
      function S(O) {
        return Ye(n, O);
      }
      switch (Je(
        p,
        C,
        n.indent,
        w,
        S,
        n.quotingType,
        n.forceQuotes && !v,
        b
      )) {
        case ze:
          return p;
        case ke:
          return "'" + p.replace(/'/g, "''") + "'";
        case Ke:
          return "|" + Ge(p, n.indent) + We(Ae(p, $));
        case je:
          return ">" + Ge(p, n.indent) + We(Ae(fi(p, w), $));
        case X:
          return '"' + mi(p) + '"';
        default:
          throw new t("impossible error: invalid scalar style");
      }
    })();
  }
  function Ge(n, p) {
    const _ = Be(n) ? String(p) : "", v = n[n.length - 1] === `
`, $ = v && (n[n.length - 2] === `
` || n === `
`) ? "+" : v ? "" : "-";
    return _ + $ + `
`;
  }
  function We(n) {
    return n[n.length - 1] === `
` ? n.slice(0, -1) : n;
  }
  function fi(n, p) {
    const _ = /(\n+)([^\n]*)/g;
    let v = (function() {
      let C = n.indexOf(`
`);
      return C = C !== -1 ? C : n.length, _.lastIndex = C, ee(n.slice(0, C), p);
    })(), b = n[0] === `
` || n[0] === " ", $, w;
    for (; w = _.exec(n); ) {
      const C = w[1], S = w[2];
      $ = S[0] === " ", v += C + (!b && !$ && S !== "" ? `
` : "") + ee(S, p), b = $;
    }
    return v;
  }
  function ee(n, p) {
    if (n === "" || n[0] === " ") return n;
    const _ = / [^ ]/g;
    let v, b = 0, $, w = 0, C = 0, S = "";
    for (; v = _.exec(n); )
      C = v.index, C - b > p && ($ = w > b ? w : C, S += `
` + n.slice(b, $), b = $ + 1), w = C;
    return S += `
`, n.length - b > p && w > b ? S += n.slice(b, w) + `
` + n.slice(w + 1) : S += n.slice(b), S.slice(1);
  }
  function mi(n) {
    let p = "", _ = 0;
    for (let v = 0; v < n.length; _ >= 65536 ? v += 2 : v++) {
      _ = Q(n, v);
      const b = H[_];
      !b && ne(_) ? (p += n[v], _ >= 65536 && (p += n[v + 1])) : p += b || Z(_);
    }
    return p;
  }
  function Ze(n, p, _) {
    let v = "";
    const b = n.tag;
    for (let $ = 0, w = _.length; $ < w; $ += 1) {
      let C = _[$];
      n.replacer && (C = n.replacer.call(_, String($), C)), (y(n, p, C, !1, !1) || typeof C > "u" && y(n, p, null, !1, !1)) && (v !== "" && (v += "," + (n.condenseFlow ? "" : " ")), v += n.dump);
    }
    n.tag = b, n.dump = "[" + v + "]";
  }
  function Ve(n, p, _, v) {
    let b = "";
    const $ = n.tag;
    for (let w = 0, C = _.length; w < C; w += 1) {
      let S = _[w];
      n.replacer && (S = n.replacer.call(_, String(w), S)), (y(n, p + 1, S, !0, !0, !1, !0) || typeof S > "u" && y(n, p + 1, null, !0, !0, !1, !0)) && ((!v || b !== "") && (b += me(n, p)), n.dump && h === n.dump.charCodeAt(0) ? b += "-" : b += "- ", b += n.dump);
    }
    n.tag = $, n.dump = b || "[]";
  }
  function gi(n, p, _) {
    let v = "";
    const b = n.tag, $ = Object.keys(_);
    for (let w = 0, C = $.length; w < C; w += 1) {
      let S = "";
      v !== "" && (S += ", "), n.condenseFlow && (S += '"');
      const O = $[w];
      let R = _[O];
      n.replacer && (R = n.replacer.call(_, O, R)), y(n, p, O, !1, !1) && (n.dump.length > 1024 && (S += "? "), S += n.dump + (n.condenseFlow ? '"' : "") + ":" + (n.condenseFlow ? "" : " "), y(n, p, R, !1, !1) && (S += n.dump, v += S));
    }
    n.tag = b, n.dump = "{" + v + "}";
  }
  function e(n, p, _, v) {
    let b = "";
    const $ = n.tag, w = Object.keys(_);
    if (n.sortKeys === !0)
      w.sort();
    else if (typeof n.sortKeys == "function")
      w.sort(n.sortKeys);
    else if (n.sortKeys)
      throw new t("sortKeys must be a boolean or a function");
    for (let C = 0, S = w.length; C < S; C += 1) {
      let O = "";
      (!v || b !== "") && (O += me(n, p));
      const R = w[C];
      let D = _[R];
      if (n.replacer && (D = n.replacer.call(_, R, D)), !y(n, p + 1, R, !0, !0, !0))
        continue;
      const P = n.tag !== null && n.tag !== "?" || n.dump && n.dump.length > 1024;
      P && (n.dump && h === n.dump.charCodeAt(0) ? O += "?" : O += "? "), O += n.dump, P && (O += me(n, p)), y(n, p + 1, D, !0, P) && (n.dump && h === n.dump.charCodeAt(0) ? O += ":" : O += ": ", O += n.dump, b += O);
    }
    n.tag = $, n.dump = b || "{}";
  }
  function u(n, p, _) {
    const v = _ ? n.explicitTypes : n.implicitTypes;
    for (let b = 0, $ = v.length; b < $; b += 1) {
      const w = v[b];
      if ((w.instanceOf || w.predicate) && (!w.instanceOf || typeof p == "object" && p instanceof w.instanceOf) && (!w.predicate || w.predicate(p))) {
        if (_ ? w.multi && w.representName ? n.tag = w.representName(p) : n.tag = w.tag : n.tag = "?", w.represent) {
          const C = n.styleMap[w.tag] || w.defaultStyle;
          let S;
          if (o.call(w.represent) === "[object Function]")
            S = w.represent(p, C);
          else if (s.call(w.represent, C))
            S = w.represent[C](p, C);
          else
            throw new t("!<" + w.tag + '> tag resolver accepts not "' + C + '" style');
          n.dump = S;
        }
        return !0;
      }
    }
    return !1;
  }
  function y(n, p, _, v, b, $, w) {
    n.tag = null, n.dump = _, u(n, _, !1) || u(n, _, !0);
    const C = o.call(n.dump), S = v;
    v && (v = n.flowLevel < 0 || n.flowLevel > p);
    const O = C === "[object Object]" || C === "[object Array]";
    let R, D;
    if (O && (R = n.duplicates.indexOf(_), D = R !== -1), (n.tag !== null && n.tag !== "?" || D || n.indent !== 2 && p > 0) && (b = !1), D && n.usedDuplicates[R])
      n.dump = "*ref_" + R;
    else {
      if (O && D && !n.usedDuplicates[R] && (n.usedDuplicates[R] = !0), C === "[object Object]")
        v && Object.keys(n.dump).length !== 0 ? (e(n, p, n.dump, b), D && (n.dump = "&ref_" + R + n.dump)) : (gi(n, p, n.dump), D && (n.dump = "&ref_" + R + " " + n.dump));
      else if (C === "[object Array]")
        v && n.dump.length !== 0 ? (n.noArrayIndent && !w && p > 0 ? Ve(n, p - 1, n.dump, b) : Ve(n, p, n.dump, b), D && (n.dump = "&ref_" + R + n.dump)) : (Ze(n, p, n.dump), D && (n.dump = "&ref_" + R + " " + n.dump));
      else if (C === "[object String]")
        n.tag !== "?" && hi(n, n.dump, p, $, S);
      else {
        if (C === "[object Undefined]")
          return !1;
        if (n.skipInvalid) return !1;
        throw new t("unacceptable kind of an object to dump " + C);
      }
      if (n.tag !== null && n.tag !== "?") {
        let P = encodeURI(
          n.tag[0] === "!" ? n.tag.slice(1) : n.tag
        ).replace(/!/g, "%21");
        n.tag[0] === "!" ? P = "!" + P : P.slice(0, 18) === "tag:yaml.org,2002:" ? P = "!!" + P.slice(18) : P = "!<" + P + ">", n.dump = P + " " + n.dump;
      }
    }
    return !0;
  }
  function x(n, p) {
    const _ = [], v = [];
    m(n, _, v);
    const b = v.length;
    for (let $ = 0; $ < b; $ += 1)
      p.duplicates.push(_[v[$]]);
    p.usedDuplicates = new Array(b);
  }
  function m(n, p, _) {
    if (n !== null && typeof n == "object") {
      const v = p.indexOf(n);
      if (v !== -1)
        _.indexOf(v) === -1 && _.push(v);
      else if (p.push(n), Array.isArray(n))
        for (let b = 0, $ = n.length; b < $; b += 1)
          m(n[b], p, _);
      else {
        const b = Object.keys(n);
        for (let $ = 0, w = b.length; $ < w; $ += 1)
          m(n[b[$]], p, _);
      }
    }
  }
  function A(n, p) {
    p = p || {};
    const _ = new pi(p);
    _.noRefs || x(n, _);
    let v = n;
    return _.replacer && (v = _.replacer.call({ "": v }, "", v)), y(_, 0, v, !0, !0) ? _.dump + `
` : "";
  }
  return Ui.dump = A, Ui;
}
var Lt;
function Zn() {
  if (Lt) return z;
  Lt = 1;
  const i = Gn(), t = Wn();
  function r(o, s) {
    return function() {
      throw new Error("Function yaml." + o + " is removed in js-yaml 4. Use yaml." + s + " instead, which is now safe by default.");
    };
  }
  return z.Type = K(), z.Schema = Gt(), z.FAILSAFE_SCHEMA = Qt(), z.JSON_SCHEMA = rn(), z.CORE_SCHEMA = on(), z.DEFAULT_SCHEMA = Vi(), z.load = i.load, z.loadAll = i.loadAll, z.dump = t.dump, z.YAMLException = Pe(), z.types = {
    binary: an(),
    float: nn(),
    map: Vt(),
    null: Xt(),
    pairs: un(),
    set: dn(),
    timestamp: sn(),
    bool: en(),
    int: tn(),
    merge: ln(),
    omap: cn(),
    seq: Zt(),
    str: Wt()
  }, z.safeLoad = r("safeLoad", "load"), z.safeLoadAll = r("safeLoadAll", "loadAll"), z.safeDump = r("safeDump", "dump"), z;
}
var Vn = Zn();
const Qn = /* @__PURE__ */ jn(Vn), {
  Type: wr,
  Schema: _r,
  FAILSAFE_SCHEMA: $r,
  JSON_SCHEMA: pn,
  CORE_SCHEMA: Ar,
  DEFAULT_SCHEMA: kr,
  load: Xn,
  loadAll: Sr,
  dump: er,
  YAMLException: Cr,
  types: Er,
  safeLoad: Tr,
  safeLoadAll: Or,
  safeDump: Mr
} = Qn, ce = (i) => er(i, { schema: pn, noRefs: !0, lineWidth: -1 });
function Te(i, t = !1) {
  const r = i.trim() ? Xn(i, { schema: pn }) : [], s = (Array.isArray(r) ? r : [r]).map((l) => {
    if (t && typeof l == "string" && /{{|{%/.test(l))
      return { condition: "template", value_template: l };
    if (!l || typeof l != "object" || Array.isArray(l))
      throw new ie(t ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions.");
    return l;
  });
  try {
    JSON.stringify(s, (l, a) => {
      if (typeof a == "number" && !Number.isFinite(a)) throw new TypeError();
      return a;
    });
  } catch {
    throw new ie("Remove circular references and non-finite numbers from the YAML.");
  }
  return s;
}
class ie extends Error {
}
function hn(i, t = 0) {
  if (i instanceof Error) return i.message;
  if (typeof i == "string") return i;
  if (i && typeof i == "object" && t < 3) {
    const r = i, o = hn(r.message ?? r.error ?? r.reason, t + 1), s = typeof r.code == "string" ? r.code : "";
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
  const t = hn(i) || "No details were returned.", r = t.toLowerCase();
  let o = "Home Assistant couldn’t save this deferred action.";
  return /revision/.test(r) ? o = "This action changed elsewhere. Close the editor, reopen it, and try again." : /permission|unauthorized|admin/.test(r) ? o = "You need administrator access to manage deferred actions." : /job_key|same key/.test(r) ? o = "Check that the job key is available." : /valid_until/.test(r) ? o = "‘Don’t run after’ must be later than the scheduled time." : /invalid_time|execution time|execute_at/.test(r) ? o = "Check the scheduled time and time zone." : /storage|disk/.test(r) ? o = "Home Assistant couldn’t confirm the save. Check storage before trying again." : /condition/.test(r) ? o = "One or more conditions are incomplete or invalid." : /sequence|action/.test(r) && (o = "The action sequence is incomplete or invalid."), { message: o, details: t };
}, tr = (i) => {
  if (i instanceof ie) return { message: i.message };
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
const ti = /* @__PURE__ */ new WeakMap();
function or(i) {
  return ti.has(i) || ti.set(i, structuredClone(i)), ti.get(i);
}
function sr(i) {
  const t = structuredClone(i);
  return i && ti.set(t, i), t;
}
function Xe(i, t, r, o, s) {
  return E`<ha-selector
    .hass=${i} .narrow=${s} .selector=${nr[t]} .name=${t} .value=${or(r)}
    @value-changed=${(l) => {
    l.stopPropagation(), o(sr(l.detail.value));
  }}
  ></ha-selector>`;
}
const lr = (i) => i ? Array.isArray(i) ? i : [i] : [];
function Nt(i, t, r) {
  const o = [
    ["entity_id", "Entities", Object.entries(i.states ?? {}).map(([s, l]) => [s, l.attributes.friendly_name ?? s])],
    ["device_id", "Devices", Object.entries(i.devices ?? {}).map(([s, l]) => [s, l.name_by_user ?? l.name ?? s])],
    ["area_id", "Areas", Object.entries(i.areas ?? {}).map(([s, l]) => [s, l.name])]
  ];
  return E`<div class="fallback-target">${o.map(([s, l, a]) => {
    const h = lr(t[s]), g = new Map(h.map((c) => [c, c]));
    for (const [c, d] of a) c && d && g.set(c, d);
    return g.size ? E`<label>${l}<select multiple @change=${(c) => {
      const d = Array.from(c.currentTarget.selectedOptions, (k) => k.value), f = { ...t };
      d.length ? f[s] = d : delete f[s], r(f);
    }}>${Array.from(g, ([c, d]) => E`<option value=${c} .selected=${h.includes(c)}>${d} (${c})</option>`)}</select></label>` : M;
  })}</div>`;
}
function qi(i, t = Date.now()) {
  const r = Math.round((new Date(i).getTime() - t) / 1e3), o = Math.abs(r), [s, l] = o >= 86400 ? [Math.round(o / 86400), "day"] : o >= 3600 ? [Math.round(o / 3600), "hour"] : o >= 60 ? [Math.round(o / 60), "minute"] : [o, "second"];
  return `${r < 0 ? "overdue by" : "in"} ${s} ${l}${s === 1 ? "" : "s"}`;
}
const ue = (i, t) => new Intl.DateTimeFormat(void 0, {
  dateStyle: "medium",
  timeStyle: "short",
  ...t ? { timeZone: t } : {}
}).format(new Date(i)), Dt = (i, t) => {
  const r = new Intl.DateTimeFormat("en-CA", { timeZone: t, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(i), o = (s) => r.find((l) => l.type === s)?.value ?? "";
  return `${o("year")}-${o("month")}-${o("day")}`;
}, ar = (i, t = /* @__PURE__ */ new Date(), r = "UTC") => {
  const o = [...i].sort((f, k) => f.execute_at.localeCompare(k.execute_at)), s = Dt(t, r), [l, a, h] = s.split("-").map(Number), g = new Date(Date.UTC(l, a - 1, h + 1)).toISOString().slice(0, 10);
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
      const Y = Dt(k, r);
      I = Y === s ? "Later today" : Y === g ? "Tomorrow" : "Later";
    }
    d.set(I, [...d.get(I) ?? [], f]);
  }
  return ["Paused", "Overdue", "Next", "Later today", "Tomorrow", "Later"].flatMap((f) => d.has(f) ? [{ label: f, jobs: d.get(f) }] : []);
}, cr = (i, t) => {
  const r = t.trim().toLocaleLowerCase();
  return r ? [i.name, i.description, i.job_key, ...i.tags, ...i.target_entities, ...i.explicit_target_entities].filter(Boolean).some((o) => String(o).toLocaleLowerCase().includes(r)) : !0;
}, Ft = (i) => i.status === "completed" ? "Completed successfully" : i.status === "cancelled" ? /replac/i.test(i.terminal_reason ?? "") ? "Replaced by another scheduled action" : "Cancelled before it ran" : i.status === "missed" ? "Missed while Home Assistant was unavailable" : i.status === "skipped" ? /condition/i.test(i.terminal_reason ?? "") ? "Skipped because conditions were not met" : "Skipped by its overdue policy" : i.status === "expired" ? "Expired after its ‘don’t run after’ time" : i.status === "failed" ? /interrupt|restart|shutdown/i.test(`${i.terminal_reason ?? ""} ${i.last_error ?? ""}`) ? "Interrupted while running" : "Failed while running" : i.status, Pt = (i) => typeof i.action == "string" || typeof i.service == "string" ? "service call" : i.if ? "If / Then" : i.choose ? "Choose" : i.repeat ? "Repeat" : i.parallel ? "Parallel" : i.delay !== void 0 ? "Delay" : i.wait_template ? "Wait for template" : "advanced action", ur = (i) => {
  if (!i.length) return "No actions configured";
  if (i.length === 1) {
    const r = i[0], o = r.action ?? r.service;
    return typeof o == "string" ? `Run ${o}` : `Run ${Pt(r)} block`;
  }
  const t = i.map(Pt);
  return `Run ${i.length} steps (${t.slice(0, 3).join(", ")}${t.length > 3 ? ", …" : ""}) in order`;
}, Hi = (i) => {
  const t = i.runFor ? `Run ${i.runFor.start}, then ${i.runFor.end} after ${i.runFor.duration}` : ur(i.sequence), r = i.hasConditions ? ` Conditions are checked at run time; if unmet, ${i.conditionFailure === "fail" ? "the job fails" : i.conditionFailure === "cancel" ? "the job is cancelled" : "this run is skipped"}.` : "", o = `${i.overdue ? ` ${i.overdue}.` : ""}${i.validUntil ? ` It will not run after ${i.validUntil}.` : ""}`;
  return `${i.when}: ${t}.${r}${o}`;
}, dr = [5, 15, 30, 60], Yi = (i) => i?.explicit_target_entities ?? [], de = (i) => ["completed", "cancelled", "missed", "skipped", "expired"].includes(i), Ut = (i) => {
  const t = i.overdue_policy ? "job override" : "inherited";
  return i.effective_overdue_policy === "execute_within_grace" ? `Run only if less than ${i.effective_overdue_grace_minutes} minutes late (${t})` : `${i.effective_overdue_policy === "execute" ? "Run when Home Assistant comes back" : "Don’t run"} (${t})`;
}, pr = (i) => new Intl.DateTimeFormat("en-GB", {
  timeZone: i,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
}), Bi = (i, t) => {
  const r = pr(t).formatToParts(i), o = (s) => Number(r.find((l) => l.type === s)?.value);
  return { year: o("year"), month: o("month"), day: o("day"), hour: o("hour"), minute: o("minute"), second: o("second") };
}, hr = (i) => {
  const t = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(i);
  if (!t) throw new RangeError("Invalid local date/time");
  const r = { year: Number(t[1]), month: Number(t[2]), day: Number(t[3]), hour: Number(t[4]), minute: Number(t[5]), second: Number(t[6] ?? 0) }, o = new Date(Date.UTC(r.year, r.month - 1, r.day, r.hour, r.minute, r.second));
  if (o.getUTCFullYear() !== r.year || o.getUTCMonth() + 1 !== r.month || o.getUTCDate() !== r.day || o.getUTCHours() !== r.hour || o.getUTCMinutes() !== r.minute || o.getUTCSeconds() !== r.second) throw new RangeError("Invalid local date/time");
  return r;
}, fr = (i, t) => i.year === t.year && i.month === t.month && i.day === t.day && i.hour === t.hour && i.minute === t.minute && i.second === t.second, qt = (i) => Date.UTC(i.year, i.month - 1, i.day, i.hour, i.minute, i.second), ei = (i) => String(i).padStart(2, "0"), mr = 3600 * 1e3, gr = (i, t) => {
  const r = qt(i), o = /* @__PURE__ */ new Set();
  for (let s = -48; s <= 48; s += 6) {
    const l = r + s * mr;
    o.add(qt(Bi(new Date(l), t)) - l);
  }
  return [...new Set([...o].map((s) => r - s).filter((s) => fr(Bi(new Date(s), t), i)))].sort((s, l) => s - l);
}, Oe = (i, t) => {
  const r = new Date(i);
  if (Number.isNaN(r.getTime())) throw new RangeError("Invalid timestamp");
  const o = Bi(r, t);
  return `${o.year}-${ei(o.month)}-${ei(o.day)}T${ei(o.hour)}:${ei(o.minute)}`;
}, Ht = (i, t) => {
  const r = gr(hr(i), t);
  if (!r.length) throw new RangeError("This wall-clock time does not exist in the selected timezone");
  if (r.length > 1) throw new RangeError("This wall-clock time occurs twice because the clocks change; use an explicit-offset API timestamp to choose the intended occurrence");
  return new Date(r[0]).toISOString();
};
var yr = Object.defineProperty, vr = Object.getOwnPropertyDescriptor, N = (i, t, r, o) => {
  for (var s = o > 1 ? void 0 : o ? vr(t, r) : t, l = i.length - 1, a; l >= 0; l--)
    (a = i[l]) && (s = (o ? a(t, r, s) : a(s)) || s);
  return o && s && yr(t, r, s), s;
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
    super(...arguments), this.jobs = [], this.summary = { pending: 0, paused: 0, failed: 0 }, this.tab = "Pending", this.creationKind = "later", this.scheduleMode = "delay", this.narrow = !1, this.visualActions = [], this.resolutionEntities = [], this.actionYaml = "", this.conditionMode = "visual", this.visualConditions = [], this.conditionsYaml = "", this.conditionFailure = "skip", this.overduePolicy = "", this.overdueGraceMinutes = "", this.validUntil = "", this.editTime = "", this.runForTarget = {}, this.runForStart = "light.turn_on", this.runForEnd = "light.turn_off", this.jobKey = "", this.previewDelay = 20, this.previewUnit = "minutes", this.busy = !1, this.search = "", this.tagFilter = "", this.connectionGeneration = 0, this.refreshing = !1, this.bufferedPush = [];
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
    ["editor", "creationKind", "conditionMode", "nativeReady"].some((t) => i.has(t)) && (window.clearTimeout(this.editorTimer), !(!this.editor || !this.nativeReady) && (this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const t = this.renderRoot.querySelectorAll("ha-selector");
      Array.from(t).some((r) => !customElements.get("ha-selector-" + r.name)) && (this.editor.mode === "visual" && this.switchActionMode(), this.conditionMode === "visual" && this.switchConditionMode(), this.nativeReady = !1);
    }, 1e4)));
  }
  async initialize(i) {
    if (!(!this.isConnected || this.unsubscribe)) {
      try {
        const t = await Kn(this.hass, (r) => this.handlePush(r));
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
        const i = await qn(this.hass);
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
      const t = this.jobs.findIndex((r) => r.id === i.job?.id);
      this.jobs = t < 0 ? [...this.jobs, i.job] : this.jobs.map((r) => r.id === i.job?.id ? i.job : r), this.selected?.id === i.job.id && (this.selected = i.job);
    }
    this.recalculate();
  }
  recalculate() {
    const i = this.jobs.filter((t) => t.status === "pending").sort((t, r) => t.execute_at.localeCompare(r.execute_at));
    this.summary = {
      pending: i.length,
      paused: this.jobs.filter((t) => t.status === "paused").length,
      failed: this.jobs.filter((t) => t.status === "failed").length,
      next_job_name: i[0]?.name,
      next_execution_local: i[0]?.execute_at_local
    };
  }
  visibleJobs() {
    return this.jobs.filter((i) => this.tab === "All" || this.tab === "Pending" && ["pending", "executing"].includes(i.status) || this.tab === "Paused" && i.status === "paused" || this.tab === "Failed" && i.status === "failed" || this.tab === "History" && de(i.status)).filter((i) => cr(i, this.search)).filter((i) => !this.tagFilter || i.tags.includes(this.tagFilter)).sort((i, t) => i.execute_at.localeCompare(t.execute_at));
  }
  get timeZone() {
    return this.hass?.config?.time_zone ?? "UTC";
  }
  async operate(i, t, r = {}) {
    if (this.menuJobId = void 0, ["cancel", "delete", "execute_now"].includes(i)) {
      this.confirmAction = { operation: i, job: t };
      return;
    }
    await this.performOperation(i, t, r);
  }
  async performOperation(i, t, r = {}) {
    this.busy = !0, this.error = void 0, this.errorDetails = void 0;
    try {
      await zn(this.hass, i, t.id, { ...r, expected_revision: t.revision }), i === "delete" && (this.selected = void 0);
    } catch (o) {
      this.setError(o);
    } finally {
      this.busy = !1;
    }
  }
  setError(i) {
    const t = tr(i);
    this.error = t.message, this.errorDetails = t.details;
  }
  openEditor(i) {
    const t = i?.sequence ?? [];
    this.visualActions = structuredClone(t), this.actionYaml = ce(t), this.visualConditions = structuredClone(i?.conditions ?? []), this.conditionMode = this.nativeReady === !1 ? "yaml" : "visual", this.conditionsYaml = i?.conditions.length ? ce(i.conditions) : "", this.runForTarget = {}, this.runForStart = this.hass.services?.light?.turn_on ? "light.turn_on" : "switch.turn_on", this.runForEnd = Yt[this.runForStart] ?? "", this.resolutionEntities = [...Yi(i)], this.conditionFailure = i?.condition_failure ?? "skip", this.overduePolicy = i?.overdue_policy ?? "", this.overdueGraceMinutes = i?.overdue_grace ? String(i.effective_overdue_grace_minutes) : "", this.validUntil = i?.valid_until ? Oe(i.valid_until, this.timeZone) : "", this.editTime = i ? Oe(i.execute_at, this.timeZone) : "", this.scheduleMode = i ? "absolute" : "delay", this.creationKind = "later", this.jobKey = i?.job_key ?? "", this.previewDelay = 20, this.previewUnit = "minutes", this.editor = { job: i, mode: this.nativeReady === !1 ? "yaml" : "visual" }, this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0;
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
    return this.menuJobId !== i.id ? M : E`<div class="menu" @click=${(t) => t.stopPropagation()}>
      <button @click=${() => {
      this.selected = i, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:information-outline"></ha-icon>View details</button>
      ${["pending", "paused"].includes(i.status) ? E`
        <button @click=${() => this.openEditor(i)}><ha-icon icon="mdi:pencil-outline"></ha-icon>Edit</button>
        <button @click=${() => {
      this.quickDialog = { job: i, kind: "reschedule" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:calendar-clock"></ha-icon>Reschedule</button>
        ${i.status === "pending" ? E`<button @click=${() => {
      this.quickDialog = { job: i, kind: "snooze" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:timer-plus-outline"></ha-icon>Snooze</button>` : E`<button @click=${() => {
      this.quickDialog = { job: i, kind: "extend" }, this.menuJobId = void 0;
    }}><ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend</button>`}` : M}
      ${["pending", "paused", "failed", "missed"].includes(i.status) ? E`<button @click=${() => this.operate("execute_now", i)}><ha-icon icon="mdi:play"></ha-icon>Run now</button>` : M}
      <button @click=${() => {
      this.quickDialog = { job: i, kind: "duplicate" }, this.menuJobId = void 0;
    }}><ha-icon icon=${de(i.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon>${de(i.status) ? "Schedule again" : "Duplicate"}</button>
      ${["pending", "paused"].includes(i.status) ? E`<button class="warning" @click=${() => this.operate("cancel", i)}><ha-icon icon="mdi:cancel"></ha-icon>Cancel</button>` : M}
      ${i.status !== "executing" ? E`<button class="danger" @click=${() => this.operate("delete", i)}><ha-icon icon="mdi:delete-outline"></ha-icon>Delete</button>` : M}
    </div>`;
  }
  renderJob(i) {
    const t = this.primaryOperation(i);
    return E`<article class="job" @click=${() => {
      this.selected = i;
    }}>
      <div class="job-icon"><ha-icon icon=${i.status === "failed" ? "mdi:alert-circle-outline" : "mdi:clock-outline"}></ha-icon></div>
      <div class="job-body">
        <div class="job-head"><h3>${i.name}</h3>${i.status !== "pending" ? E`<span class="status ${i.status}">${i.status}</span>` : M}</div>
        <div class="time">${ue(i.execute_at, this.timeZone)} · ${qi(i.execute_at)}</div>
        <p>${i.action_summary}</p>
        ${de(i.status) || i.status === "failed" ? E`<p class="compact outcome">${Ft(i)}</p>` : i.terminal_reason ? E`<p class="compact">${i.terminal_reason}</p>` : M}
        ${i.last_error ? E`<div class="error compact">${i.last_error}</div>` : M}
      </div>
      <div class="row-actions" @click=${(r) => r.stopPropagation()}>
        ${t ? E`<button class="quiet" @click=${() => t.operation === "duplicate" ? this.quickDialog = { job: i, kind: "duplicate" } : this.operate(t.operation, i)}><ha-icon icon=${t.icon}></ha-icon>${t.label}</button>` : M}
        <div class="menu-wrap"><button class="icon" title="More actions" @click=${() => {
      this.menuJobId = this.menuJobId === i.id ? void 0 : i.id;
    }}><ha-icon icon="mdi:dots-vertical"></ha-icon></button>${this.renderMenu(i)}</div>
      </div>
    </article>`;
  }
  renderDetails(i) {
    return E`<div class="overlay" @click=${() => {
      this.selected = void 0;
    }}><section class="dialog wide" @click=${(t) => t.stopPropagation()}>
      <header><div><h2>${i.name}</h2><span class="status ${i.status}">${i.status}</span></div><button class="icon" title="Close" @click=${() => {
      this.selected = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      <section class="detail-summary"><div><span>Scheduled</span><strong>${ue(i.execute_at, this.timeZone)}</strong><small>${qi(i.execute_at)}</small></div><div><span>Outcome / action</span><strong>${de(i.status) || i.status === "failed" ? Ft(i) : i.action_summary}</strong></div></section>
      ${!this.editor && !this.quickDialog && !this.confirmAction ? this.renderError() : M}
      <section class="preview"><ha-icon icon="mdi:eye-outline"></ha-icon><div><strong>What will happen</strong><span>${Hi({ sequence: i.sequence, when: `At ${ue(i.execute_at, this.timeZone)}`, hasConditions: i.has_conditions, conditionFailure: i.condition_failure, overdue: Ut(i), validUntil: i.valid_until ? ue(i.valid_until, this.timeZone) : void 0 })}</span></div></section>
      ${i.description ? E`<p>${i.description}</p>` : M}
      <div class="detail-actions">
        ${["pending", "paused"].includes(i.status) ? E`<button class="primary" @click=${() => this.openEditor(i)}>Edit action</button><button @click=${() => {
      this.quickDialog = { job: i, kind: "reschedule" };
    }}>Change time</button>` : M}
      </div>
      ${i.status === "pending" ? E`<div class="snooze"><span>Snooze</span><div class="chips">${dr.map((t) => E`<button @click=${() => this.operate("snooze", i, { duration: { minutes: t } })}>+${t < 60 ? `${t} min` : "1 hour"}</button>`)}</div><button class="link" @click=${() => {
      this.quickDialog = { job: i, kind: "snooze" };
    }}>Custom</button></div>` : M}
      <details><summary>Additional information</summary><dl>
        ${Object.entries({
      "Job ID": i.id,
      Status: i.status,
      "Scheduled UTC": i.execute_at,
      "Don’t run after": i.valid_until ? `${ue(i.valid_until, this.timeZone)} (${i.valid_until})` : "—",
      Conditions: i.has_conditions ? `Yes — ${i.condition_failure === "skip" ? "skip this run" : i.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met` : "None",
      "Overdue behavior": Ut(i),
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
    }).map(([t, r]) => E`<dt>${t}</dt><dd>${r}</dd>`)}
      </dl></details>
      <details><summary>Action sequence YAML</summary><pre>${ce(i.sequence)}</pre></details>
      ${i.has_conditions ? E`<details><summary>Execution conditions YAML</summary><pre>${ce(i.conditions)}</pre></details>` : M}
      <details><summary>Attribution and diagnostics</summary><pre>${JSON.stringify(i.attribution, null, 2)}</pre>${Object.keys(i.linkage).length ? E`<pre>${JSON.stringify(i.linkage, null, 2)}</pre>` : M}</details>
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
    return E`<div class="overlay"><form class="dialog editor-dialog" @submit=${(r) => this.saveEditor(r)}>
      <header class="editor-header"><h2>${i ? "Edit deferred action" : t ? "Run something for a while" : "Do something later"}</h2><button type="button" class="icon" title="Close" @click=${() => {
      this.editor = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button>${this.renderError()}</header>
      <div class="editor-body">
        ${this.nativeReady === !1 ? E`<p role="status">Home Assistant’s editors are unavailable. Use YAML or select targets below.</p>` : M}
        ${i ? M : E`<div class="segmented creation-kind"><button type="button" class=${this.creationKind === "later" ? "active" : ""} @click=${() => {
      this.creationKind = "later";
    }}>Do something later</button><button type="button" class=${t ? "active" : ""} @click=${() => {
      this.creationKind = "run_for";
    }}>Run something for a while</button></div>`}
        <label class="editor-name">Name<input name="name" required .value=${i?.name ?? ""} placeholder="Turn off office heater"></label>
        ${t ? this.renderRunForFields() : E`
          ${this.renderScheduleFields()}
          <section class="editor-section action-editor"><div class="section-head"><div><h3>Actions</h3><small>What should Home Assistant do?</small></div><div class="section-tools"><span class="section-status">${this.editorActionStatus()}</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchActionMode()}>${this.editor?.mode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div></div>
            ${this.editor?.mode === "visual" ? this.nativeReady ? Xe(
      this.hass,
      "action",
      this.visualActions,
      (r) => {
        (!r || Array.isArray(r)) && (this.visualActions = r ?? []);
      },
      this.narrow
    ) : E`<p role="status">Loading Home Assistant editors…</p>` : E`<label>Action sequence YAML<textarea class="yaml" name="yaml" .value=${this.actionYaml} @input=${(r) => {
      this.actionYaml = r.currentTarget.value;
    }}></textarea><small>Enter a single action or a list of actions. Unknown fields are kept when switching views.</small></label>`}
            ${this.nativeReady === !1 ? this.renderFallbackTargets() : M}
          </section>
          ${this.renderNormalOptions(i)}
        `}
        <details class="editor-disclosure advanced developer-options"><summary><span class="disclosure-copy"><strong>Developer and automation options</strong><small>Job key, tags, and resolution hints</small></span><span class="disclosure-meta"><span class="section-status">Advanced</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
          <label>Job key<input name="job_key" .value=${this.jobKey} @input=${(r) => {
      this.jobKey = r.currentTarget.value;
    }}><small>Optional stable identifier for automations.</small></label>
          ${!i && this.jobKey.trim() ? E`<label>When another action has this job key<select name="conflict_mode"><option value="keep_all">Keep both actions</option><option value="replace_same_key">Replace the existing action</option><option value="cancel_same_key">Cancel the existing action</option><option value="reject_same_key">Do not create this action</option></select></label>` : M}
          <label>Tags<input name="tags" .value=${i?.tags.join(", ") ?? ""} placeholder="heating, office"><small>Separate tags with commas.</small></label>
          ${t ? M : E`<div class="hints">Resolution entity hints
            ${this.nativeReady ? Xe(
      this.hass,
      "entity",
      this.resolutionEntities,
      (r) => {
        this.resolutionEntities = r ?? [];
      },
      this.narrow
    ) : E`<input aria-label="Resolution entity hints" .value=${this.resolutionEntities.join(", ")}
                @change=${(r) => {
      this.resolutionEntities = r.currentTarget.value.split(",").map((o) => o.trim()).filter(Boolean);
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
    return this.editor?.job ? E`<section class="editor-section schedule-editor">
      <label>Scheduled time (${this.timeZone})<input name="execute_at" type="datetime-local" required
        .value=${this.editTime} @input=${(i) => {
      this.editTime = i.currentTarget.value;
    }}></label>
    </section>` : E`<section class="editor-section schedule-editor"><div class="section-head"><div><h3>When</h3><small>Times use Home Assistant’s time zone (${this.timeZone}).</small></div><span class="section-status">${this.editorScheduleStatus()}</span></div><div class="segmented"><button type="button" class=${this.scheduleMode === "delay" ? "active" : ""} @click=${() => {
      this.scheduleMode = "delay";
    }}>After a delay</button><button type="button" class=${this.scheduleMode === "absolute" ? "active" : ""} @click=${() => {
      this.scheduleMode = "absolute";
    }}>At a date and time</button></div>
      ${this.scheduleMode === "delay" ? E`<div class="delay-row"><input name="delay_value" type="number" min="1" .value=${String(this.previewDelay)} @input=${(i) => {
      this.previewDelay = Number(i.currentTarget.value);
    }}><select name="delay_unit" .value=${this.previewUnit} @change=${(i) => {
      this.previewUnit = i.currentTarget.value;
    }}><option value="minutes">minutes</option><option value="hours">hours</option><option value="days">days</option></select></div><div class="chips">${[5, 15, 30, 60].map((i) => E`<button type="button" class=${this.previewUnit === "minutes" && this.previewDelay === i ? "active" : ""} @click=${() => {
      this.previewDelay = i, this.previewUnit = "minutes";
    }}>${i < 60 ? `${i} min` : "1 hour"}</button>`)}</div>` : E`<div class="two"><label>Date<input name="date" type="date" required></label><label>Time<input name="time" type="time" required></label></div>`}
    </section>`;
  }
  renderRunForFields() {
    return E`<section class="editor-section run-for-editor"><div class="section-head"><div><h3>Run for</h3><small>Start something now, then automatically stop or reverse it later.</small></div><span class="section-status">${this.previewDelay} ${this.previewUnit}</span></div>
      <label>Description<textarea name="description"></textarea></label>
      <div class="run-target"><h4>Target</h4>
        ${this.nativeReady ? Xe(this.hass, "target", this.runForTarget, (i) => {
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
    return !t || !(t.action || t.service) || t.entity_id || t.data && typeof t.data == "object" && "entity_id" in t.data || t.target && (typeof t.target != "object" || Array.isArray(t.target)) ? M : E`<details><summary>Choose action targets</summary>
      ${Nt(
      this.hass,
      t.target ?? {},
      (r) => {
        this.actionYaml = ce([{ ...t, target: r }]);
      }
    )}
    </details>`;
  }
  renderService(i, t, r) {
    const o = Object.entries(this.hass.services ?? {}).flatMap(([s, l]) => Object.keys(l).map((a) => `${s}.${a}`)).sort();
    return t && !o.includes(t) && o.unshift(t), E`<label>${i}<select aria-label=${i} required
      @change=${(s) => r(s.currentTarget.value)}>
      <option value="" .selected=${!t}>Choose an action</option>
      ${o.map((s) => E`<option value=${s} .selected=${s === t}>${s}</option>`)}
    </select></label>`;
  }
  renderNormalOptions(i) {
    const t = this.editorConditionCount(), r = t === void 0 ? "Check YAML" : t === 0 ? "None" : `${t} ${t === 1 ? "condition" : "conditions"}`, o = t === void 0 || t > 0, s = !!(i?.description || this.validUntil || this.overduePolicy);
    return E`
      <details class="editor-disclosure conditions-editor"><summary><span class="disclosure-copy"><strong>Conditions</strong><small>Only run this action when specific conditions are true.</small></span><span class="disclosure-meta"><span class="section-status">${r}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <div class="section-head"><span class="hint">Conditions are checked when the action is due.</span><button type="button" class="link editor-mode-toggle" ?disabled=${!this.nativeReady} @click=${() => this.switchConditionMode()}>${this.conditionMode === "visual" ? "Edit in YAML" : "Use visual editor"}</button></div>
        ${this.conditionMode === "visual" ? this.nativeReady ? Xe(
      this.hass,
      "condition",
      this.visualConditions,
      (l) => {
        (!l || Array.isArray(l)) && (this.visualConditions = l ?? []);
      },
      this.narrow
    ) : E`<p role="status">Loading Home Assistant editors…</p>` : E`<label>Conditions YAML<textarea class="yaml small-yaml" .value=${this.conditionsYaml} @input=${(l) => {
      this.conditionsYaml = l.currentTarget.value;
    }}></textarea><small>Existing and advanced Home Assistant conditions are preserved here.</small></label>`}
        ${o ? E`<label>If the conditions aren’t met<select name="condition_failure" .value=${this.conditionFailure} @change=${(l) => {
      this.conditionFailure = l.currentTarget.value;
    }}><option value="skip">Skip this run and keep it in history</option><option value="cancel">Cancel the action</option><option value="fail">Mark the action as failed</option></select></label>` : M}
      </div></details>
      <details class="editor-disclosure more-options"><summary><span class="disclosure-copy"><strong>More options</strong><small>Description, expiry, and offline behaviour</small></span><span class="disclosure-meta"><span class="section-status">${s ? "Configured" : "Optional"}</span><ha-icon icon="mdi:chevron-down"></ha-icon></span></summary><div class="disclosure-body">
        <label>Description<textarea name="description" .value=${i?.description ?? ""}></textarea></label>
        <label>Don’t run after<input name="valid_until" type="datetime-local" .value=${this.validUntil} @input=${(l) => {
      this.validUntil = l.currentTarget.value;
    }}><small>The action will never begin at or after this cutoff.</small></label>
        <label>If Home Assistant was offline when this was due<select name="overdue_policy" .value=${this.overduePolicy} @change=${(l) => {
      this.overduePolicy = l.currentTarget.value;
    }}><option value="">Use the integration default</option><option value="execute">Run it when Home Assistant comes back</option><option value="execute_within_grace">Run it only if it is less than the grace period late</option><option value="skip">Don’t run it</option></select></label>
        ${this.overduePolicy === "execute_within_grace" ? E`<label>Grace period (minutes)<input name="overdue_grace_minutes" type="number" min="0" .value=${this.overdueGraceMinutes} @input=${(l) => {
      this.overdueGraceMinutes = l.currentTarget.value;
    }} placeholder="Use integration default"><small>How late the action may be and still run.</small></label>` : E`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes}>`}
      </div></details>`;
  }
  async saveEditor(i) {
    i.preventDefault(), this.error = void 0, this.errorDetails = void 0;
    const t = this.editor?.job, r = i.currentTarget, o = new FormData(r);
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const d = Number(o.get("delay_value")), f = String(o.get("delay_unit"));
        if (!Number.isFinite(d) || d <= 0) throw new ie("Duration must be greater than zero");
        if (!this.runForStart || !this.runForEnd || !Object.values(this.runForTarget).some((k) => k?.length)) throw new ie("Choose a target, start action, and end action");
        this.busy = !0, await Yn(this.hass, {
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
      if (!s.length) throw new ie("Add at least one action.");
      const l = this.conditionMode === "visual" ? this.visualConditions : Te(this.conditionsYaml, !0), a = String(o.get("overdue_grace_minutes") ?? ""), h = t?.overdue_grace ? String(t.effective_overdue_grace_minutes) : "", g = t?.valid_until && this.validUntil === Oe(t.valid_until, this.timeZone) ? t.valid_until : this.validUntil ? this.localWallTimeToIso(this.validUntil) : null, c = {
        name: String(o.get("name")).trim(),
        description: String(o.get("description") ?? "") || null,
        job_key: this.jobKey.trim() || null,
        tags: String(o.get("tags") ?? "").split(",").map((d) => d.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence: s,
        conditions: l,
        condition_failure: this.conditionFailure,
        overdue_policy: this.overduePolicy || null,
        overdue_grace: a === h ? t?.overdue_grace ?? null : a ? { minutes: Number(a) } : null,
        valid_until: g
      };
      if (this.busy = !0, t) {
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
          if (!Number.isFinite(f) || f <= 0) throw new ie("Delay must be greater than zero");
          d = { delay: { [k]: f } };
        }
        await Hn(this.hass, { ...c, ...d, conflict_mode: String(o.get("conflict_mode") ?? "keep_all") });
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
        this.editor.mode === "visual" ? (this.actionYaml = ce(this.visualActions), this.editor = { ...this.editor, mode: "yaml" }) : (this.visualActions = Te(this.actionYaml), this.editor = { ...this.editor, mode: "visual" });
      } catch (i) {
        this.setError(i);
      }
  }
  switchConditionMode() {
    try {
      this.conditionMode === "visual" ? (this.conditionsYaml = ce(this.visualConditions), this.conditionMode = "yaml") : (this.visualConditions = Te(this.conditionsYaml, !0), this.conditionMode = "visual");
    } catch (i) {
      this.setError(i);
    }
  }
  actionLabel(i, t) {
    const r = i.split(".").pop()?.replaceAll("_", " ") ?? "Run action", o = t.entity_id ?? t.device_id ?? t.area_id ?? t.floor_id ?? t.label_id, l = (Array.isArray(o) ? o[0] : o)?.split(".").pop()?.replaceAll("_", " ");
    return `${r.charAt(0).toUpperCase()}${r.slice(1)}${l ? ` ${l}` : ""}`;
  }
  editorPreview(i) {
    const t = this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !i) return Hi({ sequence: [], when: "Now", runFor: { start: this.runForStart, end: this.runForEnd, duration: `${this.previewDelay} ${this.previewUnit}` } });
    if (!t) return "Preview unavailable until the action YAML is a valid list.";
    const r = this.conditionMode === "visual" ? this.visualConditions : this.previewYamlList(this.conditionsYaml, !0);
    return r ? Hi({
      sequence: t,
      when: i ? `Scheduled for ${this.editTime.replace("T", " ")} (${this.timeZone})` : this.scheduleMode === "delay" ? `In ${this.previewDelay} ${this.previewUnit}` : "At the selected date and time",
      hasConditions: r.length > 0,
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
      throw (t instanceof Error ? t.message : "").includes("twice") ? new ie(`This time occurs twice in ${this.timeZone}. Choose another time or use an action with an explicit UTC offset.`) : new ie(`Choose a valid date and time in the Home Assistant time zone (${this.timeZone}).`);
    }
  }
  previewValidUntil() {
    try {
      return ue(Ht(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return;
    }
  }
  renderQuickDialog() {
    const i = this.quickDialog;
    if (!i) return M;
    const [t, r] = Oe(i.job.execute_at, this.timeZone).split("T"), o = { reschedule: "Reschedule action", extend: "Change remaining time", snooze: "Snooze action", duplicate: de(i.job.status) ? "Schedule action again" : "Duplicate action" };
    return E`<div class="overlay"><form class="dialog small" @submit=${(s) => this.submitQuickDialog(s)}><header><h2>${o[i.kind]}</h2><button type="button" class="icon" @click=${() => {
      this.quickDialog = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      ${this.renderError()}
      ${i.kind === "reschedule" ? E`<small>${this.timeZone}</small><div class="two"><label>Date<input name="date" type="date" .value=${t} required></label><label>Time<input name="time" type="time" .value=${r} required></label></div>` : E`<label>${i.kind === "extend" ? "Minutes to add (negative reduces time)" : i.kind === "snooze" ? "Minutes to snooze" : "Run the copy in how many minutes?"}<input name="minutes" type="number" min=${i.kind === "extend" ? M : "1"} .value=${i.kind === "extend" ? "15" : "20"} required></label>`}
      <footer><button type="button" @click=${() => {
      this.quickDialog = void 0;
    }}>Cancel</button><button class="primary">${i.kind === "duplicate" ? de(i.job.status) ? "Schedule again" : "Duplicate" : "Apply"}</button></footer></form></div>`;
  }
  async submitQuickDialog(i) {
    i.preventDefault();
    const t = this.quickDialog;
    if (!t) return;
    this.error = void 0, this.errorDetails = void 0;
    const r = new FormData(i.currentTarget);
    if (t.kind === "reschedule")
      try {
        const o = this.localWallTimeToIso(`${String(r.get("date"))}T${String(r.get("time"))}`);
        await this.operate("reschedule", t.job, { execute_at: o });
      } catch (o) {
        this.setError(o);
        return;
      }
    else {
      const o = Number(r.get("minutes"));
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
    const t = i.operation === "delete", r = i.operation === "cancel", o = t ? "Delete this record permanently?" : r ? "Cancel this deferred action?" : "Run this action now?", s = t ? "This permanently removes the record and its history. This cannot be undone." : r ? "The action will not run, but the cancelled record will remain in history." : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return E`<div class="overlay" @click=${() => {
      this.confirmAction = void 0;
    }}><section class="dialog small confirmation" role="alertdialog" aria-modal="true" @click=${(l) => l.stopPropagation()}>
      <header><h2>${o}</h2><button class="icon" title="Close" @click=${() => {
      this.confirmAction = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button></header>
      ${this.renderError()}
      <p><strong>${i.job.name}</strong></p><p>${s}</p>
      <footer><button @click=${() => {
      this.confirmAction = void 0;
    }}>Keep it</button><button class=${t ? "danger" : r ? "warning" : "primary"} ?disabled=${this.busy} @click=${async () => {
      const l = this.confirmAction;
      this.confirmAction = void 0, l && await this.performOperation(l.operation, l.job);
    }}>${t ? "Delete permanently" : r ? "Cancel action" : "Run now"}</button></footer>
    </section></div>`;
  }
  renderError() {
    return this.error ? E`<div class="banner" role="alert">
      <div>${this.error}${this.errorDetails ? E`<details><summary>Technical details</summary><code>${this.errorDetails}</code></details>` : M}</div>
      <button type="button" class="icon" aria-label="Dismiss error" @click=${() => {
      this.error = void 0, this.errorDetails = void 0;
    }}><ha-icon icon="mdi:close"></ha-icon></button>
    </div>` : M;
  }
  render() {
    const i = this.visibleJobs(), t = i.filter((l) => ["pending", "paused", "executing"].includes(l.status)), r = i.filter((l) => !["pending", "paused", "executing"].includes(l.status)), o = ar(t, /* @__PURE__ */ new Date(), this.timeZone), s = [...new Set(this.jobs.flatMap((l) => l.tags))].sort();
    return E`<ha-card>
      <header class="top"><h1>Deferred Actions</h1><div class="create-actions"><button @click=${() => this.openRunFor()}><ha-icon icon="mdi:timer-play-outline"></ha-icon>Run for a while</button><button class="primary" @click=${() => this.openEditor()}><ha-icon icon="mdi:clock-plus-outline"></ha-icon>Do something later</button></div></header>
      ${!this.editor && !this.quickDialog && !this.selected && !this.confirmAction ? this.renderError() : M}
      <nav>${["Pending", "Paused", "Failed", "History"].map((l) => E`<button class=${this.tab === l ? "active" : ""} @click=${() => {
      this.tab = l;
    }}>${l}<span>${l === "Pending" ? this.summary.pending : l === "Paused" ? this.summary.paused : l === "Failed" ? this.summary.failed : ""}</span></button>`)}<button class=${this.tab === "All" ? "active" : ""} title="All actions" @click=${() => {
      this.tab = "All";
    }}><ha-icon icon="mdi:format-list-bulleted"></ha-icon></button></nav>
      <section class="next"><ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary.next_execution_local ? E`<small>${ue(this.summary.next_execution_local, this.timeZone)} · ${qi(this.summary.next_execution_local)}</small>` : M}</section>
      <section class="queue-tools"><label><ha-icon icon="mdi:magnify"></ha-icon><input type="search" placeholder="Search name, key, tags, or targets" .value=${this.search} @input=${(l) => {
      this.search = l.currentTarget.value;
    }}></label><select aria-label="Filter by tag" .value=${this.tagFilter} @change=${(l) => {
      this.tagFilter = l.currentTarget.value;
    }}><option value="">All tags</option>${s.map((l) => E`<option value=${l}>${l}</option>`)}</select></section>
      <main>${i.length ? E`${o.map((l) => E`<section class="queue-group"><h2>${l.label}<span>${l.jobs.length}</span></h2>${l.jobs.map((a) => this.renderJob(a))}</section>`)}${r.length ? E`<section class="queue-group">${t.length ? E`<h2>${this.tab === "History" ? "History" : "Other"}<span>${r.length}</span></h2>` : M}${r.map((l) => this.renderJob(l))}</section>` : M}` : E`<div class="empty"><ha-icon icon="mdi:calendar-check"></ha-icon><p>No matching ${this.tab.toLowerCase()} deferred actions.</p></div>`}</main>
      ${this.selected ? this.renderDetails(this.selected) : M}${this.editor ? this.renderEditor() : M}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }
};
L.styles = mn`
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
], L.prototype, "busy", 2);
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
