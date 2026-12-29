const gn = "button:enabled,summary,select:enabled,input:enabled:not([type=hidden]),textarea:enabled,[tabindex='0']";
class yn {
  constructor() {
    this.returnTo = /* @__PURE__ */ new WeakMap();
  }
  capture(i) {
    const n = i.activeElement;
    this.source = n?.closest(".menu-wrap")?.querySelector("button.icon") ?? n ?? void 0;
  }
  update(i) {
    const n = Array.from(i.querySelectorAll(".overlay > .dialog")), o = n.at(-1);
    if (this.active === o) return;
    const s = this.active;
    this.active = o;
    for (const l of n) l.inert = l !== o;
    const a = s && this.returnTo.get(s);
    if (s && !s.isConnected && (this.returnTo.delete(s), a?.isConnected && (!o || o.contains(a)))) {
      a.focus({ preventScroll: !0 });
      return;
    }
    o ? (this.source && this.returnTo.set(o, this.source), (o.querySelector("input[name=name], input[name=date], input[name=minutes]") ?? o.querySelector("header button") ?? o).focus({ preventScroll: !0 })) : i.querySelector(".create-actions .primary")?.focus({ preventScroll: !0 });
  }
  handleKey(i, n) {
    const o = this.active;
    if (!o || i.defaultPrevented) return;
    const s = i.composedPath();
    if (s.includes(o)) {
      if (i.key === "Escape") {
        if (s.some(
          (a) => a instanceof Element && a.matches(
            "[role=combobox][aria-expanded=true], [popover]:popover-open, ha-dialog, ha-picker-combo-box"
          )
        ))
          return;
        i.preventDefault(), i.stopPropagation(), n();
      } else if (i.key === "Tab") {
        const a = Array.from(o.querySelectorAll(gn)).filter(
          (m) => m.getClientRects().length > 0 && !m.closest("[inert]")
        ), l = a[0], h = a.at(-1);
        !l || !h ? (i.preventDefault(), o.focus()) : i.shiftKey && s.includes(l) ? (i.preventDefault(), h.focus()) : !i.shiftKey && s.includes(h) && (i.preventDefault(), l.focus());
      }
    }
  }
}
const it = globalThis, Kt = it.ShadowRoot && (it.ShadyCSS === void 0 || it.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, jt = /* @__PURE__ */ Symbol(), ei = /* @__PURE__ */ new WeakMap();
let Ki = class {
  constructor(i, n, o) {
    if (this._$cssResult$ = !0, o !== jt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = i, this.t = n;
  }
  get styleSheet() {
    let i = this.o;
    const n = this.t;
    if (Kt && i === void 0) {
      const o = n !== void 0 && n.length === 1;
      o && (i = ei.get(n)), i === void 0 && ((this.o = i = new CSSStyleSheet()).replaceSync(this.cssText), o && ei.set(n, i));
    }
    return i;
  }
  toString() {
    return this.cssText;
  }
};
const vn = (t) => new Ki(typeof t == "string" ? t : t + "", void 0, jt), bn = (t, ...i) => {
  const n = t.length === 1 ? t[0] : i.reduce((o, s, a) => o + ((l) => {
    if (l._$cssResult$ === !0) return l.cssText;
    if (typeof l == "number") return l;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + l + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + t[a + 1], t[0]);
  return new Ki(n, t, jt);
}, xn = (t, i) => {
  if (Kt) t.adoptedStyleSheets = i.map((n) => n instanceof CSSStyleSheet ? n : n.styleSheet);
  else for (const n of i) {
    const o = document.createElement("style"), s = it.litNonce;
    s !== void 0 && o.setAttribute("nonce", s), o.textContent = n.cssText, t.appendChild(o);
  }
}, ti = Kt ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((i) => {
  let n = "";
  for (const o of i.cssRules) n += o.cssText;
  return vn(n);
})(t) : t;
const { is: wn, defineProperty: _n, getOwnPropertyDescriptor: $n, getOwnPropertyNames: An, getOwnPropertySymbols: kn, getPrototypeOf: Sn } = Object, st = globalThis, ii = st.trustedTypes, Cn = ii ? ii.emptyScript : "", En = st.reactiveElementPolyfillSupport, Me = (t, i) => t, rt = { toAttribute(t, i) {
  switch (i) {
    case Boolean:
      t = t ? Cn : null;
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
} }, Gt = (t, i) => !wn(t, i), ni = { attribute: !0, type: String, converter: rt, reflect: !1, useDefault: !1, hasChanged: Gt };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), st.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let be = class extends HTMLElement {
  static addInitializer(i) {
    this._$Ei(), (this.l ??= []).push(i);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(i, n = ni) {
    if (n.state && (n.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(i) && ((n = Object.create(n)).wrapped = !0), this.elementProperties.set(i, n), !n.noAccessor) {
      const o = /* @__PURE__ */ Symbol(), s = this.getPropertyDescriptor(i, o, n);
      s !== void 0 && _n(this.prototype, i, s);
    }
  }
  static getPropertyDescriptor(i, n, o) {
    const { get: s, set: a } = $n(this.prototype, i) ?? { get() {
      return this[n];
    }, set(l) {
      this[n] = l;
    } };
    return { get: s, set(l) {
      const h = s?.call(this);
      a?.call(this, l), this.requestUpdate(i, h, o);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(i) {
    return this.elementProperties.get(i) ?? ni;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Me("elementProperties"))) return;
    const i = Sn(this);
    i.finalize(), i.l !== void 0 && (this.l = [...i.l]), this.elementProperties = new Map(i.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Me("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Me("properties"))) {
      const n = this.properties, o = [...An(n), ...kn(n)];
      for (const s of o) this.createProperty(s, n[s]);
    }
    const i = this[Symbol.metadata];
    if (i !== null) {
      const n = litPropertyMetadata.get(i);
      if (n !== void 0) for (const [o, s] of n) this.elementProperties.set(o, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [n, o] of this.elementProperties) {
      const s = this._$Eu(n, o);
      s !== void 0 && this._$Eh.set(s, n);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(i) {
    const n = [];
    if (Array.isArray(i)) {
      const o = new Set(i.flat(1 / 0).reverse());
      for (const s of o) n.unshift(ti(s));
    } else i !== void 0 && n.push(ti(i));
    return n;
  }
  static _$Eu(i, n) {
    const o = n.attribute;
    return o === !1 ? void 0 : typeof o == "string" ? o : typeof i == "string" ? i.toLowerCase() : void 0;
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
    for (const o of n.keys()) this.hasOwnProperty(o) && (i.set(o, this[o]), delete this[o]);
    i.size > 0 && (this._$Ep = i);
  }
  createRenderRoot() {
    const i = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return xn(i, this.constructor.elementStyles), i;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((i) => i.hostConnected?.());
  }
  enableUpdating(i) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((i) => i.hostDisconnected?.());
  }
  attributeChangedCallback(i, n, o) {
    this._$AK(i, o);
  }
  _$ET(i, n) {
    const o = this.constructor.elementProperties.get(i), s = this.constructor._$Eu(i, o);
    if (s !== void 0 && o.reflect === !0) {
      const a = (o.converter?.toAttribute !== void 0 ? o.converter : rt).toAttribute(n, o.type);
      this._$Em = i, a == null ? this.removeAttribute(s) : this.setAttribute(s, a), this._$Em = null;
    }
  }
  _$AK(i, n) {
    const o = this.constructor, s = o._$Eh.get(i);
    if (s !== void 0 && this._$Em !== s) {
      const a = o.getPropertyOptions(s), l = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : rt;
      this._$Em = s;
      const h = l.fromAttribute(n, a.type);
      this[s] = h ?? this._$Ej?.get(s) ?? h, this._$Em = null;
    }
  }
  requestUpdate(i, n, o, s = !1, a) {
    if (i !== void 0) {
      const l = this.constructor;
      if (s === !1 && (a = this[i]), o ??= l.getPropertyOptions(i), !((o.hasChanged ?? Gt)(a, n) || o.useDefault && o.reflect && a === this._$Ej?.get(i) && !this.hasAttribute(l._$Eu(i, o)))) return;
      this.C(i, n, o);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(i, n, { useDefault: o, reflect: s, wrapped: a }, l) {
    o && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(i) && (this._$Ej.set(i, l ?? n ?? this[i]), a !== !0 || l !== void 0) || (this._$AL.has(i) || (this.hasUpdated || o || (n = void 0), this._$AL.set(i, n)), s === !0 && this._$Em !== i && (this._$Eq ??= /* @__PURE__ */ new Set()).add(i));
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
      const o = this.constructor.elementProperties;
      if (o.size > 0) for (const [s, a] of o) {
        const { wrapped: l } = a, h = this[s];
        l !== !0 || this._$AL.has(s) || h === void 0 || this.C(s, void 0, a, h);
      }
    }
    let i = !1;
    const n = this._$AL;
    try {
      i = this.shouldUpdate(n), i ? (this.willUpdate(n), this._$EO?.forEach((o) => o.hostUpdate?.()), this.update(n)) : this._$EM();
    } catch (o) {
      throw i = !1, this._$EM(), o;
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
be.elementStyles = [], be.shadowRootOptions = { mode: "open" }, be[Me("elementProperties")] = /* @__PURE__ */ new Map(), be[Me("finalized")] = /* @__PURE__ */ new Map(), En?.({ ReactiveElement: be }), (st.reactiveElementVersions ??= []).push("2.1.2");
const Jt = globalThis, ri = (t) => t, ot = Jt.trustedTypes, oi = ot ? ot.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, ji = "$lit$", ae = `lit$${Math.random().toFixed(9).slice(2)}$`, Gi = "?" + ae, Tn = `<${Gi}>`, pe = document, De = () => pe.createComment(""), Ie = (t) => t === null || typeof t != "object" && typeof t != "function", Wt = Array.isArray, On = (t) => Wt(t) || typeof t?.[Symbol.iterator] == "function", yt = `[ \t
\f\r]`, Te = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, si = /-->/g, ai = />/g, ue = RegExp(`>|${yt}(?:([^\\s"'>=/]+)(${yt}*=${yt}*(?:[^ \t
\f\r"'\`<>=]|("|')|))|$)`, "g"), li = /'/g, ci = /"/g, Ji = /^(?:script|style|textarea|title)$/i, Mn = (t) => (i, ...n) => ({ _$litType$: t, strings: i, values: n }), S = Mn(1), xe = /* @__PURE__ */ Symbol.for("lit-noChange"), O = /* @__PURE__ */ Symbol.for("lit-nothing"), ui = /* @__PURE__ */ new WeakMap(), he = pe.createTreeWalker(pe, 129);
function Wi(t, i) {
  if (!Wt(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return oi !== void 0 ? oi.createHTML(i) : i;
}
const Rn = (t, i) => {
  const n = t.length - 1, o = [];
  let s, a = i === 2 ? "<svg>" : i === 3 ? "<math>" : "", l = Te;
  for (let h = 0; h < n; h++) {
    const m = t[h];
    let c, p, y = -1, k = 0;
    for (; k < m.length && (l.lastIndex = k, p = l.exec(m), p !== null); ) k = l.lastIndex, l === Te ? p[1] === "!--" ? l = si : p[1] !== void 0 ? l = ai : p[2] !== void 0 ? (Ji.test(p[2]) && (s = RegExp("</" + p[2], "g")), l = ue) : p[3] !== void 0 && (l = ue) : l === ue ? p[0] === ">" ? (l = s ?? Te, y = -1) : p[1] === void 0 ? y = -2 : (y = l.lastIndex - p[2].length, c = p[1], l = p[3] === void 0 ? ue : p[3] === '"' ? ci : li) : l === ci || l === li ? l = ue : l === si || l === ai ? l = Te : (l = ue, s = void 0);
    const R = l === ue && t[h + 1].startsWith("/>") ? " " : "";
    a += l === Te ? m + Tn : y >= 0 ? (o.push(c), m.slice(0, y) + ji + m.slice(y) + ae + R) : m + ae + (y === -2 ? h : R);
  }
  return [Wi(t, a + (t[n] || "<?>") + (i === 2 ? "</svg>" : i === 3 ? "</math>" : "")), o];
};
class Le {
  constructor({ strings: i, _$litType$: n }, o) {
    let s;
    this.parts = [];
    let a = 0, l = 0;
    const h = i.length - 1, m = this.parts, [c, p] = Rn(i, n);
    if (this.el = Le.createElement(c, o), he.currentNode = this.el.content, n === 2 || n === 3) {
      const y = this.el.content.firstChild;
      y.replaceWith(...y.childNodes);
    }
    for (; (s = he.nextNode()) !== null && m.length < h; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const y of s.getAttributeNames()) if (y.endsWith(ji)) {
          const k = p[l++], R = s.getAttribute(y).split(ae), P = /([.?@])?(.*)/.exec(k);
          m.push({ type: 1, index: a, name: P[2], strings: R, ctor: P[1] === "." ? In : P[1] === "?" ? Ln : P[1] === "@" ? Nn : at }), s.removeAttribute(y);
        } else y.startsWith(ae) && (m.push({ type: 6, index: a }), s.removeAttribute(y));
        if (Ji.test(s.tagName)) {
          const y = s.textContent.split(ae), k = y.length - 1;
          if (k > 0) {
            s.textContent = ot ? ot.emptyScript : "";
            for (let R = 0; R < k; R++) s.append(y[R], De()), he.nextNode(), m.push({ type: 2, index: ++a });
            s.append(y[k], De());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Gi) m.push({ type: 2, index: a });
      else {
        let y = -1;
        for (; (y = s.data.indexOf(ae, y + 1)) !== -1; ) m.push({ type: 7, index: a }), y += ae.length - 1;
      }
      a++;
    }
  }
  static createElement(i, n) {
    const o = pe.createElement("template");
    return o.innerHTML = i, o;
  }
}
function we(t, i, n = t, o) {
  if (i === xe) return i;
  let s = o !== void 0 ? n._$Co?.[o] : n._$Cl;
  const a = Ie(i) ? void 0 : i._$litDirective$;
  return s?.constructor !== a && (s?._$AO?.(!1), a === void 0 ? s = void 0 : (s = new a(t), s._$AT(t, n, o)), o !== void 0 ? (n._$Co ??= [])[o] = s : n._$Cl = s), s !== void 0 && (i = we(t, s._$AS(t, i.values), s, o)), i;
}
class Dn {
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
    const { el: { content: n }, parts: o } = this._$AD, s = (i?.creationScope ?? pe).importNode(n, !0);
    he.currentNode = s;
    let a = he.nextNode(), l = 0, h = 0, m = o[0];
    for (; m !== void 0; ) {
      if (l === m.index) {
        let c;
        m.type === 2 ? c = new Fe(a, a.nextSibling, this, i) : m.type === 1 ? c = new m.ctor(a, m.name, m.strings, this, i) : m.type === 6 && (c = new Fn(a, this, i)), this._$AV.push(c), m = o[++h];
      }
      l !== m?.index && (a = he.nextNode(), l++);
    }
    return he.currentNode = pe, s;
  }
  p(i) {
    let n = 0;
    for (const o of this._$AV) o !== void 0 && (o.strings !== void 0 ? (o._$AI(i, o, n), n += o.strings.length - 2) : o._$AI(i[n])), n++;
  }
}
class Fe {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(i, n, o, s) {
    this.type = 2, this._$AH = O, this._$AN = void 0, this._$AA = i, this._$AB = n, this._$AM = o, this.options = s, this._$Cv = s?.isConnected ?? !0;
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
    i = we(this, i, n), Ie(i) ? i === O || i == null || i === "" ? (this._$AH !== O && this._$AR(), this._$AH = O) : i !== this._$AH && i !== xe && this._(i) : i._$litType$ !== void 0 ? this.$(i) : i.nodeType !== void 0 ? this.T(i) : On(i) ? this.k(i) : this._(i);
  }
  O(i) {
    return this._$AA.parentNode.insertBefore(i, this._$AB);
  }
  T(i) {
    this._$AH !== i && (this._$AR(), this._$AH = this.O(i));
  }
  _(i) {
    this._$AH !== O && Ie(this._$AH) ? this._$AA.nextSibling.data = i : this.T(pe.createTextNode(i)), this._$AH = i;
  }
  $(i) {
    const { values: n, _$litType$: o } = i, s = typeof o == "number" ? this._$AC(i) : (o.el === void 0 && (o.el = Le.createElement(Wi(o.h, o.h[0]), this.options)), o);
    if (this._$AH?._$AD === s) this._$AH.p(n);
    else {
      const a = new Dn(s, this), l = a.u(this.options);
      a.p(n), this.T(l), this._$AH = a;
    }
  }
  _$AC(i) {
    let n = ui.get(i.strings);
    return n === void 0 && ui.set(i.strings, n = new Le(i)), n;
  }
  k(i) {
    Wt(this._$AH) || (this._$AH = [], this._$AR());
    const n = this._$AH;
    let o, s = 0;
    for (const a of i) s === n.length ? n.push(o = new Fe(this.O(De()), this.O(De()), this, this.options)) : o = n[s], o._$AI(a), s++;
    s < n.length && (this._$AR(o && o._$AB.nextSibling, s), n.length = s);
  }
  _$AR(i = this._$AA.nextSibling, n) {
    for (this._$AP?.(!1, !0, n); i !== this._$AB; ) {
      const o = ri(i).nextSibling;
      ri(i).remove(), i = o;
    }
  }
  setConnected(i) {
    this._$AM === void 0 && (this._$Cv = i, this._$AP?.(i));
  }
}
class at {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(i, n, o, s, a) {
    this.type = 1, this._$AH = O, this._$AN = void 0, this.element = i, this.name = n, this._$AM = s, this.options = a, o.length > 2 || o[0] !== "" || o[1] !== "" ? (this._$AH = Array(o.length - 1).fill(new String()), this.strings = o) : this._$AH = O;
  }
  _$AI(i, n = this, o, s) {
    const a = this.strings;
    let l = !1;
    if (a === void 0) i = we(this, i, n, 0), l = !Ie(i) || i !== this._$AH && i !== xe, l && (this._$AH = i);
    else {
      const h = i;
      let m, c;
      for (i = a[0], m = 0; m < a.length - 1; m++) c = we(this, h[o + m], n, m), c === xe && (c = this._$AH[m]), l ||= !Ie(c) || c !== this._$AH[m], c === O ? i = O : i !== O && (i += (c ?? "") + a[m + 1]), this._$AH[m] = c;
    }
    l && !s && this.j(i);
  }
  j(i) {
    i === O ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, i ?? "");
  }
}
class In extends at {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(i) {
    this.element[this.name] = i === O ? void 0 : i;
  }
}
class Ln extends at {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(i) {
    this.element.toggleAttribute(this.name, !!i && i !== O);
  }
}
class Nn extends at {
  constructor(i, n, o, s, a) {
    super(i, n, o, s, a), this.type = 5;
  }
  _$AI(i, n = this) {
    if ((i = we(this, i, n, 0) ?? O) === xe) return;
    const o = this._$AH, s = i === O && o !== O || i.capture !== o.capture || i.once !== o.once || i.passive !== o.passive, a = i !== O && (o === O || s);
    s && this.element.removeEventListener(this.name, this, o), a && this.element.addEventListener(this.name, this, i), this._$AH = i;
  }
  handleEvent(i) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, i) : this._$AH.handleEvent(i);
  }
}
class Fn {
  constructor(i, n, o) {
    this.element = i, this.type = 6, this._$AN = void 0, this._$AM = n, this.options = o;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(i) {
    we(this, i);
  }
}
const Pn = Jt.litHtmlPolyfillSupport;
Pn?.(Le, Fe), (Jt.litHtmlVersions ??= []).push("3.3.3");
const qn = (t, i, n) => {
  const o = n?.renderBefore ?? i;
  let s = o._$litPart$;
  if (s === void 0) {
    const a = n?.renderBefore ?? null;
    o._$litPart$ = s = new Fe(i.insertBefore(De(), a), a, void 0, n ?? {});
  }
  return s._$AI(t), s;
};
const Zt = globalThis;
class Re extends be {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const i = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= i.firstChild, i;
  }
  update(i) {
    const n = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(i), this._$Do = qn(n, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return xe;
  }
}
Re._$litElement$ = !0, Re.finalized = !0, Zt.litElementHydrateSupport?.({ LitElement: Re });
const Un = Zt.litElementPolyfillSupport;
Un?.({ LitElement: Re });
(Zt.litElementVersions ??= []).push("4.2.2");
const Hn = (t) => (i, n) => {
  n !== void 0 ? n.addInitializer(() => {
    customElements.define(t, i);
  }) : customElements.define(t, i);
};
const Yn = { attribute: !0, type: String, converter: rt, reflect: !1, hasChanged: Gt }, zn = (t = Yn, i, n) => {
  const { kind: o, metadata: s } = n;
  let a = globalThis.litPropertyMetadata.get(s);
  if (a === void 0 && globalThis.litPropertyMetadata.set(s, a = /* @__PURE__ */ new Map()), o === "setter" && ((t = Object.create(t)).wrapped = !0), a.set(n.name, t), o === "accessor") {
    const { name: l } = n;
    return { set(h) {
      const m = i.get.call(this);
      i.set.call(this, h), this.requestUpdate(l, m, t, !0, h);
    }, init(h) {
      return h !== void 0 && this.C(l, void 0, t, h), h;
    } };
  }
  if (o === "setter") {
    const { name: l } = n;
    return function(h) {
      const m = this[l];
      i.call(this, h), this.requestUpdate(l, m, t, !0, h);
    };
  }
  throw Error("Unsupported decorator location: " + o);
};
function Vt(t) {
  return (i, n) => typeof n == "object" ? zn(t, i, n) : ((o, s, a) => {
    const l = s.hasOwnProperty(a);
    return s.constructor.createProperty(a, o), l ? Object.getOwnPropertyDescriptor(s, a) : void 0;
  })(t, i, n);
}
function F(t) {
  return Vt({ ...t, state: !0, attribute: !1 });
}
const Ne = (t, i, n = {}) => t.callWS({ type: `deferred_actions/${i}`, data: n });
async function Bn(t) {
  const i = (s) => Ne(t, "list", { limit: 200, offset: s }), n = await i(0);
  if (!n.more) return n;
  const o = [...n.jobs];
  for (; o.length < n.count; ) {
    const s = await i(o.length);
    if (!n.snapshot_id || s.snapshot_id !== n.snapshot_id || !s.jobs.length)
      return Ne(t, "list", { limit: null });
    o.push(...s.jobs);
  }
  return { ...n, jobs: o, more: !1 };
}
const Kn = (t, i) => Ne(t, "create", i), jn = (t, i) => t.callService("deferred_actions", "run_for", i, void 0, !0, !0), Gn = (t, i) => Ne(t, "update", i), Jn = (t, i, n, o = {}) => Ne(t, i, { job_id: n, ...o }), Wn = (t, i) => (
  // The HA socket becomes available before custom integrations. Register
  // explicitly once the new instance exposes our panel and WS commands.
  t.connection.subscribeMessage(i, { type: "deferred_actions/subscribe" }, { resubscribe: !1 })
);
function Zn(t) {
  return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
}
var B = {}, Xe = {}, se = {}, di;
function Pe() {
  if (di) return se;
  di = 1;
  function t(l) {
    return typeof l > "u" || l === null;
  }
  function i(l) {
    return typeof l == "object" && l !== null;
  }
  function n(l) {
    return Array.isArray(l) ? l : t(l) ? [] : [l];
  }
  function o(l, h) {
    if (h) {
      const m = Object.keys(h);
      for (let c = 0, p = m.length; c < p; c += 1) {
        const y = m[c];
        l[y] = h[y];
      }
    }
    return l;
  }
  function s(l, h) {
    let m = "";
    for (let c = 0; c < h; c += 1)
      m += l;
    return m;
  }
  function a(l) {
    return l === 0 && Number.NEGATIVE_INFINITY === 1 / l;
  }
  return se.isNothing = t, se.isObject = i, se.toArray = n, se.repeat = s, se.isNegativeZero = a, se.extend = o, se;
}
var vt, hi;
function qe() {
  if (hi) return vt;
  hi = 1;
  function t(n, o) {
    let s = "";
    const a = n.reason || "(unknown reason)";
    return n.mark ? (n.mark.name && (s += 'in "' + n.mark.name + '" '), s += "(" + (n.mark.line + 1) + ":" + (n.mark.column + 1) + ")", !o && n.mark.snippet && (s += `

` + n.mark.snippet), a + " " + s) : a;
  }
  function i(n, o) {
    Error.call(this), this.name = "YAMLException", this.reason = n, this.mark = o, this.message = t(this, !1), Error.captureStackTrace ? Error.captureStackTrace(this, this.constructor) : this.stack = new Error().stack || "";
  }
  return i.prototype = Object.create(Error.prototype), i.prototype.constructor = i, i.prototype.toString = function(o) {
    return this.name + ": " + t(this, o);
  }, vt = i, vt;
}
var bt, pi;
function Vn() {
  if (pi) return bt;
  pi = 1;
  const t = Pe();
  function i(s, a, l, h, m) {
    let c = "", p = "";
    const y = Math.floor(m / 2) - 1;
    return h - a > y && (c = " ... ", a = h - y + c.length), l - h > y && (p = " ...", l = h + y - p.length), {
      str: c + s.slice(a, l).replace(/\t/g, "→") + p,
      pos: h - a + c.length
      // relative position
    };
  }
  function n(s, a) {
    return t.repeat(" ", a - s.length) + s;
  }
  function o(s, a) {
    if (a = Object.create(a || null), !s.buffer) return null;
    a.maxLength || (a.maxLength = 79), typeof a.indent != "number" && (a.indent = 1), typeof a.linesBefore != "number" && (a.linesBefore = 3), typeof a.linesAfter != "number" && (a.linesAfter = 2);
    const l = /\r?\n|\r|\0/g, h = [0], m = [];
    let c, p = -1;
    for (; c = l.exec(s.buffer); )
      m.push(c.index), h.push(c.index + c[0].length), s.position <= c.index && p < 0 && (p = h.length - 2);
    p < 0 && (p = h.length - 1);
    let y = "";
    const k = Math.min(s.line + a.linesAfter, m.length).toString().length, R = a.maxLength - (a.indent + k + 3);
    for (let q = 1; q <= a.linesBefore && !(p - q < 0); q++) {
      const K = i(
        s.buffer,
        h[p - q],
        m[p - q],
        s.position - (h[p] - h[p - q]),
        R
      );
      y = t.repeat(" ", a.indent) + n((s.line - q + 1).toString(), k) + " | " + K.str + `
` + y;
    }
    const P = i(s.buffer, h[p], m[p], s.position, R);
    y += t.repeat(" ", a.indent) + n((s.line + 1).toString(), k) + " | " + P.str + `
`, y += t.repeat("-", a.indent + k + 3 + P.pos) + `^
`;
    for (let q = 1; q <= a.linesAfter && !(p + q >= m.length); q++) {
      const K = i(
        s.buffer,
        h[p + q],
        m[p + q],
        s.position - (h[p] - h[p + q]),
        R
      );
      y += t.repeat(" ", a.indent) + n((s.line + q + 1).toString(), k) + " | " + K.str + `
`;
    }
    return y.replace(/\n$/, "");
  }
  return bt = o, bt;
}
var xt, fi;
function j() {
  if (fi) return xt;
  fi = 1;
  const t = qe(), i = [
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
    return a !== null && Object.keys(a).forEach(function(h) {
      a[h].forEach(function(m) {
        l[String(m)] = h;
      });
    }), l;
  }
  function s(a, l) {
    if (l = l || {}, Object.keys(l).forEach(function(h) {
      if (i.indexOf(h) === -1)
        throw new t('Unknown option "' + h + '" is met in definition of "' + a + '" YAML type.');
    }), this.options = l, this.tag = a, this.kind = l.kind || null, this.resolve = l.resolve || function() {
      return !0;
    }, this.construct = l.construct || function(h) {
      return h;
    }, this.instanceOf = l.instanceOf || null, this.predicate = l.predicate || null, this.represent = l.represent || null, this.representName = l.representName || null, this.defaultStyle = l.defaultStyle || null, this.multi = l.multi || !1, this.styleAliases = o(l.styleAliases || null), n.indexOf(this.kind) === -1)
      throw new t('Unknown kind "' + this.kind + '" is specified for "' + a + '" YAML type.');
  }
  return xt = s, xt;
}
var wt, mi;
function Zi() {
  if (mi) return wt;
  mi = 1;
  const t = qe(), i = j();
  function n(a, l) {
    const h = [];
    return a[l].forEach(function(m) {
      let c = h.length;
      h.forEach(function(p, y) {
        p.tag === m.tag && p.kind === m.kind && p.multi === m.multi && (c = y);
      }), h[c] = m;
    }), h;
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
    function l(h) {
      h.multi ? (a.multi[h.kind].push(h), a.multi.fallback.push(h)) : a[h.kind][h.tag] = a.fallback[h.tag] = h;
    }
    for (let h = 0, m = arguments.length; h < m; h += 1)
      arguments[h].forEach(l);
    return a;
  }
  function s(a) {
    return this.extend(a);
  }
  return s.prototype.extend = function(l) {
    let h = [], m = [];
    if (l instanceof i)
      m.push(l);
    else if (Array.isArray(l))
      m = m.concat(l);
    else if (l && (Array.isArray(l.implicit) || Array.isArray(l.explicit)))
      l.implicit && (h = h.concat(l.implicit)), l.explicit && (m = m.concat(l.explicit));
    else
      throw new t("Schema.extend argument should be a Type, [ Type ], or a schema definition ({ implicit: [...], explicit: [...] })");
    h.forEach(function(p) {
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
    return c.implicit = (this.implicit || []).concat(h), c.explicit = (this.explicit || []).concat(m), c.compiledImplicit = n(c, "implicit"), c.compiledExplicit = n(c, "explicit"), c.compiledTypeMap = o(c.compiledImplicit, c.compiledExplicit), c;
  }, wt = s, wt;
}
var _t, gi;
function Vi() {
  if (gi) return _t;
  gi = 1;
  const t = j();
  return _t = new t("tag:yaml.org,2002:str", {
    kind: "scalar",
    construct: function(i) {
      return i !== null ? i : "";
    }
  }), _t;
}
var $t, yi;
function Qi() {
  if (yi) return $t;
  yi = 1;
  const t = j();
  return $t = new t("tag:yaml.org,2002:seq", {
    kind: "sequence",
    construct: function(i) {
      return i !== null ? i : [];
    }
  }), $t;
}
var At, vi;
function Xi() {
  if (vi) return At;
  vi = 1;
  const t = j();
  return At = new t("tag:yaml.org,2002:map", {
    kind: "mapping",
    construct: function(i) {
      return i !== null ? i : {};
    }
  }), At;
}
var kt, bi;
function en() {
  if (bi) return kt;
  bi = 1;
  const t = Zi();
  return kt = new t({
    explicit: [
      Vi(),
      Qi(),
      Xi()
    ]
  }), kt;
}
var St, xi;
function tn() {
  if (xi) return St;
  xi = 1;
  const t = j();
  function i(s) {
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
  return St = new t("tag:yaml.org,2002:null", {
    kind: "scalar",
    resolve: i,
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
  }), St;
}
var Ct, wi;
function nn() {
  if (wi) return Ct;
  wi = 1;
  const t = j();
  function i(s) {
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
  return Ct = new t("tag:yaml.org,2002:bool", {
    kind: "scalar",
    resolve: i,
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
  }), Ct;
}
var Et, _i;
function rn() {
  if (_i) return Et;
  _i = 1;
  const t = Pe(), i = j();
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
    const p = c.length;
    let y = 0, k = !1;
    if (!p) return !1;
    let R = c[y];
    if ((R === "-" || R === "+") && (R = c[++y]), R === "0") {
      if (y + 1 === p) return !0;
      if (R = c[++y], R === "b") {
        for (y++; y < p; y++) {
          if (R = c[y], R !== "0" && R !== "1") return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
      if (R === "x") {
        for (y++; y < p; y++) {
          if (!n(c.charCodeAt(y))) return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
      if (R === "o") {
        for (y++; y < p; y++) {
          if (!o(c.charCodeAt(y))) return !1;
          k = !0;
        }
        return k && isFinite(l(c));
      }
    }
    for (; y < p; y++) {
      if (!s(c.charCodeAt(y)))
        return !1;
      k = !0;
    }
    return k ? isFinite(l(c)) : !1;
  }
  function l(c) {
    let p = c, y = 1, k = p[0];
    if ((k === "-" || k === "+") && (k === "-" && (y = -1), p = p.slice(1), k = p[0]), p === "0") return 0;
    if (k === "0") {
      if (p[1] === "b") return y * parseInt(p.slice(2), 2);
      if (p[1] === "x") return y * parseInt(p.slice(2), 16);
      if (p[1] === "o") return y * parseInt(p.slice(2), 8);
    }
    return y * parseInt(p, 10);
  }
  function h(c) {
    return l(c);
  }
  function m(c) {
    return Object.prototype.toString.call(c) === "[object Number]" && c % 1 === 0 && !t.isNegativeZero(c);
  }
  return Et = new i("tag:yaml.org,2002:int", {
    kind: "scalar",
    resolve: a,
    construct: h,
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
  }), Et;
}
var Tt, $i;
function on() {
  if ($i) return Tt;
  $i = 1;
  const t = Pe(), i = j(), n = new RegExp(
    // 2.5e4, 2.5 and integers
    "^(?:[-+]?(?:[0-9]+)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  ), o = new RegExp(
    "^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
  );
  function s(c) {
    return c === null || !n.test(c) ? !1 : isFinite(parseFloat(c, 10)) ? !0 : o.test(c);
  }
  function a(c) {
    let p = c.toLowerCase();
    const y = p[0] === "-" ? -1 : 1;
    return "+-".indexOf(p[0]) >= 0 && (p = p.slice(1)), p === ".inf" ? y === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY : p === ".nan" ? NaN : y * parseFloat(p, 10);
  }
  const l = /^[-+]?[0-9]+e/;
  function h(c, p) {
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
  return Tt = new i("tag:yaml.org,2002:float", {
    kind: "scalar",
    resolve: s,
    construct: a,
    predicate: m,
    represent: h,
    defaultStyle: "lowercase"
  }), Tt;
}
var Ot, Ai;
function sn() {
  return Ai || (Ai = 1, Ot = en().extend({
    implicit: [
      tn(),
      nn(),
      rn(),
      on()
    ]
  })), Ot;
}
var Mt, ki;
function an() {
  return ki || (ki = 1, Mt = sn()), Mt;
}
var Rt, Si;
function ln() {
  if (Si) return Rt;
  Si = 1;
  const t = j(), i = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
  ), n = new RegExp(
    "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
  );
  function o(l) {
    return l === null ? !1 : i.exec(l) !== null || n.exec(l) !== null;
  }
  function s(l) {
    let h = 0, m = null, c = i.exec(l);
    if (c === null && (c = n.exec(l)), c === null) throw new Error("Date resolve error");
    const p = +c[1], y = +c[2] - 1, k = +c[3];
    if (!c[4])
      return new Date(Date.UTC(p, y, k));
    const R = +c[4], P = +c[5], q = +c[6];
    if (c[7]) {
      for (h = c[7].slice(0, 3); h.length < 3; )
        h += "0";
      h = +h;
    }
    if (c[9]) {
      const le = +c[10], G = +(c[11] || 0);
      m = (le * 60 + G) * 6e4, c[9] === "-" && (m = -m);
    }
    const K = new Date(Date.UTC(p, y, k, R, P, q, h));
    return m && K.setTime(K.getTime() - m), K;
  }
  function a(l) {
    return l.toISOString();
  }
  return Rt = new t("tag:yaml.org,2002:timestamp", {
    kind: "scalar",
    resolve: o,
    construct: s,
    instanceOf: Date,
    represent: a
  }), Rt;
}
var Dt, Ci;
function cn() {
  if (Ci) return Dt;
  Ci = 1;
  const t = j();
  function i(n) {
    return n === "<<" || n === null;
  }
  return Dt = new t("tag:yaml.org,2002:merge", {
    kind: "scalar",
    resolve: i
  }), Dt;
}
var It, Ei;
function un() {
  if (Ei) return It;
  Ei = 1;
  const t = j(), i = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=
\r`;
  function n(l) {
    if (l === null) return !1;
    let h = 0;
    const m = l.length, c = i;
    for (let p = 0; p < m; p++) {
      const y = c.indexOf(l.charAt(p));
      if (!(y > 64)) {
        if (y < 0) return !1;
        h += 6;
      }
    }
    return h % 8 === 0;
  }
  function o(l) {
    const h = l.replace(/[\r\n=]/g, ""), m = h.length, c = i;
    let p = 0;
    const y = [];
    for (let R = 0; R < m; R++)
      R % 4 === 0 && R && (y.push(p >> 16 & 255), y.push(p >> 8 & 255), y.push(p & 255)), p = p << 6 | c.indexOf(h.charAt(R));
    const k = m % 4 * 6;
    return k === 0 ? (y.push(p >> 16 & 255), y.push(p >> 8 & 255), y.push(p & 255)) : k === 18 ? (y.push(p >> 10 & 255), y.push(p >> 2 & 255)) : k === 12 && y.push(p >> 4 & 255), new Uint8Array(y);
  }
  function s(l) {
    let h = "", m = 0;
    const c = l.length, p = i;
    for (let k = 0; k < c; k++)
      k % 3 === 0 && k && (h += p[m >> 18 & 63], h += p[m >> 12 & 63], h += p[m >> 6 & 63], h += p[m & 63]), m = (m << 8) + l[k];
    const y = c % 3;
    return y === 0 ? (h += p[m >> 18 & 63], h += p[m >> 12 & 63], h += p[m >> 6 & 63], h += p[m & 63]) : y === 2 ? (h += p[m >> 10 & 63], h += p[m >> 4 & 63], h += p[m << 2 & 63], h += p[64]) : y === 1 && (h += p[m >> 2 & 63], h += p[m << 4 & 63], h += p[64], h += p[64]), h;
  }
  function a(l) {
    return Object.prototype.toString.call(l) === "[object Uint8Array]";
  }
  return It = new t("tag:yaml.org,2002:binary", {
    kind: "scalar",
    resolve: n,
    construct: o,
    predicate: a,
    represent: s
  }), It;
}
var Lt, Ti;
function dn() {
  if (Ti) return Lt;
  Ti = 1;
  const t = j(), i = Object.prototype.hasOwnProperty, n = Object.prototype.toString;
  function o(a) {
    if (a === null) return !0;
    const l = {}, h = a;
    for (let m = 0, c = h.length; m < c; m += 1) {
      const p = h[m];
      let y = !1;
      if (n.call(p) !== "[object Object]") return !1;
      let k;
      for (k in p)
        if (i.call(p, k))
          if (!y) y = !0;
          else return !1;
      if (!y || i.call(l, k)) return !1;
      Object.defineProperty(l, k, { value: !0 });
    }
    return !0;
  }
  function s(a) {
    return a !== null ? a : [];
  }
  return Lt = new t("tag:yaml.org,2002:omap", {
    kind: "sequence",
    resolve: o,
    construct: s
  }), Lt;
}
var Nt, Oi;
function hn() {
  if (Oi) return Nt;
  Oi = 1;
  const t = j(), i = Object.prototype.toString;
  function n(s) {
    if (s === null) return !0;
    const a = s, l = new Array(a.length);
    for (let h = 0, m = a.length; h < m; h += 1) {
      const c = a[h];
      if (i.call(c) !== "[object Object]") return !1;
      const p = Object.keys(c);
      if (p.length !== 1) return !1;
      l[h] = [p[0], c[p[0]]];
    }
    return !0;
  }
  function o(s) {
    if (s === null) return [];
    const a = s, l = new Array(a.length);
    for (let h = 0, m = a.length; h < m; h += 1) {
      const c = a[h], p = Object.keys(c);
      l[h] = [p[0], c[p[0]]];
    }
    return l;
  }
  return Nt = new t("tag:yaml.org,2002:pairs", {
    kind: "sequence",
    resolve: n,
    construct: o
  }), Nt;
}
var Ft, Mi;
function pn() {
  if (Mi) return Ft;
  Mi = 1;
  const t = j(), i = Object.prototype.hasOwnProperty;
  function n(s) {
    if (s === null) return !0;
    const a = s;
    for (const l in a)
      if (i.call(a, l) && a[l] !== null)
        return !1;
    return !0;
  }
  function o(s) {
    return s !== null ? s : {};
  }
  return Ft = new t("tag:yaml.org,2002:set", {
    kind: "mapping",
    resolve: n,
    construct: o
  }), Ft;
}
var Pt, Ri;
function Qt() {
  return Ri || (Ri = 1, Pt = an().extend({
    implicit: [
      ln(),
      cn()
    ],
    explicit: [
      un(),
      dn(),
      hn(),
      pn()
    ]
  })), Pt;
}
var Di;
function Qn() {
  if (Di) return Xe;
  Di = 1;
  const t = Pe(), i = qe(), n = Vn(), o = Qt(), s = Object.prototype.hasOwnProperty, a = 1, l = 2, h = 3, m = 4, c = 1, p = 2, y = 3, k = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, R = /[\x85\u2028\u2029]/, P = /[,\[\]{}]/, q = /^(?:!|!!|![0-9A-Za-z-]+!)$/, K = /^(?:!|[^,\[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()\[\]])*$/i;
  function le(e) {
    return Object.prototype.toString.call(e);
  }
  function G(e) {
    return e === 10 || e === 13;
  }
  function J(e) {
    return e === 9 || e === 32;
  }
  function z(e) {
    return e === 9 || e === 32 || e === 10 || e === 13;
  }
  function re(e) {
    return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
  }
  function lt(e) {
    if (e >= 48 && e <= 57)
      return e - 48;
    const u = e | 32;
    return u >= 97 && u <= 102 ? u - 97 + 10 : -1;
  }
  function ct(e) {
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
  function ut(e) {
    return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode(
      (e - 65536 >> 10) + 55296,
      (e - 65536 & 1023) + 56320
    );
  }
  function $e(e, u, g) {
    u === "__proto__" ? Object.defineProperty(e, u, {
      configurable: !0,
      enumerable: !0,
      writable: !0,
      value: g
    }) : e[u] = g;
  }
  const He = new Array(256), Ae = new Array(256);
  for (let e = 0; e < 256; e++)
    He[e] = _e(e) ? 1 : 0, Ae[e] = _e(e);
  function Y(e, u) {
    this.input = e, this.filename = u.filename || null, this.schema = u.schema || o, this.onWarning = u.onWarning || null, this.legacy = u.legacy || !1, this.json = u.json || !1, this.listener = u.listener || null, this.maxDepth = typeof u.maxDepth == "number" ? u.maxDepth : 100, this.maxTotalMergeKeys = typeof u.maxTotalMergeKeys == "number" ? u.maxTotalMergeKeys : 1e4, this.implicitTypes = this.schema.compiledImplicit, this.typeMap = this.schema.compiledTypeMap, this.length = e.length, this.position = 0, this.line = 0, this.lineStart = 0, this.lineIndent = 0, this.depth = 0, this.totalMergeKeys = 0, this.firstTabInLine = -1, this.documents = [], this.anchorMapTransactions = [];
  }
  function Ye(e, u) {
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
  function T(e, u) {
    throw Ye(e, u);
  }
  function fe(e, u) {
    e.onWarning && e.onWarning.call(null, Ye(e, u));
  }
  function Q(e, u, g) {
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
  function dt(e) {
    e.anchorMapTransactions.push(/* @__PURE__ */ Object.create(null));
  }
  function ce(e) {
    const u = e.anchorMapTransactions.pop(), g = e.anchorMapTransactions;
    if (g.length === 0) return;
    const x = g[g.length - 1], f = Object.keys(u);
    for (let A = 0, r = f.length; A < r; A += 1) {
      const d = f[A];
      s.call(x, d) || (x[d] = u[d]);
    }
  }
  function ht(e) {
    const u = e.anchorMapTransactions.pop(), g = Object.keys(u);
    for (let x = g.length - 1; x >= 0; x -= 1) {
      const f = u[g[x]];
      f.existed ? e.anchorMap[g[x]] = f.value : delete e.anchorMap[g[x]];
    }
  }
  function ke(e) {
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
  const ze = {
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
      f = x[1], q.test(A) || T(u, "ill-formed tag handle (first argument) of the TAG directive"), s.call(u.tagMap, A) && T(u, 'there is a previously declared suffix for "' + A + '" tag handle'), K.test(f) || T(u, "ill-formed tag prefix (second argument) of the TAG directive");
      try {
        f = decodeURIComponent(f);
      } catch {
        T(u, "tag prefix is malformed: " + f);
      }
      u.tagMap[A] = f;
    }
  };
  function W(e, u, g, x) {
    if (u < g) {
      const f = e.input.slice(u, g);
      if (x)
        for (let A = 0, r = f.length; A < r; A += 1) {
          const d = f.charCodeAt(A);
          d === 9 || d >= 32 && d <= 1114111 || T(e, "expected valid JSON character");
        }
      else k.test(f) && T(e, "the stream contains non-printable characters");
      e.result += f;
    }
  }
  function oe(e, u, g, x) {
    t.isObject(g) || T(e, "cannot merge mappings; the provided source object is unacceptable");
    const f = Object.keys(g);
    for (let A = 0, r = f.length; A < r; A += 1) {
      const d = f[A];
      e.maxTotalMergeKeys !== -1 && ++e.totalMergeKeys > e.maxTotalMergeKeys && T(e, "merge keys exceeded maxTotalMergeKeys (" + e.maxTotalMergeKeys + ")"), s.call(u, d) || ($e(u, d, g[d]), x[d] = !0);
    }
  }
  function X(e, u, g, x, f, A, r, d, _) {
    if (Array.isArray(f)) {
      f = Array.prototype.slice.call(f);
      for (let v = 0, b = f.length; v < b; v += 1)
        Array.isArray(f[v]) && T(e, "nested arrays are not supported inside keys"), typeof f == "object" && le(f[v]) === "[object Object]" && (f[v] = "[object Object]");
    }
    if (typeof f == "object" && le(f) === "[object Object]" && (f = "[object Object]"), f = String(f), u === null && (u = {}), x === "tag:yaml.org,2002:merge")
      if (Array.isArray(A))
        for (let v = 0, b = A.length; v < b; v += 1)
          oe(e, u, A[v], g);
      else
        oe(e, u, A, g);
    else
      !e.json && !s.call(g, f) && s.call(u, f) && (e.line = r || e.line, e.lineStart = d || e.lineStart, e.position = _ || e.position, T(e, "duplicated mapping key")), $e(u, f, A), delete g[f];
    return u;
  }
  function ge(e) {
    const u = e.input.charCodeAt(e.position);
    u === 10 ? e.position++ : u === 13 ? (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++) : T(e, "a line break is expected"), e.line += 1, e.lineStart = e.position, e.firstTabInLine = -1;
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
      if (G(f))
        for (ge(e), f = e.input.charCodeAt(e.position), x++, e.lineIndent = 0; f === 32; )
          e.lineIndent++, f = e.input.charCodeAt(++e.position);
      else
        break;
    }
    return g !== -1 && x !== 0 && e.lineIndent < g && fe(e, "deficient indentation"), x;
  }
  function ye(e) {
    let u = e.position, g = e.input.charCodeAt(u);
    return !!((g === 45 || g === 46) && g === e.input.charCodeAt(u + 1) && g === e.input.charCodeAt(u + 2) && (u += 3, g = e.input.charCodeAt(u), g === 0 || z(g)));
  }
  function ee(e, u) {
    u === 1 ? e.result += " " : u > 1 && (e.result += t.repeat(`
`, u - 1));
  }
  function Be(e, u, g) {
    let x, f, A, r, d, _;
    const v = e.kind, b = e.result;
    let $ = e.input.charCodeAt(e.position);
    if (z($) || re($) || $ === 35 || $ === 38 || $ === 42 || $ === 33 || $ === 124 || $ === 62 || $ === 39 || $ === 34 || $ === 37 || $ === 64 || $ === 96)
      return !1;
    if ($ === 63 || $ === 45) {
      const w = e.input.charCodeAt(e.position + 1);
      if (z(w) || g && re(w))
        return !1;
    }
    for (e.kind = "scalar", e.result = "", x = f = e.position, A = !1; $ !== 0; ) {
      if ($ === 58) {
        const w = e.input.charCodeAt(e.position + 1);
        if (z(w) || g && re(w))
          break;
      } else if ($ === 35) {
        const w = e.input.charCodeAt(e.position - 1);
        if (z(w))
          break;
      } else {
        if (e.position === e.lineStart && ye(e) || g && re($))
          break;
        if (G($))
          if (r = e.line, d = e.lineStart, _ = e.lineIndent, H(e, !1, -1), e.lineIndent >= u) {
            A = !0, $ = e.input.charCodeAt(e.position);
            continue;
          } else {
            e.position = f, e.line = r, e.lineStart = d, e.lineIndent = _;
            break;
          }
      }
      A && (W(e, x, f, !1), ee(e, e.line - r), x = f = e.position, A = !1), J($) || (f = e.position + 1), $ = e.input.charCodeAt(++e.position);
    }
    return W(e, x, f, !1), e.result ? !0 : (e.kind = v, e.result = b, !1);
  }
  function Ke(e, u) {
    let g, x, f = e.input.charCodeAt(e.position);
    if (f !== 39)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (f = e.input.charCodeAt(e.position)) !== 0; )
      if (f === 39)
        if (W(e, g, e.position, !0), f = e.input.charCodeAt(++e.position), f === 39)
          g = e.position, e.position++, x = e.position;
        else
          return !0;
      else G(f) ? (W(e, g, x, !0), ee(e, H(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a single quoted scalar") : (e.position++, J(f) || (x = e.position));
    T(e, "unexpected end of the stream within a single quoted scalar");
  }
  function Se(e, u) {
    let g, x, f, A = e.input.charCodeAt(e.position);
    if (A !== 34)
      return !1;
    for (e.kind = "scalar", e.result = "", e.position++, g = x = e.position; (A = e.input.charCodeAt(e.position)) !== 0; ) {
      if (A === 34)
        return W(e, g, e.position, !0), e.position++, !0;
      if (A === 92) {
        if (W(e, g, e.position, !0), A = e.input.charCodeAt(++e.position), G(A))
          H(e, !1, u);
        else if (A < 256 && He[A])
          e.result += Ae[A], e.position++;
        else if ((f = ct(A)) > 0) {
          let r = f, d = 0;
          for (; r > 0; r--)
            A = e.input.charCodeAt(++e.position), (f = lt(A)) >= 0 ? d = (d << 4) + f : T(e, "expected hexadecimal character");
          e.result += ut(d), e.position++;
        } else
          T(e, "unknown escape sequence");
        g = x = e.position;
      } else G(A) ? (W(e, g, x, !0), ee(e, H(e, !1, u)), g = x = e.position) : e.position === e.lineStart && ye(e) ? T(e, "unexpected end of the document within a double quoted scalar") : (e.position++, J(A) || (x = e.position));
    }
    T(e, "unexpected end of the stream within a double quoted scalar");
  }
  function je(e, u) {
    let g = !0, x, f, A;
    const r = e.tag;
    let d;
    const _ = e.anchor;
    let v, b, $, w;
    const E = /* @__PURE__ */ Object.create(null);
    let C, M, D, N = e.input.charCodeAt(e.position);
    if (N === 91)
      v = 93, w = !1, d = [];
    else if (N === 123)
      v = 125, w = !0, d = {};
    else
      return !1;
    for (e.anchor !== null && Q(e, e.anchor, d), N = e.input.charCodeAt(++e.position); N !== 0; ) {
      if (H(e, !0, u), N = e.input.charCodeAt(e.position), N === v)
        return e.position++, e.tag = r, e.anchor = _, e.kind = w ? "mapping" : "sequence", e.result = d, !0;
      if (g ? N === 44 && T(e, "expected the node content, but found ','") : T(e, "missed comma between flow collection entries"), M = C = D = null, b = $ = !1, N === 63) {
        const U = e.input.charCodeAt(e.position + 1);
        z(U) && (b = $ = !0, e.position++, H(e, !0, u));
      }
      x = e.line, f = e.lineStart, A = e.position, ie(e, u, a, !1, !0), M = e.tag, C = e.result, H(e, !0, u), N = e.input.charCodeAt(e.position), ($ || e.line === x) && N === 58 && (b = !0, N = e.input.charCodeAt(++e.position), H(e, !0, u), ie(e, u, a, !1, !0), D = e.result), w ? X(e, d, E, M, C, D, x, f, A) : b ? d.push(X(e, null, E, M, C, D, x, f, A)) : d.push(C), H(e, !0, u), N = e.input.charCodeAt(e.position), N === 44 ? (g = !0, N = e.input.charCodeAt(++e.position)) : g = !1;
    }
    T(e, "unexpected end of the stream within a flow collection");
  }
  function Ge(e, u) {
    let g, x = c, f = !1, A = !1, r = u, d = 0, _ = !1, v, b = e.input.charCodeAt(e.position);
    if (b === 124)
      g = !1;
    else if (b === 62)
      g = !0;
    else
      return !1;
    for (e.kind = "scalar", e.result = ""; b !== 0; )
      if (b = e.input.charCodeAt(++e.position), b === 43 || b === 45)
        c === x ? x = b === 43 ? y : p : T(e, "repeat of a chomping mode identifier");
      else if ((v = Ue(b)) >= 0)
        v === 0 ? T(e, "bad explicit indentation width of a block scalar; it cannot be less than one") : A ? T(e, "repeat of an indentation width identifier") : (r = u + v - 1, A = !0);
      else
        break;
    if (J(b)) {
      do
        b = e.input.charCodeAt(++e.position);
      while (J(b));
      if (b === 35)
        do
          b = e.input.charCodeAt(++e.position);
        while (!G(b) && b !== 0);
    }
    for (; b !== 0; ) {
      for (ge(e), e.lineIndent = 0, b = e.input.charCodeAt(e.position); (!A || e.lineIndent < r) && b === 32; )
        e.lineIndent++, b = e.input.charCodeAt(++e.position);
      if (!A && e.lineIndent > r && (r = e.lineIndent), G(b)) {
        d++;
        continue;
      }
      if (!A && r === 0 && T(e, "missing indentation for block scalar"), e.lineIndent < r) {
        x === y ? e.result += t.repeat(`
`, f ? 1 + d : d) : x === c && f && (e.result += `
`);
        break;
      }
      g ? J(b) ? (_ = !0, e.result += t.repeat(`
`, f ? 1 + d : d)) : _ ? (_ = !1, e.result += t.repeat(`
`, d + 1)) : d === 0 ? f && (e.result += " ") : e.result += t.repeat(`
`, d) : e.result += t.repeat(`
`, f ? 1 + d : d), f = !0, A = !0, d = 0;
      const $ = e.position;
      for (; !G(b) && b !== 0; )
        b = e.input.charCodeAt(++e.position);
      W(e, $, e.position, !1);
    }
    return !0;
  }
  function te(e, u) {
    const g = e.tag, x = e.anchor, f = [];
    let A = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && Q(e, e.anchor, f);
    let r = e.input.charCodeAt(e.position);
    for (; r !== 0 && (e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation")), r === 45); ) {
      const d = e.input.charCodeAt(e.position + 1);
      if (!z(d))
        break;
      if (A = !0, e.position++, H(e, !0, -1) && e.lineIndent <= u) {
        f.push(null), r = e.input.charCodeAt(e.position);
        continue;
      }
      const _ = e.line;
      if (ie(e, u, h, !1, !0), f.push(e.result), H(e, !0, -1), r = e.input.charCodeAt(e.position), (e.line === _ || e.lineIndent > u) && r !== 0)
        T(e, "bad indentation of a sequence entry");
      else if (e.lineIndent < u)
        break;
    }
    return A ? (e.tag = g, e.anchor = x, e.kind = "sequence", e.result = f, !0) : !1;
  }
  function Je(e, u, g) {
    let x, f, A, r;
    const d = e.tag, _ = e.anchor, v = {}, b = /* @__PURE__ */ Object.create(null);
    let $ = null, w = null, E = null, C = !1, M = !1;
    if (e.firstTabInLine !== -1) return !1;
    e.anchor !== null && Q(e, e.anchor, v);
    let D = e.input.charCodeAt(e.position);
    for (; D !== 0; ) {
      !C && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, T(e, "tab characters must not be used in indentation"));
      const N = e.input.charCodeAt(e.position + 1), U = e.line;
      if ((D === 63 || D === 58) && z(N))
        D === 63 ? (C && (X(e, v, b, $, w, null, f, A, r), $ = w = E = null), M = !0, C = !0, x = !0) : C ? (C = !1, x = !0) : T(e, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line"), e.position += 1, D = N;
      else {
        if (f = e.line, A = e.lineStart, r = e.position, !ie(e, g, l, !1, !0))
          break;
        if (e.line === U) {
          for (D = e.input.charCodeAt(e.position); J(D); )
            D = e.input.charCodeAt(++e.position);
          if (D === 58)
            D = e.input.charCodeAt(++e.position), z(D) || T(e, "a whitespace character is expected after the key-value separator within a block mapping"), C && (X(e, v, b, $, w, null, f, A, r), $ = w = E = null), M = !0, C = !1, x = !1, $ = e.tag, w = e.result;
          else if (M)
            T(e, "can not read an implicit mapping pair; a colon is missed");
          else
            return e.tag = d, e.anchor = _, !0;
        } else if (M)
          T(e, "can not read a block mapping entry; a multiline key may not be an implicit key");
        else
          return e.tag = d, e.anchor = _, !0;
      }
      if ((e.line === U || e.lineIndent > u) && (C && (f = e.line, A = e.lineStart, r = e.position), ie(e, u, m, !0, x) && (C ? w = e.result : E = e.result), C || (X(e, v, b, $, w, E, f, A, r), $ = w = E = null), H(e, !0, -1), D = e.input.charCodeAt(e.position)), (e.line === U || e.lineIndent > u) && D !== 0)
        T(e, "bad indentation of a mapping entry");
      else if (e.lineIndent < u)
        break;
    }
    return C && X(e, v, b, $, w, null, f, A, r), M && (e.tag = d, e.anchor = _, e.kind = "mapping", e.result = v), M;
  }
  function pt(e) {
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
      for (; A !== 0 && !z(A); )
        A === 33 && (g ? T(e, "tag suffix cannot contain exclamation marks") : (x = e.input.slice(r - 1, e.position + 1), q.test(x) || T(e, "named tag handle cannot contain such characters"), g = !0, r = e.position + 1)), A = e.input.charCodeAt(++e.position);
      f = e.input.slice(r, e.position), P.test(f) && T(e, "tag suffix cannot contain flow indicator characters");
    }
    f && !K.test(f) && T(e, "tag name cannot contain such characters: " + f);
    try {
      f = decodeURIComponent(f);
    } catch {
      T(e, "tag name is malformed: " + f);
    }
    return u ? e.tag = f : s.call(e.tagMap, x) ? e.tag = e.tagMap[x] + f : x === "!" ? e.tag = "!" + f : x === "!!" ? e.tag = "tag:yaml.org,2002:" + f : T(e, 'undeclared tag handle "' + x + '"'), !0;
  }
  function We(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 38) return !1;
    e.anchor !== null && T(e, "duplication of an anchor property"), u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !z(u) && !re(u); )
      u = e.input.charCodeAt(++e.position);
    return e.position === g && T(e, "name of an anchor node must contain at least one character"), e.anchor = e.input.slice(g, e.position), !0;
  }
  function Ze(e) {
    let u = e.input.charCodeAt(e.position);
    if (u !== 42) return !1;
    u = e.input.charCodeAt(++e.position);
    const g = e.position;
    for (; u !== 0 && !z(u) && !re(u); )
      u = e.input.charCodeAt(++e.position);
    e.position === g && T(e, "name of an alias node must contain at least one character");
    const x = e.input.slice(g, e.position);
    return s.call(e.anchorMap, x) || T(e, 'unidentified alias "' + x + '"'), e.result = e.anchorMap[x], H(e, !0, -1), !0;
  }
  function ft(e, u, g, x) {
    const f = ke(e);
    return dt(e), me(e, u), e.tag = null, e.anchor = null, e.kind = null, e.result = null, Je(e, g, x) && e.kind === "mapping" ? (ce(e), !0) : (ht(e), me(e, f), !1);
  }
  function ie(e, u, g, x, f) {
    let A, r, d = 1, _ = !1, v = !1, b = null, $, w, E;
    e.depth >= e.maxDepth && T(e, "nesting exceeded maxDepth (" + e.maxDepth + ")"), e.depth += 1, e.listener !== null && e.listener("open", e), e.tag = null, e.anchor = null, e.kind = null, e.result = null;
    const C = A = r = m === g || h === g;
    if (x && H(e, !0, -1) && (_ = !0, e.lineIndent > u ? d = 1 : e.lineIndent === u ? d = 0 : e.lineIndent < u && (d = -1)), d === 1)
      for (; ; ) {
        const M = e.input.charCodeAt(e.position), D = ke(e);
        if (_ && (M === 33 && e.tag !== null || M === 38 && e.anchor !== null) || !pt(e) && !We(e))
          break;
        b === null && (b = D), H(e, !0, -1) ? (_ = !0, r = C, e.lineIndent > u ? d = 1 : e.lineIndent === u ? d = 0 : e.lineIndent < u && (d = -1)) : r = !1;
      }
    if (r && (r = _ || f), d === 1 || m === g)
      if (a === g || l === g ? w = u : w = u + 1, E = e.position - e.lineStart, d === 1)
        if (r && (te(e, E) || Je(e, E, w)) || je(e, w))
          v = !0;
        else {
          const M = e.input.charCodeAt(e.position);
          b !== null && C && !r && M !== 124 && M !== 62 && ft(
            e,
            b,
            b.position - b.lineStart,
            w
          ) || A && Ge(e, w) || Ke(e, w) || Se(e, w) ? v = !0 : Ze(e) ? (v = !0, (e.tag !== null || e.anchor !== null) && T(e, "alias node should not have any properties")) : Be(e, w, a === g) && (v = !0, e.tag === null && (e.tag = "?")), e.anchor !== null && Q(e, e.anchor, e.result);
        }
      else d === 0 && (v = r && te(e, E));
    if (e.tag === null)
      e.anchor !== null && Q(e, e.anchor, e.result);
    else if (e.tag === "?") {
      e.result !== null && e.kind !== "scalar" && T(e, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + e.kind + '"');
      for (let M = 0, D = e.implicitTypes.length; M < D; M += 1)
        if ($ = e.implicitTypes[M], $.resolve(e.result)) {
          e.result = $.construct(e.result), e.tag = $.tag, e.anchor !== null && Q(e, e.anchor, e.result);
          break;
        }
    } else if (e.tag !== "!") {
      if (s.call(e.typeMap[e.kind || "fallback"], e.tag))
        $ = e.typeMap[e.kind || "fallback"][e.tag];
      else {
        $ = null;
        const M = e.typeMap.multi[e.kind || "fallback"];
        for (let D = 0, N = M.length; D < N; D += 1)
          if (e.tag.slice(0, M[D].tag.length) === M[D].tag) {
            $ = M[D];
            break;
          }
      }
      $ || T(e, "unknown tag !<" + e.tag + ">"), e.result !== null && $.kind !== e.kind && T(e, "unacceptable node kind for !<" + e.tag + '> tag; it should be "' + $.kind + '", not "' + e.kind + '"'), $.resolve(e.result, e.tag) ? (e.result = $.construct(e.result, e.tag), e.anchor !== null && Q(e, e.anchor, e.result)) : T(e, "cannot resolve a node with !<" + e.tag + "> explicit tag");
    }
    return e.listener !== null && e.listener("close", e), e.depth -= 1, e.tag !== null || e.anchor !== null || v;
  }
  function mt(e) {
    const u = e.position;
    let g = !1, x;
    for (e.version = null, e.checkLineBreaks = e.legacy, e.tagMap = /* @__PURE__ */ Object.create(null), e.anchorMap = /* @__PURE__ */ Object.create(null); (x = e.input.charCodeAt(e.position)) !== 0 && (H(e, !0, -1), x = e.input.charCodeAt(e.position), !(e.lineIndent > 0 || x !== 37)); ) {
      g = !0, x = e.input.charCodeAt(++e.position);
      let f = e.position;
      for (; x !== 0 && !z(x); )
        x = e.input.charCodeAt(++e.position);
      const A = e.input.slice(f, e.position), r = [];
      for (A.length < 1 && T(e, "directive name must not be less than one character in length"); x !== 0; ) {
        for (; J(x); )
          x = e.input.charCodeAt(++e.position);
        if (x === 35) {
          do
            x = e.input.charCodeAt(++e.position);
          while (x !== 0 && !G(x));
          break;
        }
        if (G(x)) break;
        for (f = e.position; x !== 0 && !z(x); )
          x = e.input.charCodeAt(++e.position);
        r.push(e.input.slice(f, e.position));
      }
      x !== 0 && ge(e), s.call(ze, A) ? ze[A](e, A, r) : fe(e, 'unknown document directive "' + A + '"');
    }
    if (H(e, !0, -1), e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 ? (e.position += 3, H(e, !0, -1)) : g && T(e, "directives end mark is expected"), ie(e, e.lineIndent - 1, m, !1, !0), H(e, !0, -1), e.checkLineBreaks && R.test(e.input.slice(u, e.position)) && fe(e, "non-ASCII line breaks are interpreted as content"), e.documents.push(e.result), e.position === e.lineStart && ye(e)) {
      e.input.charCodeAt(e.position) === 46 && (e.position += 3, H(e, !0, -1));
      return;
    }
    e.position < e.length - 1 && T(e, "end of the stream or a document separator is expected");
  }
  function Ve(e, u) {
    e = String(e), u = u || {}, e.length !== 0 && (e.charCodeAt(e.length - 1) !== 10 && e.charCodeAt(e.length - 1) !== 13 && (e += `
`), e.charCodeAt(0) === 65279 && (e = e.slice(1)));
    const g = new Y(e, u), x = e.indexOf("\0");
    for (x !== -1 && (g.position = x, T(g, "null byte is not allowed in input")), g.input += "\0"; g.input.charCodeAt(g.position) === 32; )
      g.lineIndent += 1, g.position += 1;
    for (; g.position < g.length - 1; )
      mt(g);
    return g.documents;
  }
  function Qe(e, u, g) {
    u !== null && typeof u == "object" && typeof g > "u" && (g = u, u = null);
    const x = Ve(e, g);
    if (typeof u != "function")
      return x;
    for (let f = 0, A = x.length; f < A; f += 1)
      u(x[f]);
  }
  function gt(e, u) {
    const g = Ve(e, u);
    if (g.length !== 0) {
      if (g.length === 1)
        return g[0];
      throw new i("expected a single document in the stream, but found more");
    }
  }
  return Xe.loadAll = Qe, Xe.load = gt, Xe;
}
var qt = {}, Ii;
function Xn() {
  if (Ii) return qt;
  Ii = 1;
  const t = Pe(), i = qe(), n = Qt(), o = Object.prototype.toString, s = Object.prototype.hasOwnProperty, a = 65279, l = 9, h = 10, m = 13, c = 32, p = 33, y = 34, k = 35, R = 37, P = 38, q = 39, K = 42, le = 44, G = 45, J = 58, z = 61, re = 62, lt = 63, ct = 64, Ue = 91, _e = 93, ut = 96, $e = 123, He = 124, Ae = 125, Y = {};
  Y[0] = "\\0", Y[7] = "\\a", Y[8] = "\\b", Y[9] = "\\t", Y[10] = "\\n", Y[11] = "\\v", Y[12] = "\\f", Y[13] = "\\r", Y[27] = "\\e", Y[34] = '\\"', Y[92] = "\\\\", Y[133] = "\\N", Y[160] = "\\_", Y[8232] = "\\L", Y[8233] = "\\P";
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
  function fe(r, d) {
    if (d === null) return {};
    const _ = {}, v = Object.keys(d);
    for (let b = 0, $ = v.length; b < $; b += 1) {
      let w = v[b], E = String(d[w]);
      w.slice(0, 2) === "!!" && (w = "tag:yaml.org,2002:" + w.slice(2));
      const C = r.compiledTypeMap.fallback[w];
      C && s.call(C.styleAliases, E) && (E = C.styleAliases[E]), _[w] = E;
    }
    return _;
  }
  function Q(r) {
    let d, _;
    const v = r.toString(16).toUpperCase();
    if (r <= 255)
      d = "x", _ = 2;
    else if (r <= 65535)
      d = "u", _ = 4;
    else if (r <= 4294967295)
      d = "U", _ = 8;
    else
      throw new i("code point within a string may not be greater than 0xFFFFFFFF");
    return "\\" + d + t.repeat("0", _ - v.length) + v;
  }
  const dt = 1, ce = 2;
  function ht(r) {
    this.schema = r.schema || n, this.indent = Math.max(1, r.indent || 2), this.noArrayIndent = r.noArrayIndent || !1, this.skipInvalid = r.skipInvalid || !1, this.flowLevel = t.isNothing(r.flowLevel) ? -1 : r.flowLevel, this.styleMap = fe(this.schema, r.styles || null), this.sortKeys = r.sortKeys || !1, this.lineWidth = r.lineWidth || 80, this.noRefs = r.noRefs || !1, this.noCompatMode = r.noCompatMode || !1, this.condenseFlow = r.condenseFlow || !1, this.quotingType = r.quotingType === '"' ? ce : dt, this.forceQuotes = r.forceQuotes || !1, this.replacer = typeof r.replacer == "function" ? r.replacer : null, this.implicitTypes = this.schema.compiledImplicit, this.explicitTypes = this.schema.compiledExplicit, this.tag = null, this.result = "", this.duplicates = [], this.usedDuplicates = null;
  }
  function ke(r, d) {
    const _ = t.repeat(" ", d);
    let v = 0, b = "";
    const $ = r.length;
    for (; v < $; ) {
      let w;
      const E = r.indexOf(`
`, v);
      E === -1 ? (w = r.slice(v), v = $) : (w = r.slice(v, E + 1), v = E + 1), w.length && w !== `
` && (b += _), b += w;
    }
    return b;
  }
  function me(r, d) {
    return `
` + t.repeat(" ", r.indent * d);
  }
  function ze(r, d) {
    for (let _ = 0, v = r.implicitTypes.length; _ < v; _ += 1)
      if (r.implicitTypes[_].resolve(d))
        return !0;
    return !1;
  }
  function W(r) {
    return r === c || r === l;
  }
  function oe(r) {
    return r >= 32 && r <= 126 || r >= 161 && r <= 55295 && r !== 8232 && r !== 8233 || r >= 57344 && r <= 65533 && r !== a || r >= 65536 && r <= 1114111;
  }
  function X(r) {
    return oe(r) && r !== a && // - b-char
    r !== m && r !== h;
  }
  function ge(r, d, _) {
    const v = X(r), b = v && !W(r);
    return (
      // ns-plain-safe
      (_ ? v : v && // - c-flow-indicator
      r !== le && r !== Ue && r !== _e && r !== $e && r !== Ae) && // ns-plain-char
      r !== k && // false on '#'
      !(d === J && !b) || // false on ': '
      X(d) && !W(d) && r === k || // change to true on '[^ ]#'
      d === J && b
    );
  }
  function H(r) {
    return oe(r) && r !== a && !W(r) && // - s-white
    // - (c-indicator ::=
    // “-” | “?” | “:” | “,” | “[” | “]” | “{” | “}”
    r !== G && r !== lt && r !== J && r !== le && r !== Ue && r !== _e && r !== $e && r !== Ae && // | “#” | “&” | “*” | “!” | “|” | “=” | “>” | “'” | “"”
    r !== k && r !== P && r !== K && r !== p && r !== He && r !== z && r !== re && r !== q && r !== y && // | “%” | “@” | “`”)
    r !== R && r !== ct && r !== ut;
  }
  function ye(r) {
    return !W(r) && r !== J;
  }
  function ee(r, d) {
    const _ = r.charCodeAt(d);
    let v;
    return _ >= 55296 && _ <= 56319 && d + 1 < r.length && (v = r.charCodeAt(d + 1), v >= 56320 && v <= 57343) ? (_ - 55296) * 1024 + v - 56320 + 65536 : _;
  }
  function Be(r) {
    return /^\n* /.test(r);
  }
  const Ke = 1, Se = 2, je = 3, Ge = 4, te = 5;
  function Je(r, d, _, v, b, $, w, E) {
    let C, M = 0, D = null, N = !1, U = !1;
    const Xt = v !== -1;
    let Ce = -1, Ee = H(ee(r, 0)) && ye(ee(r, r.length - 1));
    if (d || w)
      for (C = 0; C < r.length; M >= 65536 ? C += 2 : C++) {
        if (M = ee(r, C), !oe(M))
          return te;
        Ee = Ee && ge(M, D, E), D = M;
      }
    else {
      for (C = 0; C < r.length; M >= 65536 ? C += 2 : C++) {
        if (M = ee(r, C), M === h)
          N = !0, Xt && (U = U || // Foldable line = too long, and not more-indented.
          C - Ce - 1 > v && r[Ce + 1] !== " ", Ce = C);
        else if (!oe(M))
          return te;
        Ee = Ee && ge(M, D, E), D = M;
      }
      U = U || Xt && C - Ce - 1 > v && r[Ce + 1] !== " ";
    }
    return !N && !U ? Ee && !w && !b(r) ? Ke : $ === ce ? te : Se : _ > 9 && Be(r) ? te : w ? $ === ce ? te : Se : U ? Ge : je;
  }
  function pt(r, d, _, v, b) {
    r.dump = (function() {
      if (d.length === 0)
        return r.quotingType === ce ? '""' : "''";
      if (!r.noCompatMode && (Ye.indexOf(d) !== -1 || T.test(d)))
        return r.quotingType === ce ? '"' + d + '"' : "'" + d + "'";
      const $ = r.indent * Math.max(1, _), w = r.lineWidth === -1 ? -1 : Math.max(Math.min(r.lineWidth, 40), r.lineWidth - $), E = v || // No block styles in flow mode.
      r.flowLevel > -1 && _ >= r.flowLevel;
      function C(M) {
        return ze(r, M);
      }
      switch (Je(
        d,
        E,
        r.indent,
        w,
        C,
        r.quotingType,
        r.forceQuotes && !v,
        b
      )) {
        case Ke:
          return d;
        case Se:
          return "'" + d.replace(/'/g, "''") + "'";
        case je:
          return "|" + We(d, r.indent) + Ze(ke(d, $));
        case Ge:
          return ">" + We(d, r.indent) + Ze(ke(ft(d, w), $));
        case te:
          return '"' + mt(d) + '"';
        default:
          throw new i("impossible error: invalid scalar style");
      }
    })();
  }
  function We(r, d) {
    const _ = Be(r) ? String(d) : "", v = r[r.length - 1] === `
`, $ = v && (r[r.length - 2] === `
` || r === `
`) ? "+" : v ? "" : "-";
    return _ + $ + `
`;
  }
  function Ze(r) {
    return r[r.length - 1] === `
` ? r.slice(0, -1) : r;
  }
  function ft(r, d) {
    const _ = /(\n+)([^\n]*)/g;
    let v = (function() {
      let E = r.indexOf(`
`);
      return E = E !== -1 ? E : r.length, _.lastIndex = E, ie(r.slice(0, E), d);
    })(), b = r[0] === `
` || r[0] === " ", $, w;
    for (; w = _.exec(r); ) {
      const E = w[1], C = w[2];
      $ = C[0] === " ", v += E + (!b && !$ && C !== "" ? `
` : "") + ie(C, d), b = $;
    }
    return v;
  }
  function ie(r, d) {
    if (r === "" || r[0] === " ") return r;
    const _ = / [^ ]/g;
    let v, b = 0, $, w = 0, E = 0, C = "";
    for (; v = _.exec(r); )
      E = v.index, E - b > d && ($ = w > b ? w : E, C += `
` + r.slice(b, $), b = $ + 1), w = E;
    return C += `
`, r.length - b > d && w > b ? C += r.slice(b, w) + `
` + r.slice(w + 1) : C += r.slice(b), C.slice(1);
  }
  function mt(r) {
    let d = "", _ = 0;
    for (let v = 0; v < r.length; _ >= 65536 ? v += 2 : v++) {
      _ = ee(r, v);
      const b = Y[_];
      !b && oe(_) ? (d += r[v], _ >= 65536 && (d += r[v + 1])) : d += b || Q(_);
    }
    return d;
  }
  function Ve(r, d, _) {
    let v = "";
    const b = r.tag;
    for (let $ = 0, w = _.length; $ < w; $ += 1) {
      let E = _[$];
      r.replacer && (E = r.replacer.call(_, String($), E)), (g(r, d, E, !1, !1) || typeof E > "u" && g(r, d, null, !1, !1)) && (v !== "" && (v += "," + (r.condenseFlow ? "" : " ")), v += r.dump);
    }
    r.tag = b, r.dump = "[" + v + "]";
  }
  function Qe(r, d, _, v) {
    let b = "";
    const $ = r.tag;
    for (let w = 0, E = _.length; w < E; w += 1) {
      let C = _[w];
      r.replacer && (C = r.replacer.call(_, String(w), C)), (g(r, d + 1, C, !0, !0, !1, !0) || typeof C > "u" && g(r, d + 1, null, !0, !0, !1, !0)) && ((!v || b !== "") && (b += me(r, d)), r.dump && h === r.dump.charCodeAt(0) ? b += "-" : b += "- ", b += r.dump);
    }
    r.tag = $, r.dump = b || "[]";
  }
  function gt(r, d, _) {
    let v = "";
    const b = r.tag, $ = Object.keys(_);
    for (let w = 0, E = $.length; w < E; w += 1) {
      let C = "";
      v !== "" && (C += ", "), r.condenseFlow && (C += '"');
      const M = $[w];
      let D = _[M];
      r.replacer && (D = r.replacer.call(_, M, D)), g(r, d, M, !1, !1) && (r.dump.length > 1024 && (C += "? "), C += r.dump + (r.condenseFlow ? '"' : "") + ":" + (r.condenseFlow ? "" : " "), g(r, d, D, !1, !1) && (C += r.dump, v += C));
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
      throw new i("sortKeys must be a boolean or a function");
    for (let E = 0, C = w.length; E < C; E += 1) {
      let M = "";
      (!v || b !== "") && (M += me(r, d));
      const D = w[E];
      let N = _[D];
      if (r.replacer && (N = r.replacer.call(_, D, N)), !g(r, d + 1, D, !0, !0, !0))
        continue;
      const U = r.tag !== null && r.tag !== "?" || r.dump && r.dump.length > 1024;
      U && (r.dump && h === r.dump.charCodeAt(0) ? M += "?" : M += "? "), M += r.dump, U && (M += me(r, d)), g(r, d + 1, N, !0, U) && (r.dump && h === r.dump.charCodeAt(0) ? M += ":" : M += ": ", M += r.dump, b += M);
    }
    r.tag = $, r.dump = b || "{}";
  }
  function u(r, d, _) {
    const v = _ ? r.explicitTypes : r.implicitTypes;
    for (let b = 0, $ = v.length; b < $; b += 1) {
      const w = v[b];
      if ((w.instanceOf || w.predicate) && (!w.instanceOf || typeof d == "object" && d instanceof w.instanceOf) && (!w.predicate || w.predicate(d))) {
        if (_ ? w.multi && w.representName ? r.tag = w.representName(d) : r.tag = w.tag : r.tag = "?", w.represent) {
          const E = r.styleMap[w.tag] || w.defaultStyle;
          let C;
          if (o.call(w.represent) === "[object Function]")
            C = w.represent(d, E);
          else if (s.call(w.represent, E))
            C = w.represent[E](d, E);
          else
            throw new i("!<" + w.tag + '> tag resolver accepts not "' + E + '" style');
          r.dump = C;
        }
        return !0;
      }
    }
    return !1;
  }
  function g(r, d, _, v, b, $, w) {
    r.tag = null, r.dump = _, u(r, _, !1) || u(r, _, !0);
    const E = o.call(r.dump), C = v;
    v && (v = r.flowLevel < 0 || r.flowLevel > d);
    const M = E === "[object Object]" || E === "[object Array]";
    let D, N;
    if (M && (D = r.duplicates.indexOf(_), N = D !== -1), (r.tag !== null && r.tag !== "?" || N || r.indent !== 2 && d > 0) && (b = !1), N && r.usedDuplicates[D])
      r.dump = "*ref_" + D;
    else {
      if (M && N && !r.usedDuplicates[D] && (r.usedDuplicates[D] = !0), E === "[object Object]")
        v && Object.keys(r.dump).length !== 0 ? (e(r, d, r.dump, b), N && (r.dump = "&ref_" + D + r.dump)) : (gt(r, d, r.dump), N && (r.dump = "&ref_" + D + " " + r.dump));
      else if (E === "[object Array]")
        v && r.dump.length !== 0 ? (r.noArrayIndent && !w && d > 0 ? Qe(r, d - 1, r.dump, b) : Qe(r, d, r.dump, b), N && (r.dump = "&ref_" + D + r.dump)) : (Ve(r, d, r.dump), N && (r.dump = "&ref_" + D + " " + r.dump));
      else if (E === "[object String]")
        r.tag !== "?" && pt(r, r.dump, d, $, C);
      else {
        if (E === "[object Undefined]")
          return !1;
        if (r.skipInvalid) return !1;
        throw new i("unacceptable kind of an object to dump " + E);
      }
      if (r.tag !== null && r.tag !== "?") {
        let U = encodeURI(
          r.tag[0] === "!" ? r.tag.slice(1) : r.tag
        ).replace(/!/g, "%21");
        r.tag[0] === "!" ? U = "!" + U : U.slice(0, 18) === "tag:yaml.org,2002:" ? U = "!!" + U.slice(18) : U = "!<" + U + ">", r.dump = U + " " + r.dump;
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
    const _ = new ht(d);
    _.noRefs || x(r, _);
    let v = r;
    return _.replacer && (v = _.replacer.call({ "": v }, "", v)), g(_, 0, v, !0, !0) ? _.dump + `
` : "";
  }
  return qt.dump = A, qt;
}
var Li;
function er() {
  if (Li) return B;
  Li = 1;
  const t = Qn(), i = Xn();
  function n(o, s) {
    return function() {
      throw new Error("Function yaml." + o + " is removed in js-yaml 4. Use yaml." + s + " instead, which is now safe by default.");
    };
  }
  return B.Type = j(), B.Schema = Zi(), B.FAILSAFE_SCHEMA = en(), B.JSON_SCHEMA = sn(), B.CORE_SCHEMA = an(), B.DEFAULT_SCHEMA = Qt(), B.load = t.load, B.loadAll = t.loadAll, B.dump = i.dump, B.YAMLException = qe(), B.types = {
    binary: un(),
    float: on(),
    map: Xi(),
    null: tn(),
    pairs: hn(),
    set: pn(),
    timestamp: ln(),
    bool: nn(),
    int: rn(),
    merge: cn(),
    omap: dn(),
    seq: Qi(),
    str: Vi()
  }, B.safeLoad = n("safeLoad", "load"), B.safeLoadAll = n("safeLoadAll", "loadAll"), B.safeDump = n("safeDump", "dump"), B;
}
var tr = er();
const ir = /* @__PURE__ */ Zn(tr), {
  Type: kr,
  Schema: Sr,
  FAILSAFE_SCHEMA: Cr,
  JSON_SCHEMA: fn,
  CORE_SCHEMA: Er,
  DEFAULT_SCHEMA: Tr,
  load: nr,
  loadAll: Or,
  dump: rr,
  YAMLException: Mr,
  types: Rr,
  safeLoad: Dr,
  safeLoadAll: Ir,
  safeDump: Lr
} = ir, de = (t) => rr(t, { schema: fn, noRefs: !0, lineWidth: -1 });
function Oe(t, i = !1) {
  const n = t.trim() ? nr(t, { schema: fn }) : [], s = (Array.isArray(n) ? n : [n]).map((a) => {
    if (i && typeof a == "string" && /{{|{%/.test(a))
      return { condition: "template", value_template: a };
    if (!a || typeof a != "object" || Array.isArray(a))
      throw new V(
        i ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions."
      );
    return a;
  });
  try {
    JSON.stringify(s, (a, l) => {
      if (typeof l == "number" && !Number.isFinite(l)) throw new TypeError();
      return l;
    });
  } catch {
    throw new V("Remove circular references and non-finite numbers from the YAML.");
  }
  return s;
}
class V extends Error {
}
function mn(t, i = 0) {
  if (t instanceof Error) return t.message;
  if (typeof t == "string") return t;
  if (t && typeof t == "object" && i < 3) {
    const n = t, o = mn(n.message ?? n.error ?? n.reason, i + 1), s = typeof n.code == "string" ? n.code : "";
    if (s && o) return `${o} (${s})`;
    if (o || s) return o || s;
    try {
      return JSON.stringify(t);
    } catch {
      return "";
    }
  }
  return "";
}
const or = (t) => {
  const i = mn(t) || "No details were returned.", n = i.toLowerCase();
  let o = "Home Assistant couldn’t save this deferred action.";
  return /revision/.test(n) ? o = "This action changed elsewhere. Close the editor, reopen it, and try again." : /permission|unauthorized|admin/.test(n) ? o = "You need administrator access to manage deferred actions." : /job_key|same key/.test(n) ? o = "Check that the job key is available." : /valid_until/.test(n) ? o = "‘Don’t run after’ must be later than the scheduled time." : /invalid_time|execution time|execute_at/.test(n) ? o = "Check the scheduled time and time zone." : /storage|disk/.test(n) ? o = "Home Assistant couldn’t confirm the save. Check storage before trying again." : /condition/.test(n) ? o = "One or more conditions are incomplete or invalid." : /sequence|action/.test(n) && (o = "The action sequence is incomplete or invalid."), { message: o, details: i };
}, sr = (t) => {
  if (t instanceof V) return { message: t.message };
  const i = or(t);
  return {
    message: i.message,
    ...i.details === i.message ? {} : { details: i.details }
  };
}, ar = {
  action: { action: {} },
  condition: { condition: {} },
  target: { target: {} },
  entity: { entity: { multiple: !0 } }
};
async function lr(t) {
  if (!t.loadFragmentTranslation) return !1;
  try {
    return await Promise.all([
      t.loadFragmentTranslation("config"),
      t.loadBackendTranslation?.("services"),
      t.loadBackendTranslation?.("selector")
    ]), customElements.get("ha-selector") || await (await window.loadCardHelpers?.())?.createCardElement({ type: "entities", entities: [] })?.constructor.getConfigElement?.(), !!customElements.get("ha-selector");
  } catch {
    return !1;
  }
}
const nt = /* @__PURE__ */ new WeakMap();
function cr(t) {
  return nt.has(t) || nt.set(t, structuredClone(t)), nt.get(t);
}
function ur(t) {
  const i = structuredClone(t);
  return t && nt.set(i, t), i;
}
function et(t, i, n, o, s) {
  return S`<ha-selector
    .hass=${t}
    .narrow=${s}
    .selector=${ar[i]}
    .name=${i}
    .value=${cr(n)}
    @value-changed=${(a) => {
    a.stopPropagation(), o(ur(a.detail.value));
  }}
  ></ha-selector>`;
}
const dr = (t) => t ? Array.isArray(t) ? t : [t] : [];
function Ni(t, i, n) {
  const o = [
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
  return S`<div class="fallback-target">
    ${o.map(([s, a, l]) => {
    const h = dr(i[s]), m = new Map(h.map((c) => [c, c]));
    for (const [c, p] of l) c && p && m.set(c, p);
    return m.size ? S`<label
        >${a}<select
          multiple
          @change=${(c) => {
      const p = Array.from(
        c.currentTarget.selectedOptions,
        (k) => k.value
      ), y = { ...i };
      p.length ? y[s] = p : delete y[s], n(y);
    }}
        >
          ${Array.from(
      m,
      ([c, p]) => S`<option value=${c} .selected=${h.includes(c)}>${p} (${c})</option>`
    )}
        </select></label
      >` : O;
  })}
  </div>`;
}
function Ut(t, i = Date.now()) {
  const n = Math.round((new Date(t).getTime() - i) / 1e3), o = Math.abs(n), [s, a] = o >= 86400 ? [Math.round(o / 86400), "day"] : o >= 3600 ? [Math.round(o / 3600), "hour"] : o >= 60 ? [Math.round(o / 60), "minute"] : [o, "second"];
  return `${n < 0 ? "overdue by" : "in"} ${s} ${a}${s === 1 ? "" : "s"}`;
}
const ne = (t, i) => new Intl.DateTimeFormat(void 0, {
  dateStyle: "medium",
  timeStyle: "short",
  ...i ? { timeZone: i } : {}
}).format(new Date(t)), Fi = (t, i) => {
  const n = i.formatToParts(t), o = (s) => n.find((a) => a.type === s)?.value ?? "";
  return `${o("year")}-${o("month")}-${o("day")}`;
}, hr = (t, i = /* @__PURE__ */ new Date(), n = "UTC") => {
  if (!t.length) return [];
  const o = [...t].sort(zt), s = new Intl.DateTimeFormat("en-CA", {
    timeZone: n,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }), a = Fi(i, s), [l, h, m] = a.split("-").map(Number), c = new Date(Date.UTC(l, h - 1, m + 1)).toISOString().slice(0, 10);
  let p = !1;
  const y = /* @__PURE__ */ new Map();
  for (const k of o) {
    const R = new Date(k.execute_at);
    let P;
    if (k.status === "executing") P = "Running";
    else if (k.status === "paused") P = "Paused";
    else if (R.getTime() < i.getTime()) P = "Overdue";
    else if (!p)
      P = "Next", p = !0;
    else {
      const K = Fi(R, s);
      P = K === a ? "Later today" : K === c ? "Tomorrow" : "Later";
    }
    const q = y.get(P);
    q ? q.push(k) : y.set(P, [k]);
  }
  return ["Running", "Paused", "Overdue", "Next", "Later today", "Tomorrow", "Later"].flatMap(
    (k) => y.has(k) ? [{ label: k, jobs: y.get(k) }] : []
  );
}, pr = (t, i) => {
  const n = i.trim().toLocaleLowerCase();
  return n ? [
    t.name,
    t.description,
    t.job_key,
    ...t.tags,
    ...t.target_entities,
    ...t.explicit_target_entities
  ].filter(Boolean).some((o) => String(o).toLocaleLowerCase().includes(n)) : !0;
}, Pi = (t) => t.status === "completed" ? t.terminal_reason || "Script finished" : t.status === "cancelled" ? /replac/i.test(t.terminal_reason ?? "") ? "Replaced by another scheduled action" : t.terminal_reason || "Cancelled before it ran" : t.status === "missed" ? t.terminal_reason || "Missed its run window" : t.status === "skipped" ? /condition/i.test(t.terminal_reason ?? "") ? "Skipped because conditions were not met" : t.terminal_reason || "Skipped" : t.status === "expired" ? "Expired after its ‘don’t run after’ time" : t.status === "failed" ? /interrupt|restart|shutdown/i.test(`${t.terminal_reason ?? ""} ${t.last_error ?? ""}`) ? "Interrupted while running" : "Failed while running" : t.status, qi = (t) => typeof t.action == "string" || typeof t.service == "string" ? "service call" : t.if ? "If / Then" : t.choose ? "Choose" : t.repeat ? "Repeat" : t.parallel ? "Parallel" : t.delay !== void 0 ? "Delay" : t.wait_template ? "Wait for template" : "advanced action", fr = (t) => {
  if (!t.length) return "No actions configured";
  if (t.length === 1) {
    const n = t[0], o = n.action ?? n.service;
    return typeof o == "string" ? `Run ${o}` : `Run ${qi(n)} block`;
  }
  const i = t.map(qi);
  return `Run ${t.length} steps (${i.slice(0, 3).join(", ")}${i.length > 3 ? ", …" : ""}) in order`;
}, Ht = (t) => {
  const i = t.runFor ? `Run ${t.runFor.start}, then ${t.runFor.end} after ${t.runFor.duration}` : fr(t.sequence), n = t.hasConditions ? ` Conditions are checked at run time; if unmet, ${t.conditionFailure === "fail" ? "the job fails" : t.conditionFailure === "cancel" ? "the job is cancelled" : "this run is skipped"}.` : "", o = `${t.overdue ? ` ${t.overdue}.` : ""}${t.validUntil ? ` It will not run after ${t.validUntil}.` : ""}`;
  return `${t.when}: ${i}.${n}${o}`;
}, mr = [5, 15, 30, 60], Yt = (t) => t?.explicit_target_entities ?? [], Z = (t) => ["completed", "cancelled", "failed", "missed", "skipped", "expired"].includes(t), Ui = (t) => {
  const i = t.overdue_policy ? "job override" : "inherited";
  return t.effective_overdue_policy === "execute_within_grace" ? `Run only if at most ${t.effective_overdue_grace_minutes} minutes late (${i})` : `${t.effective_overdue_policy === "execute" ? "Run when Home Assistant comes back" : "Don’t run"} (${i})`;
};
function Hi(t, i) {
  const n = Date.parse(t) - Date.parse(i);
  if (n || t === i) return n;
  const o = (s) => Number((s.match(/\.\d{3}(\d{1,3})/)?.[1] ?? "").padEnd(3, "0"));
  return o(t) - o(i);
}
function zt(t, i) {
  const n = Z(t.status), o = Z(i.status);
  if (n !== o) return n ? 1 : -1;
  const s = (l) => l.completed_at || l.modified_at || l.execute_at;
  return (n ? Hi(s(i), s(t)) : Hi(t.execute_at, i.execute_at)) || t.id.localeCompare(i.id);
}
const gr = (t) => new Intl.DateTimeFormat("en-GB", {
  timeZone: t,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
}), Bt = (t, i) => {
  const n = gr(i).formatToParts(t), o = (s) => Number(n.find((a) => a.type === s)?.value);
  return { year: o("year"), month: o("month"), day: o("day"), hour: o("hour"), minute: o("minute"), second: o("second") };
}, yr = (t) => {
  const i = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (!i) throw new RangeError("Invalid local date/time");
  const n = { year: Number(i[1]), month: Number(i[2]), day: Number(i[3]), hour: Number(i[4]), minute: Number(i[5]), second: Number(i[6] ?? 0) }, o = new Date(Date.UTC(n.year, n.month - 1, n.day, n.hour, n.minute, n.second));
  if (o.getUTCFullYear() !== n.year || o.getUTCMonth() + 1 !== n.month || o.getUTCDate() !== n.day || o.getUTCHours() !== n.hour || o.getUTCMinutes() !== n.minute || o.getUTCSeconds() !== n.second) throw new RangeError("Invalid local date/time");
  return n;
}, vr = (t, i) => t.year === i.year && t.month === i.month && t.day === i.day && t.hour === i.hour && t.minute === i.minute && t.second === i.second, Yi = (t) => Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second), tt = (t) => String(t).padStart(2, "0"), br = 3600 * 1e3, xr = (t, i) => {
  const n = Yi(t), o = /* @__PURE__ */ new Set();
  for (let s = -48; s <= 48; s += 6) {
    const a = n + s * br;
    o.add(Yi(Bt(new Date(a), i)) - a);
  }
  return [...new Set([...o].map((s) => n - s).filter((s) => vr(Bt(new Date(s), i), t)))].sort((s, a) => s - a);
}, ve = (t, i) => {
  const n = new Date(t);
  if (Number.isNaN(n.getTime())) throw new RangeError("Invalid timestamp");
  const o = Bt(n, i);
  return `${o.year}-${tt(o.month)}-${tt(o.day)}T${tt(o.hour)}:${tt(o.minute)}`;
}, zi = (t, i) => {
  const n = xr(yr(t), i);
  if (!n.length) throw new RangeError("This wall-clock time does not exist in the selected timezone");
  if (n.length > 1) throw new RangeError("This wall-clock time occurs twice because the clocks change; use an explicit-offset API timestamp to choose the intended occurrence");
  return new Date(n[0]).toISOString();
};
var wr = Object.defineProperty, _r = Object.getOwnPropertyDescriptor, L = (t, i, n, o) => {
  for (var s = o > 1 ? void 0 : o ? _r(i, n) : i, a = t.length - 1, l; a >= 0; a--)
    (l = t[a]) && (s = (o ? l(i, n, s) : l(s)) || s);
  return o && s && wr(i, n, s), s;
};
const Bi = {
  "light.turn_on": "light.turn_off",
  "switch.turn_on": "switch.turn_off",
  "fan.turn_on": "fan.turn_off",
  "input_boolean.turn_on": "input_boolean.turn_off",
  "media_player.media_play": "media_player.media_pause"
};
let I = class extends Re {
  constructor() {
    super(...arguments), this.jobs = [], this.summary = { pending: 0, paused: 0, failed: 0 }, this.tab = "Active", this.creationKind = "later", this.scheduleMode = "delay", this.narrow = !1, this.visualActions = [], this.resolutionEntities = [], this.actionYaml = "", this.conditionMode = "visual", this.visualConditions = [], this.conditionsYaml = "", this.conditionFailure = "skip", this.overduePolicy = "", this.overdueGraceMinutes = "", this.validUntil = "", this.editTime = "", this.runForTarget = {}, this.runForStart = "light.turn_on", this.runForEnd = "light.turn_off", this.jobKey = "", this.previewDelay = 20, this.previewUnit = "minutes", this.saving = !1, this.operations = /* @__PURE__ */ new Set(), this.quarantined = 0, this.refreshAgain = !1, this.waitingForSocket = !1, this.onDisconnected = () => {
      this.resetSession(), this.waitingForSocket = !0;
    }, this.onReady = () => {
      this.waitingForSocket && (this.waitingForSocket = !1, this.initialize(this.connectionGeneration));
    }, this.search = "", this.tagFilter = "", this.dialogs = new yn(), this.connectionGeneration = 0, this.refreshing = !1, this.bufferedPush = [];
  }
  connectedCallback() {
    super.connectedCallback(), this.panelSize = new ResizeObserver(() => {
      const { left: t, right: i } = this.getBoundingClientRect();
      this.style.setProperty("--panel-left", Math.max(0, t) + "px"), this.style.setProperty(
        "--panel-right",
        Math.max(0, document.documentElement.clientWidth - i) + "px"
      );
    }), this.panelSize.observe(this), this.clock = window.setInterval(() => this.requestUpdate(), 1e3), this.hasUpdated && this.bindConnection();
  }
  disconnectedCallback() {
    this.detachConnection(), this.panelSize?.disconnect(), this.clock && window.clearInterval(this.clock), this.clock = void 0, window.clearTimeout(this.editorTimer), super.disconnectedCallback();
  }
  firstUpdated() {
    this.bindConnection(), this.prepareEditors();
  }
  async prepareEditors() {
    let t;
    try {
      this.nativeReady = await Promise.race([
        lr(this.hass),
        new Promise((i) => {
          t = window.setTimeout(() => i(!1), 1e4);
        })
      ]);
    } finally {
      window.clearTimeout(t);
    }
    !this.nativeReady && this.editor && (this.editor = { ...this.editor, mode: "yaml" }, this.conditionMode = "yaml");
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
    this.shadowRoot && this.dialogs.update(this.shadowRoot), t.has("hass") && this.trackedConnection !== this.hass?.connection && this.bindConnection(), ["editor", "creationKind", "conditionMode", "nativeReady"].some((i) => t.has(i)) && (window.clearTimeout(this.editorTimer), !(!this.editor || !this.nativeReady) && (this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const i = this.renderRoot.querySelectorAll("ha-selector");
      Array.from(i).some((n) => !customElements.get("ha-selector-" + n.name)) && (this.editor.mode === "visual" && this.switchActionMode(), this.conditionMode === "visual" && this.switchConditionMode(), this.nativeReady = !1);
    }, 1e4)));
  }
  resetSession() {
    this.connectionGeneration += 1, clearTimeout(this.retryPanel), this.retryPanel = void 0, this.waitingForSocket = !1, this.unsubscribe = void 0, this.refreshing = !1, this.refreshAgain = !1, this.bufferedPush = [];
  }
  detachConnection() {
    this.trackedConnection?.removeEventListener?.("ready", this.onReady), this.trackedConnection?.removeEventListener?.("disconnected", this.onDisconnected), this.trackedConnection = void 0, this.unsubscribe && Promise.resolve(this.unsubscribe()).catch(() => {
    }), this.resetSession();
  }
  bindConnection() {
    this.detachConnection(), !(!this.isConnected || !this.hass?.connection) && (this.trackedConnection = this.hass.connection, this.trackedConnection.addEventListener?.("ready", this.onReady), this.trackedConnection.addEventListener?.("disconnected", this.onDisconnected), this.waitingForSocket = this.trackedConnection.connected === !1, this.waitingForSocket || this.initialize(this.connectionGeneration));
  }
  async initialize(t, i = 0) {
    this.refreshing = !0;
    try {
      const n = await this.hass.callWS({ type: "get_panels" });
      if (t !== this.connectionGeneration) return;
      if (!n["deferred-actions"]) {
        if (i >= 28)
          throw new V("Deferred Actions is unavailable. Check integration setup.");
        this.retryPanel = setTimeout(
          () => {
            this.initialize(t, i + 1);
          },
          Math.min(250 * 2 ** i, 5e3)
        );
        return;
      }
      const o = await Wn(this.hass, (s) => {
        t === this.connectionGeneration && this.handlePush(s);
      });
      if (t !== this.connectionGeneration) {
        await o();
        return;
      }
      this.unsubscribe = o;
    } catch (n) {
      t === this.connectionGeneration && (this.refreshing = !1, this.setError(n));
      return;
    }
    this.refreshing = !1, await this.refresh();
  }
  async refresh() {
    if (this.refreshing) {
      this.refreshAgain = !0;
      return;
    }
    this.refreshing = !0;
    const t = this.connectionGeneration;
    try {
      const i = await Bn(this.hass);
      if (t !== this.connectionGeneration) return;
      this.jobs = i.jobs, this.quarantined = i.quarantined ?? 0, this.selected && (this.selected = i.jobs.find((n) => n.id === this.selected?.id)), this.recalculate();
    } catch (i) {
      t === this.connectionGeneration && this.setError(i);
    } finally {
      if (t === this.connectionGeneration) {
        this.refreshing = !1;
        const i = this.bufferedPush.splice(0), n = this.refreshAgain || i.some((o) => o.event === "history_cleaned");
        this.refreshAgain = !1;
        for (const o of i) o.event !== "history_cleaned" && this.applyPush(o);
        n && this.refresh();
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
    const t = this.jobs.filter((i) => i.status === "pending").sort(zt);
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
      (t) => this.tab === "All" || this.tab === "Active" && ["pending", "executing"].includes(t.status) || this.tab === "Paused" && t.status === "paused" || this.tab === "Failed" && t.status === "failed" || this.tab === "History" && Z(t.status)
    ).filter((t) => pr(t, this.search)).filter((t) => !this.tagFilter || t.tags.includes(this.tagFilter)).sort(zt);
  }
  get timeZone() {
    return this.hass?.config?.time_zone ?? "UTC";
  }
  async operate(t, i, n = {}) {
    if (this.menuJobId = void 0, ["cancel", "delete", "execute_now", "stop"].includes(t)) {
      this.confirmAction = { operation: t, job: i };
      return;
    }
    await this.performOperation(t, i, n);
  }
  async performOperation(t, i, n = {}) {
    const o = t + "/" + i.id;
    if (!this.operations.has(o)) {
      this.operations = new Set(this.operations).add(o), this.error = void 0, this.errorDetails = void 0;
      try {
        await Jn(this.hass, t, i.id, { ...n, expected_revision: i.revision }), t === "delete" && (this.selected = void 0);
      } catch (s) {
        this.setError(s);
      } finally {
        const s = new Set(this.operations);
        s.delete(o), this.operations = s;
      }
    }
  }
  setError(t) {
    const i = sr(t);
    this.error = i.message, this.errorDetails = i.details;
  }
  openEditor(t) {
    const i = t?.sequence ?? [];
    this.visualActions = structuredClone(i), this.actionYaml = de(i), this.visualConditions = structuredClone(t?.conditions ?? []), this.conditionMode = this.nativeReady === !1 ? "yaml" : "visual", this.conditionsYaml = t?.conditions.length ? de(t.conditions) : "", this.runForTarget = {}, this.runForStart = this.hass.services?.light?.turn_on ? "light.turn_on" : "switch.turn_on", this.runForEnd = Bi[this.runForStart] ?? "", this.resolutionEntities = [...Yt(t)], this.conditionFailure = t?.condition_failure ?? "skip", this.overduePolicy = t?.overdue_policy ?? "", this.overdueGraceMinutes = t?.overdue_grace ? String(t.effective_overdue_grace_minutes) : "", this.validUntil = t?.valid_until ? ve(t.valid_until, this.timeZone) : "", this.editTime = t ? ve(t.execute_at, this.timeZone) : "", this.scheduleMode = t ? "absolute" : "delay", this.creationKind = "later", this.jobKey = t?.job_key ?? "", this.previewDelay = 20, this.previewUnit = "minutes", this.editor = { job: t, mode: this.nativeReady === !1 ? "yaml" : "visual" }, this.menuJobId = void 0, this.error = void 0, this.errorDetails = void 0;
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
    return this.menuJobId !== t.id ? O : S`<div class="menu" @click=${(i) => i.stopPropagation()}>
      <button
        @click=${() => {
      this.selected = t, this.menuJobId = void 0;
    }}
      >
        <ha-icon icon="mdi:information-outline"></ha-icon>View details
      </button>
      ${["pending", "paused"].includes(t.status) ? S` <button @click=${() => this.openEditor(t)}>
              <ha-icon icon="mdi:pencil-outline"></ha-icon>Edit
            </button>
            <button
              @click=${() => {
      this.quickDialog = { job: t, kind: "reschedule" }, this.menuJobId = void 0;
    }}
            >
              <ha-icon icon="mdi:calendar-clock"></ha-icon>Reschedule
            </button>
            ${t.status === "pending" ? S`<button
                  @click=${() => {
      this.quickDialog = { job: t, kind: "snooze" }, this.menuJobId = void 0;
    }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Snooze
                </button>` : S`<button
                  @click=${() => {
      this.quickDialog = { job: t, kind: "extend" }, this.menuJobId = void 0;
    }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend
                </button>`}` : O}
      ${["pending", "paused", "failed", "missed"].includes(t.status) ? S`<button @click=${() => this.operate("execute_now", t)}>
            <ha-icon icon="mdi:play"></ha-icon>Run now
          </button>` : O}
      <button
        @click=${() => {
      this.quickDialog = { job: t, kind: "duplicate" }, this.menuJobId = void 0;
    }}
      >
        <ha-icon icon=${Z(t.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon
        >${Z(t.status) ? "Schedule again" : "Duplicate"}
      </button>
      ${["pending", "paused"].includes(t.status) ? S`<button class="warning" @click=${() => this.operate("cancel", t)}>
            <ha-icon icon="mdi:cancel"></ha-icon>Cancel
          </button>` : O}
      ${t.status !== "executing" ? S`<button class="danger" @click=${() => this.operate("delete", t)}>
            <ha-icon icon="mdi:delete-outline"></ha-icon>Delete
          </button>` : O}
    </div>`;
  }
  renderTime(t) {
    if (t.status === "pending")
      return S`${ne(t.execute_at, this.timeZone)} · ${Ut(t.execute_at)}`;
    if (Z(t.status)) {
      const i = t.completed_at || t.modified_at;
      return S`${t.completed_at ? "Finished" : "Last updated"} ${ne(i, this.timeZone)}`;
    }
    return S`Scheduled for ${ne(t.execute_at, this.timeZone)}`;
  }
  renderJob(t) {
    const i = this.primaryOperation(t);
    return S`<article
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
          ${t.status !== "pending" ? S`<span class="status ${t.status}">${t.status}</span>` : O}
        </div>
        <div class="time">${this.renderTime(t)}</div>
        ${t.needs_review && ["pending", "paused"].includes(t.status) ? S`<p class="review">Review the actions and save to confirm who should run them.</p>` : O}
        ${t.waiting_for_targets ? S`<p>Waiting for targets to become available</p>` : O}
        <p>${t.action_summary}</p>
        ${Z(t.status) || t.status === "failed" ? S`<p class="compact outcome">${Pi(t)}</p>` : t.terminal_reason ? S`<p class="compact">${t.terminal_reason}</p>` : O}
        ${t.last_error ? S`<div class="error compact">${t.last_error}</div>` : O}
      </div>
      <div class="row-actions" @click=${(n) => n.stopPropagation()}>
        ${i ? S`<button
              class="quiet"
              ?disabled=${this.operations.has(i.operation + "/" + t.id)}
              @click=${() => i.operation === "duplicate" ? this.quickDialog = { job: t, kind: "duplicate" } : this.operate(i.operation, t)}
            >
              <ha-icon icon=${i.icon}></ha-icon>${i.label}
            </button>` : O}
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
    return S`<div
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
            <span>Scheduled</span><strong>${ne(t.execute_at, this.timeZone)}</strong
            ><small
              >${t.status === "pending" ? Ut(t.execute_at) : Z(t.status) ? this.renderTime(t) : ""}</small
            >
          </div>
          <div>
            <span>Outcome / action</span
            ><strong
              >${Z(t.status) || t.status === "failed" ? Pi(t) : t.action_summary}</strong
            >
          </div>
        </section>
        ${!this.editor && !this.quickDialog && !this.confirmAction ? this.renderError() : O}
        <section class="preview">
          <ha-icon icon="mdi:eye-outline"></ha-icon>
          <div>
            <strong>What will happen</strong
            ><span
              >${Ht({
      sequence: t.sequence,
      when: `At ${ne(t.execute_at, this.timeZone)}`,
      hasConditions: t.has_conditions,
      conditionFailure: t.condition_failure,
      overdue: Ui(t),
      validUntil: t.valid_until ? ne(t.valid_until, this.timeZone) : void 0
    })}</span
            >
          </div>
        </section>
        ${t.description ? S`<p>${t.description}</p>` : O}
        <div class="detail-actions">
          ${t.status === "executing" ? S`<button @click=${() => this.operate("stop", t)}>Stop</button>` : O}
          ${["pending", "paused"].includes(t.status) ? S`<button class="primary" @click=${() => this.openEditor(t)}>Edit action</button
                ><button
                  @click=${() => {
      this.quickDialog = { job: t, kind: "reschedule" };
    }}
                >
                  Change time
                </button>` : O}
        </div>
        ${t.status === "pending" ? S`<div class="snooze">
              <span>Snooze</span>
              <div class="chips">
                ${mr.map(
      (i) => S`<button @click=${() => this.operate("snooze", t, { duration: { minutes: i } })}>
                      +${i < 60 ? `${i} min` : "1 hour"}
                    </button>`
    )}
              </div>
              <button
                class="link"
                @click=${() => {
      this.quickDialog = { job: t, kind: "snooze" };
    }}
              >
                Custom
              </button>
            </div>` : O}
        <details>
          <summary>Additional information</summary>
          <dl>
            ${Object.entries({
      "Job ID": t.id,
      Status: t.status,
      "Scheduled UTC": t.execute_at,
      "Don’t run after": t.valid_until ? `${ne(t.valid_until, this.timeZone)} (${t.valid_until})` : "—",
      Conditions: t.has_conditions ? `Yes — ${t.condition_failure === "skip" ? "skip this run" : t.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met` : "None",
      "Overdue behavior": Ui(t),
      Created: t.created_at,
      Modified: t.modified_at,
      Completed: t.completed_at || "—",
      Source: t.source,
      "Job key": t.job_key || "—",
      Tags: t.tags.join(", ") || "—",
      "Resolved targets": t.target_entities.join(", ") || "—",
      "Resolution hints": Yt(t).join(", ") || "—",
      Revision: String(t.revision),
      "Terminal reason": t.terminal_reason || "—",
      "Last error": t.last_error || "—"
    }).map(
      ([i, n]) => S`<dt>${i}</dt>
                  <dd>${n}</dd>`
    )}
          </dl>
        </details>
        <details>
          <summary>Action sequence YAML</summary>
          <pre>${de(t.sequence)}</pre>
        </details>
        ${t.has_conditions ? S`<details>
              <summary>Execution conditions YAML</summary>
              <pre>${de(t.conditions)}</pre>
            </details>` : O}
        <details>
          <summary>Attribution and diagnostics</summary>
          <pre>${JSON.stringify(t.attribution, null, 2)}</pre>
          ${Object.keys(t.linkage).length ? S`<pre>${JSON.stringify(t.linkage, null, 2)}</pre>` : O}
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
    if (this.scheduleMode === "absolute") return "Date & time";
    const t = this.previewDelay === 1 ? this.previewUnit.replace(/s$/, "") : this.previewUnit;
    return `In ${this.previewDelay} ${t}`;
  }
  renderEditor() {
    const t = this.editor?.job, i = !t && this.creationKind === "run_for";
    return S`<div class="overlay">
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
        <div class="editor-body">
          ${this.nativeReady === !1 ? S`<p role="status">
                Home Assistant’s editors are unavailable. Use YAML or select targets below.
              </p>` : O}
          ${t ? O : S`<div class="segmented creation-kind">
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
            >Name<input name="name" required .value=${t?.name ?? ""} placeholder="Turn off office heater"
          /></label>
          ${i ? this.renderRunForFields() : S`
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
                  ${this.editor?.mode === "visual" ? this.nativeReady ? et(
      this.hass,
      "action",
      this.visualActions,
      (n) => {
        (!n || Array.isArray(n)) && (this.visualActions = n ?? []);
      },
      this.narrow
    ) : S`<p role="status">Loading Home Assistant editors…</p>` : S`<label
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
                  ${this.nativeReady === !1 ? this.renderFallbackTargets() : O}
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
              ${!t && this.jobKey.trim() ? S`<label
                    >When another action has this job key<select name="conflict_mode">
                      <option value="keep_all">Keep both actions</option>
                      <option value="replace_same_key">Replace the existing action</option>
                      <option value="cancel_same_key">Cancel the existing action</option>
                      <option value="reject_same_key">Do not create this action</option>
                    </select></label
                  >` : O}
              <label
                >Tags<input
                  name="tags"
                  .value=${t?.tags.join(", ") ?? ""}
                  placeholder="heating, office"
                /><small>Separate tags with commas.</small></label
              >
              ${i ? O : S`<div class="hints">
                    Resolution entity hints
                    ${this.nativeReady ? et(
      this.hass,
      "entity",
      this.resolutionEntities,
      (n) => {
        this.resolutionEntities = n ?? [];
      },
      this.narrow
    ) : S`<input
                          aria-label="Resolution entity hints"
                          .value=${this.resolutionEntities.join(", ")}
                          @change=${(n) => {
      this.resolutionEntities = n.currentTarget.value.split(",").map((o) => o.trim()).filter(Boolean);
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
              Cancel</button
            ><button class="primary" ?disabled=${this.saving}>${t ? "Save" : "Create"}</button>
          </div>
        </footer>
      </form>
    </div>`;
  }
  renderScheduleFields() {
    return this.editor?.job ? S`<section class="editor-section schedule-editor">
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
      </section>` : S`<section class="editor-section schedule-editor">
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
      ${this.scheduleMode === "delay" ? S`<div class="delay-row">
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
      (t) => S`<button
                    type="button"
                    class=${this.previewUnit === "minutes" && this.previewDelay === t ? "active" : ""}
                    @click=${() => {
        this.previewDelay = t, this.previewUnit = "minutes";
      }}
                  >
                    ${t < 60 ? `${t} min` : "1 hour"}
                  </button>`
    )}
            </div>` : S`<div class="two">
            <label>Date<input name="date" type="date" required /></label
            ><label>Time<input name="time" type="time" required /></label>
          </div>`}
    </section>`;
  }
  renderRunForFields() {
    return S`<section class="editor-section run-for-editor">
      <div class="section-head">
        <div>
          <h3>Run for</h3>
          <small>Start something now, then automatically stop or reverse it later.</small>
        </div>
        <span class="section-status">${this.previewDelay} ${this.previewUnit}</span>
      </div>
      <label>Description<textarea name="description"></textarea></label>
      <div class="run-target">
        <h4>Target</h4>
        ${this.nativeReady ? et(
      this.hass,
      "target",
      this.runForTarget,
      (t) => {
        this.runForTarget = t ?? {};
      },
      this.narrow
    ) : Ni(this.hass, this.runForTarget, (t) => {
      this.runForTarget = t;
    })}
        <small>Choose entities, devices or areas. The same entities receive both actions.</small>
      </div>
      <div class="two">
        ${this.renderService("Start action", this.runForStart, (t) => {
      this.runForStart = t, this.runForEnd = Bi[t] ?? "";
    })}
        ${this.renderService("End action", this.runForEnd, (t) => {
      this.runForEnd = t;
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
        </div></label
      >
      <div class="timeline">
        <div><span>Now</span><strong>${this.actionLabel(this.runForStart, this.runForTarget)}</strong></div>
        <ha-icon icon="mdi:arrow-right"></ha-icon>
        <div>
          <span>After ${this.previewDelay} ${this.previewUnit}</span
          ><strong>${this.actionLabel(this.runForEnd, this.runForTarget)}</strong>
        </div>
      </div>
    </section>`;
  }
  renderFallbackTargets() {
    const t = this.previewYamlList(this.actionYaml);
    if (!t || t.length !== 1) return O;
    const [i] = t;
    return !i || !(i.action || i.service) || i.entity_id || i.data && typeof i.data == "object" && "entity_id" in i.data || i.target && (typeof i.target != "object" || Array.isArray(i.target)) ? O : S`<details>
      <summary>Choose action targets</summary>
      ${Ni(this.hass, i.target ?? {}, (n) => {
      this.actionYaml = de([{ ...i, target: n }]);
    })}
    </details>`;
  }
  renderService(t, i, n) {
    const o = Object.entries(this.hass.services ?? {}).flatMap(([s, a]) => Object.keys(a).map((l) => `${s}.${l}`)).sort();
    return i && !o.includes(i) && o.unshift(i), S`<label
      >${t}<select
        aria-label=${t}
        required
        @change=${(s) => n(s.currentTarget.value)}
      >
        <option value="" .selected=${!i}>Choose an action</option>
        ${o.map(
      (s) => S`<option value=${s} .selected=${s === i}>${s}</option>`
    )}
      </select></label
    >`;
  }
  renderNormalOptions(t) {
    const i = this.editorConditionCount(), n = i === void 0 ? "Check YAML" : i === 0 ? "None" : `${i} ${i === 1 ? "condition" : "conditions"}`, o = i === void 0 || i > 0, s = !!(t?.description || this.validUntil || this.overduePolicy);
    return S` <details class="editor-disclosure conditions-editor">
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
          ${this.conditionMode === "visual" ? this.nativeReady ? et(
      this.hass,
      "condition",
      this.visualConditions,
      (a) => {
        (!a || Array.isArray(a)) && (this.visualConditions = a ?? []);
      },
      this.narrow
    ) : S`<p role="status">Loading Home Assistant editors…</p>` : S`<label
                >Conditions YAML<textarea
                  class="yaml small-yaml"
                  .value=${this.conditionsYaml}
                  @input=${(a) => {
      this.conditionsYaml = a.currentTarget.value;
    }}
                ></textarea
                ><small>Existing and advanced Home Assistant conditions are preserved here.</small></label
              >`}
          ${o ? S`<label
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
              >` : O}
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
          <label>Description<textarea name="description" .value=${t?.description ?? ""}></textarea></label>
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
          <label
            >If Home Assistant was offline when this was due<select
              name="overdue_policy"
              .value=${this.overduePolicy}
              @change=${(a) => {
      this.overduePolicy = a.currentTarget.value;
    }}
            >
              <option value="">Use the integration default</option>
              <option value="execute">Run it when Home Assistant comes back</option>
              <option value="execute_within_grace">
                Run it within the grace period
              </option>
              <option value="skip">Don’t run it</option>
            </select></label
          >
          ${this.overduePolicy === "execute_within_grace" ? S`<label
                >Grace period (minutes)<input
                  name="overdue_grace_minutes"
                  type="number"
                  step="any"
                  min="0"
                  .value=${this.overdueGraceMinutes}
                  @input=${(a) => {
      this.overdueGraceMinutes = a.currentTarget.value;
    }}
                  placeholder="Use integration default"
                /><small>How late the action may be and still run.</small></label
              >` : S`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes} />`}
        </div>
      </details>`;
  }
  async saveEditor(t) {
    t.preventDefault(), this.error = void 0, this.errorDetails = void 0;
    const i = this.editor?.job, n = t.currentTarget, o = new FormData(n);
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const k = Number(o.get("delay_value")), R = String(o.get("delay_unit"));
        if (!Number.isFinite(k) || k <= 0)
          throw new V("Duration must be greater than zero");
        if (!this.runForStart || !this.runForEnd || !Object.values(this.runForTarget).some((P) => P?.length))
          throw new V("Choose a target, start action, and end action");
        this.saving = !0, await jn(this.hass, {
          name: String(o.get("name")),
          description: String(o.get("description") ?? "") || void 0,
          duration: { [R]: k },
          start_action: this.runForStart,
          end_action: this.runForEnd,
          target: this.runForTarget,
          job_key: String(o.get("job_key") ?? "") || void 0,
          tags: String(o.get("tags") ?? "").split(",").map((P) => P.trim()).filter(Boolean),
          conflict_mode: String(o.get("conflict_mode") ?? "keep_all")
        }), await this.refresh(), this.editor = void 0;
        return;
      }
      const s = this.editor?.mode === "visual" ? this.visualActions : Oe(this.actionYaml);
      if (!s.length) throw new V("Add at least one action.");
      const a = this.conditionMode === "visual" ? this.visualConditions : Oe(this.conditionsYaml, !0), l = String(o.get("overdue_grace_minutes") ?? ""), h = i?.overdue_grace ? String(i.effective_overdue_grace_minutes) : "", m = i?.valid_until && this.validUntil === ve(i.valid_until, this.timeZone) ? i.valid_until : this.validUntil ? this.localWallTimeToIso(this.validUntil) : null, c = String(o.get("tags") ?? ""), p = String(o.get("description") ?? ""), y = {
        name: String(o.get("name")).trim(),
        // Preserve API values the text controls cannot round-trip on their own.
        description: i && p === (i.description ?? "").replace(/\r\n?/g, `
`) ? i.description ?? null : p || null,
        job_key: this.jobKey === i?.job_key ? i.job_key : this.jobKey.trim() || null,
        tags: i && c === i.tags.join(", ").replace(/[\r\n]/g, "") ? i.tags : c.split(",").map((k) => k.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence: s,
        conditions: a,
        condition_failure: this.conditionFailure,
        overdue_policy: this.overduePolicy || null,
        overdue_grace: l === h ? i?.overdue_grace ?? null : l ? { minutes: Number(l) } : null,
        valid_until: m
      };
      if (this.saving = !0, i) {
        const k = { ...i, target_entities: Yt(i) }, R = Object.fromEntries(
          Object.entries(y).filter(
            ([P, q]) => JSON.stringify(k[P] ?? null) !== JSON.stringify(q)
          )
        );
        this.editTime !== ve(i.execute_at, this.timeZone) && (R.execute_at = this.localWallTimeToIso(this.editTime)), i.needs_review && !Object.keys(R).length && (R.name = i.name), Object.keys(R).length && await Gn(this.hass, { job_id: i.id, expected_revision: i.revision, ...R });
      } else {
        let k;
        if (this.scheduleMode === "absolute") {
          const R = String(o.get("date")), P = String(o.get("time"));
          k = { execute_at: this.localWallTimeToIso(`${R}T${P}`) };
        } else {
          const R = Number(o.get("delay_value")), P = String(o.get("delay_unit"));
          if (!Number.isFinite(R) || R <= 0)
            throw new V("Delay must be greater than zero");
          k = { delay: { [P]: R } };
        }
        await Kn(this.hass, {
          ...y,
          ...k,
          conflict_mode: String(o.get("conflict_mode") ?? "keep_all")
        });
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
        this.editor.mode === "visual" ? (this.actionYaml = de(this.visualActions), this.editor = { ...this.editor, mode: "yaml" }) : (this.visualActions = Oe(this.actionYaml), this.editor = { ...this.editor, mode: "visual" });
      } catch (t) {
        this.setError(t);
      }
  }
  switchConditionMode() {
    try {
      this.conditionMode === "visual" ? (this.conditionsYaml = de(this.visualConditions), this.conditionMode = "yaml") : (this.visualConditions = Oe(this.conditionsYaml, !0), this.conditionMode = "visual");
    } catch (t) {
      this.setError(t);
    }
  }
  actionLabel(t, i) {
    const n = t.split(".").pop()?.replaceAll("_", " ") ?? "Run action", o = i.entity_id ?? i.device_id ?? i.area_id ?? i.floor_id ?? i.label_id, a = (Array.isArray(o) ? o[0] : o)?.split(".").pop()?.replaceAll("_", " ");
    return `${n.charAt(0).toUpperCase()}${n.slice(1)}${a ? ` ${a}` : ""}`;
  }
  editorPreview(t) {
    const i = this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !t)
      return Ht({
        sequence: [],
        when: "Now",
        runFor: {
          start: this.runForStart,
          end: this.runForEnd,
          duration: `${this.previewDelay} ${this.previewUnit}`
        }
      });
    if (!i) return "Preview unavailable until the action YAML is a valid list.";
    const n = this.conditionMode === "visual" ? this.visualConditions : this.previewYamlList(this.conditionsYaml, !0);
    return n ? Ht({
      sequence: i,
      when: t ? `Scheduled for ${this.editTime.replace("T", " ")} (${this.timeZone})` : this.scheduleMode === "delay" ? `In ${this.previewDelay} ${this.previewUnit}` : "At the selected date and time",
      hasConditions: n.length > 0,
      conditionFailure: this.conditionFailure,
      overdue: this.previewOverdueLabel(),
      validUntil: this.validUntil ? this.previewValidUntil() : void 0
    }) : "Preview unavailable until the conditions YAML is a valid list.";
  }
  previewYamlList(t, i = !1) {
    try {
      return Oe(t, i);
    } catch {
      return;
    }
  }
  previewOverdueLabel() {
    return this.overduePolicy ? this.overduePolicy === "execute" ? "Run when Home Assistant comes back" : this.overduePolicy === "skip" ? "Don’t run when Home Assistant comes back" : this.overdueGraceMinutes ? `Run only if at most ${this.overdueGraceMinutes} minutes late` : "Run only within the configured grace period" : "Offline handling follows the integration default";
  }
  localWallTimeToIso(t) {
    try {
      return zi(t, this.timeZone);
    } catch (i) {
      throw (i instanceof Error ? i.message : "").includes("twice") ? new V(
        `This time occurs twice in ${this.timeZone}. Choose another time or use an action with an explicit UTC offset.`
      ) : new V(
        `Choose a valid date and time in the Home Assistant time zone (${this.timeZone}).`
      );
    }
  }
  previewValidUntil() {
    try {
      return ne(zi(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return;
    }
  }
  renderQuickDialog() {
    const t = this.quickDialog;
    if (!t) return O;
    const [i, n] = ve(t.job.execute_at, this.timeZone).split("T"), o = {
      reschedule: "Reschedule action",
      extend: "Change remaining time",
      snooze: "Snooze action",
      duplicate: Z(t.job.status) ? "Schedule action again" : "Duplicate action"
    };
    return S`<div class="overlay">
      <form
        class="dialog small"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-heading"
        tabindex="-1"
        @submit=${(s) => this.submitQuickDialog(s)}
      >
        <header>
          <h2 id="quick-heading">${o[t.kind]}</h2>
          <button
            type="button"
            class="icon"
            aria-label="Close"
            @click=${() => {
      this.quickDialog = void 0;
    }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        ${this.renderError()}
        ${t.kind === "reschedule" ? S`<small>${this.timeZone}</small>
              <div class="two">
                <label>Date<input name="date" type="date" .value=${i} required /></label
                ><label>Time<input name="time" type="time" .value=${n} required /></label>
              </div>` : S`<label
              >${t.kind === "extend" ? "Minutes to add (negative reduces time)" : t.kind === "snooze" ? "Minutes to snooze" : "Run the copy in how many minutes?"}<input
                name="minutes"
                type="number"
                min=${t.kind === "extend" ? O : "1"}
                .value=${t.kind === "extend" ? "15" : "20"}
                required
            /></label>`}
        <footer>
          <button
            type="button"
            @click=${() => {
      this.quickDialog = void 0;
    }}
          >
            Cancel</button
          ><button class="primary" ?disabled=${this.operations.has(t.kind + "/" + t.job.id)}>
            ${t.kind === "duplicate" ? Z(t.job.status) ? "Schedule again" : "Duplicate" : "Apply"}
          </button>
        </footer>
      </form>
    </div>`;
  }
  async submitQuickDialog(t) {
    t.preventDefault();
    const i = this.quickDialog;
    if (!i) return;
    this.error = void 0, this.errorDetails = void 0;
    const n = new FormData(t.currentTarget);
    if (i.kind === "reschedule")
      try {
        const o = `${String(n.get("date"))}T${String(n.get("time"))}`;
        o !== ve(i.job.execute_at, this.timeZone) && await this.operate("reschedule", i.job, { execute_at: this.localWallTimeToIso(o) });
      } catch (o) {
        this.setError(o);
        return;
      }
    else {
      const o = Number(n.get("minutes"));
      if (!Number.isFinite(o) || (["duplicate", "snooze"].includes(i.kind) ? o <= 0 : o === 0)) {
        this.error = "Enter a valid number of minutes";
        return;
      }
      await this.operate(
        i.kind,
        i.job,
        ["extend", "snooze"].includes(i.kind) ? { duration: { minutes: o } } : { delay: { minutes: o } }
      );
    }
    !this.error && this.quickDialog === i && (this.quickDialog = void 0);
  }
  renderConfirmation() {
    const t = this.confirmAction;
    if (!t) return O;
    const i = t.operation === "delete", n = t.operation === "cancel", o = t.operation === "stop", s = o ? "Stop this running action?" : i ? "Delete this record permanently?" : n ? "Cancel this deferred action?" : "Run this action now?", a = o ? "This stops the remaining steps. Earlier device changes will remain." : i ? "This permanently removes the record and its history. This cannot be undone." : n ? "The action will not run, but the cancelled record will remain in history." : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return S`<div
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
            ${o ? "Stop" : i ? "Delete permanently" : n ? "Cancel action" : "Run now"}
          </button>
        </footer>
      </section>
    </div>`;
  }
  renderError() {
    return this.error ? S`<div class="banner" role="alert">
      <div>
        ${this.error}${this.errorDetails ? S`<details>
              <summary>Technical details</summary>
              <code>${this.errorDetails}</code>
            </details>` : O}
      </div>
      <button
        type="button"
        class="icon"
        aria-label="Dismiss error"
        @click=${() => {
      this.error = void 0, this.errorDetails = void 0;
    }}
      >
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
    </div>` : O;
  }
  menuButton() {
    return customElements.get("ha-menu-button") ? S`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : S`<button
      class="icon app-menu"
      aria-label="Open Home Assistant menu"
      @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: !0, composed: !0 }))}
    >
      <ha-icon icon="mdi:menu"></ha-icon>
    </button>`;
  }
  render() {
    const t = this.visibleJobs(), i = this.jobs.filter((l) => l.status === "executing").length, n = t.filter((l) => ["pending", "paused", "executing"].includes(l.status)), o = t.filter((l) => !["pending", "paused", "executing"].includes(l.status)), s = hr(n, /* @__PURE__ */ new Date(), this.timeZone), a = [...new Set(this.jobs.flatMap((l) => l.tags))].sort();
    return S`<ha-card @keydown=${this.keyDown}>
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
        ${!this.editor && !this.quickDialog && !this.selected && !this.confirmAction ? this.renderError() : O}
        <nav aria-label="Filter jobs">
          ${["Active", "Paused", "Failed", "History"].map(
      (l) => S`<button
                aria-pressed=${String(this.tab === l)}
                class=${this.tab === l ? "active" : ""}
                @click=${() => {
        this.tab = l;
      }}
              >
                ${l}${l === "History" ? O : S`<span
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
        ${this.quarantined ? S`<p class="review" role="status">
              ${this.quarantined} saved records need review. Check Home Assistant Repairs before restoring a
              backup.
            </p>` : O}
        <section class="next">
          <ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span
          ><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary.next_execution_local ? S`<small
                >${ne(this.summary.next_execution_local, this.timeZone)} ·
                ${Ut(this.summary.next_execution_local)}</small
              >` : O}
        </section>
        <section class="queue-tools">
          <label
            ><ha-icon icon="mdi:magnify"></ha-icon
            ><input
              type="search"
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
            <option value="">All tags</option>
            ${a.map((l) => S`<option value=${l}>${l}</option>`)}
          </select>
        </section>
        <main>
          ${t.length ? S`${s.map(
      (l) => S`<section class="queue-group">
                    <h2>${l.label}<span>${l.jobs.length}</span></h2>
                    ${l.jobs.map((h) => this.renderJob(h))}
                  </section>`
    )}${o.length ? S`<section class="queue-group">
                    ${n.length ? S`<h2>
                          ${this.tab === "History" ? "History" : "Other"}<span>${o.length}</span>
                        </h2>` : O}${o.map((l) => this.renderJob(l))}
                  </section>` : O}` : S`<div class="empty">
                <ha-icon icon="mdi:calendar-check"></ha-icon>
                <p>No matching ${this.tab.toLowerCase()} deferred actions.</p>
              </div>`}
        </main>
      </div>
      ${this.selected ? this.renderDetails(this.selected) : O}${this.editor ? this.renderEditor() : O}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }
};
I.styles = bn`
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
    .banner details {
      color: var(--secondary-text-color);
      font-size: 12px;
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
L([
  Vt({ attribute: !1 })
], I.prototype, "hass", 2);
L([
  F()
], I.prototype, "jobs", 2);
L([
  F()
], I.prototype, "summary", 2);
L([
  F()
], I.prototype, "tab", 2);
L([
  F()
], I.prototype, "selected", 2);
L([
  F()
], I.prototype, "editor", 2);
L([
  F()
], I.prototype, "creationKind", 2);
L([
  F()
], I.prototype, "scheduleMode", 2);
L([
  Vt({ type: Boolean })
], I.prototype, "narrow", 2);
L([
  F()
], I.prototype, "nativeReady", 2);
L([
  F()
], I.prototype, "visualActions", 2);
L([
  F()
], I.prototype, "resolutionEntities", 2);
L([
  F()
], I.prototype, "actionYaml", 2);
L([
  F()
], I.prototype, "conditionMode", 2);
L([
  F()
], I.prototype, "visualConditions", 2);
L([
  F()
], I.prototype, "conditionsYaml", 2);
L([
  F()
], I.prototype, "conditionFailure", 2);
L([
  F()
], I.prototype, "overduePolicy", 2);
L([
  F()
], I.prototype, "overdueGraceMinutes", 2);
L([
  F()
], I.prototype, "validUntil", 2);
L([
  F()
], I.prototype, "editTime", 2);
L([
  F()
], I.prototype, "runForTarget", 2);
L([
  F()
], I.prototype, "runForStart", 2);
L([
  F()
], I.prototype, "runForEnd", 2);
L([
  F()
], I.prototype, "jobKey", 2);
L([
  F()
], I.prototype, "previewDelay", 2);
L([
  F()
], I.prototype, "previewUnit", 2);
L([
  F()
], I.prototype, "confirmAction", 2);
L([
  F()
], I.prototype, "errorDetails", 2);
L([
  F()
], I.prototype, "menuJobId", 2);
L([
  F()
], I.prototype, "quickDialog", 2);
L([
  F()
], I.prototype, "error", 2);
L([
  F()
], I.prototype, "saving", 2);
L([
  F()
], I.prototype, "operations", 2);
L([
  F()
], I.prototype, "quarantined", 2);
L([
  F()
], I.prototype, "search", 2);
L([
  F()
], I.prototype, "tagFilter", 2);
I = L([
  Hn("deferred-actions-panel")
], I);
export {
  I as DeferredActionsPanel
};
