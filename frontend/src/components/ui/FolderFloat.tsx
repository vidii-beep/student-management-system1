import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Matter from "matter-js";
import "./FolderFloat.css";

const { Bodies, Body, Composite, Engine } = Matter;
const DEFAULT_ITEMS = ["Sports & recreation", "Tech workshops", "Library clubs", "Campus festivals"];
const PAD = 28;
const CHAR = 6.8;
const GAP = 12;
const ROW = 52;
const DRAG_MIN = 4;
const ZONE_PAD = 8;

type FolderItem = string | { label: string; value: string };
type NormalizedItem = { label: string; value: string };
type Size = { w: number; h: number };
type Position = { x: number; y: number; r: number };
type Props = {
  items?: FolderItem[];
  label?: string;
  sublabel?: string;
  trigger?: "hover" | "click";
  defaultOpen?: boolean;
  closeOnSelect?: boolean;
  physics?: boolean;
  drift?: number;
  onSelect?: (value: string, index: number) => void;
  onOpenChange?: (open: boolean) => void;
  folderColor?: string;
  frontColor?: string;
  paperColor?: string;
  itemColor?: string;
  itemTextColor?: string;
  labelColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  spread?: number;
  lift?: number;
  tilt?: number;
  flapAngle?: number;
  restAngle?: number;
  openDuration?: number;
  stagger?: number;
  bounce?: number;
  className?: string;
};

const jitter = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

function layout(list: NormalizedItem[], spread: number, lift: number, tilt: number, sizes: (Size | null)[]) {
  const rows: { items: { i: number; pw: number }[]; width: number }[] = [];
  let row: { i: number; pw: number }[] = [];
  let rowWidth = 0;
  list.forEach((item, i) => {
    const pw = sizes[i]?.w ?? PAD + item.label.length * CHAR;
    if (row.length && rowWidth + GAP + pw > spread * 2) {
      rows.push({ items: row, width: rowWidth });
      row = [];
      rowWidth = 0;
    }
    row.push({ i, pw });
    rowWidth += (row.length > 1 ? GAP : 0) + pw;
  });
  if (row.length) rows.push({ items: row, width: rowWidth });
  const positions: Position[] = [];
  rows.forEach((r, ri) => {
    let x = -r.width / 2;
    const shift = (ri % 2 ? 1 : -1) * Math.min(16, spread * 0.1);
    r.items.forEach(({ i, pw }) => {
      const j = jitter(i);
      positions[i] = { x: x + pw / 2 + shift + (j - 0.5) * 6, y: -lift - ri * ROW - j * 6, r: tilt * (j * 2 - 1) };
      x += pw + GAP;
    });
  });
  return positions;
}

type PhysicsWorld = {
  engine: Matter.Engine | null;
  bodies: Matter.Body[];
  sizes: Size[];
  raf: number;
  last: number;
  t0: number;
  drag: { i: number; id: number; dx: number; dy: number; sx: number; sy: number; moved: boolean } | null;
  zone: { left: number; right: number; top: number; bottom: number } | null;
  live: boolean;
};

export default function FolderFloat({
  items = DEFAULT_ITEMS,
  label = "Campus activities",
  sublabel = "",
  trigger = "hover",
  defaultOpen = false,
  closeOnSelect = true,
  physics = true,
  drift = 0.5,
  onSelect,
  onOpenChange,
  folderColor = "#3730a3",
  frontColor = "#4f46e5",
  paperColor = "#f5f3ff",
  itemColor = "#ffffff",
  itemTextColor = "#312e81",
  labelColor = "#ffffff",
  width = 210,
  height = 145,
  radius = 16,
  spread = 210,
  lift = 28,
  tilt = 8,
  flapAngle = 34,
  restAngle = 16,
  openDuration = 520,
  stagger = 45,
  bounce = 0.3,
  className = "",
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [popped, setPopped] = useState(-1);
  const [live, setLive] = useState(false);
  const [sizes, setSizes] = useState<(Size | null)[]>([]);
  const anchorRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const world = useRef<PhysicsWorld>({ engine: null, bodies: [], sizes: [], raf: 0, last: 0, t0: 0, drag: null, zone: null, live: false });
  const latest = useRef({ onSelect, onOpenChange, drift, reduce: false });
  latest.current = { onSelect, onOpenChange, drift, reduce: latest.current.reduce };
  const popTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const liveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clickHandled = useRef(false);
  const list: NormalizedItem[] = items.map((item) => typeof item === "string" ? { label: item, value: item } : item);
  const n = list.length;
  const sub = sublabel || `${n} ${n === 1 ? "activity" : "activities"}`;
  const pos = layout(list, spread, lift, tilt, sizes);
  const labelsKey = list.map((item) => item.label).join("|");

  useLayoutEffect(() => {
    const measure = () => {
      const next = pillRefs.current.slice(0, n).map((el) => el ? { w: el.offsetWidth, h: el.offsetHeight } : null);
      if (next.some((size) => !size)) return;
      setSizes((prev) => prev.length === next.length && prev.every((size, i) => size?.w === next[i]?.w && size?.h === next[i]?.h) ? prev : next);
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [n, labelsKey]);

  const stopPhysics = useCallback(() => {
    const w = world.current;
    clearTimeout(liveTimer.current);
    cancelAnimationFrame(w.raf);
    w.raf = 0;
    if (w.engine) {
      w.bodies.forEach((body, i) => {
        const el = pillRefs.current[i];
        if (!el) return;
        el.style.setProperty("--x", `${body.position.x.toFixed(1)}px`);
        el.style.setProperty("--y", `${(body.position.y - w.sizes[i].h / 2).toFixed(1)}px`);
      });
      Composite.clear(w.engine.world, false, true);
      Engine.clear(w.engine);
      w.engine = null;
    }
    w.bodies = [];
    w.drag = null;
    w.live = false;
    setLive(false);
  }, []);

  const startPhysics = useCallback(() => {
    const w = world.current;
    if (w.engine) return;
    const els = pillRefs.current.slice(0, n);
    if (!els.length || els.some((el) => !el)) return;
    const engine = Engine.create({ gravity: { x: 0, y: 0 } });
    engine.enableSleeping = false;
    w.engine = engine;
    w.sizes = els.map((el) => ({ w: el!.offsetWidth, h: el!.offsetHeight }));
    const ys = pos.map((p) => p.y);
    const zone = { left: -spread - ZONE_PAD, right: spread + ZONE_PAD, top: Math.min(...ys) - ZONE_PAD, bottom: -lift + Math.max(...w.sizes.map((size) => size.h)) };
    w.zone = zone;
    w.bodies = els.map((el, i) => {
      const { w: bw, h: bh } = w.sizes[i];
      const body = Bodies.rectangle(pos[i].x, pos[i].y + bh / 2, bw, bh, { chamfer: { radius: Math.min(bh / 2 - 1, 16) }, restitution: 0.55, friction: 0, frictionAir: 0.08, inertia: Infinity });
      body.plugin = { phase: jitter(i) * Math.PI * 2 };
      return body;
    });
    const T = 80;
    const walls = [
      Bodies.rectangle((zone.left + zone.right) / 2, zone.top - T / 2, zone.right - zone.left + 2 * T, T, { isStatic: true }),
      Bodies.rectangle((zone.left + zone.right) / 2, zone.bottom + T / 2, zone.right - zone.left + 2 * T, T, { isStatic: true }),
      Bodies.rectangle(zone.left - T / 2, (zone.top + zone.bottom) / 2, T, zone.bottom - zone.top + 2 * T, { isStatic: true }),
      Bodies.rectangle(zone.right + T / 2, (zone.top + zone.bottom) / 2, T, zone.bottom - zone.top + 2 * T, { isStatic: true }),
    ];
    Composite.add(engine.world, [...w.bodies, ...walls]);
    w.live = true;
    w.last = 0;
    w.t0 = performance.now();
    setLive(true);
    const tick = (now: number) => {
      const state = world.current;
      if (!state.engine) return;
      const dt = state.last ? Math.min(32, now - state.last) : 16;
      state.last = now;
      const t = (now - state.t0) / 1000;
      const k = latest.current.drift * 0.00005 * Math.min(1, t / 2);
      state.bodies.forEach((body, i) => {
        if (state.drag?.i === i) return;
        const phase = (body.plugin as { phase: number }).phase;
        Body.applyForce(body, body.position, { x: Math.sin(t * 0.9 + phase) * k * body.mass, y: Math.cos(t * 1.3 + phase * 1.7) * k * body.mass });
      });
      Engine.update(state.engine, dt);
      state.bodies.forEach((body, i) => {
        const el = pillRefs.current[i];
        if (el) {
          el.style.setProperty("--x", `${body.position.x.toFixed(1)}px`);
          el.style.setProperty("--y", `${(body.position.y - state.sizes[i].h / 2).toFixed(1)}px`);
        }
      });
      state.raf = requestAnimationFrame(tick);
    };
    w.raf = requestAnimationFrame(tick);
  }, [n, spread, lift, pos]);

  const changeOpen = useCallback((next: boolean) => {
    if (!next) stopPhysics();
    setOpen((prev) => {
      if (prev === next) return prev;
      latest.current.onOpenChange?.(next);
      return next;
    });
  }, [stopPhysics]);

  useEffect(() => {
    clearTimeout(liveTimer.current);
    if (!open || !physics || latest.current.reduce) {
      if (!open || !physics) stopPhysics();
      return undefined;
    }
    liveTimer.current = setTimeout(startPhysics, openDuration + (n - 1) * stagger + 80);
    return () => clearTimeout(liveTimer.current);
  }, [open, physics, openDuration, stagger, n, startPhysics, stopPhysics]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { latest.current.reduce = mq.matches; };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => { clearTimeout(popTimer.current); stopPhysics(); }, [stopPhysics]);

  const pick = (item: NormalizedItem, i: number) => {
    latest.current.onSelect?.(item.value, i);
    clearTimeout(popTimer.current);
    setPopped(i);
    popTimer.current = setTimeout(() => setPopped(-1), 320);
    if (closeOnSelect) changeOpen(false);
  };
  const pointerAt = (e: React.PointerEvent) => {
    const rect = anchorRef.current?.getBoundingClientRect();
    return rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top } : { x: 0, y: 0 };
  };
  const down = (e: React.PointerEvent<HTMLButtonElement>, i: number) => {
    const w = world.current;
    if (!w.live || e.button !== 0) return;
    const body = w.bodies[i];
    if (!body) return;
    const p = pointerAt(e);
    w.drag = { i, id: e.pointerId, dx: body.position.x - p.x, dy: body.position.y - p.y, sx: e.clientX, sy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>, i: number) => {
    const w = world.current;
    const d = w.drag;
    if (!d || d.i !== i || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) >= DRAG_MIN) {
      d.moved = true;
      e.currentTarget.setAttribute("data-drag", "");
    }
    if (!d.moved || !w.zone) return;
    const body = w.bodies[i];
    const { w: bw, h: bh } = w.sizes[i];
    const p = pointerAt(e);
    const x = Math.min(w.zone.right - bw / 2, Math.max(w.zone.left + bw / 2, p.x + d.dx));
    const y = Math.min(w.zone.bottom - bh / 2, Math.max(w.zone.top + bh / 2, p.y + d.dy));
    Body.setVelocity(body, { x: (x - body.position.x) * 0.6, y: (y - body.position.y) * 0.6 });
    Body.setPosition(body, { x, y });
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>, i: number, item: NormalizedItem) => {
    const w = world.current;
    const d = w.drag;
    if (!d || d.i !== i || d.id !== e.pointerId) return;
    w.drag = null;
    e.currentTarget.removeAttribute("data-drag");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d.moved && e.type === "pointerup") {
      clickHandled.current = true;
      pick(item, i);
    }
  };

  const hover = trigger === "hover";
  return (
    <div
      className={`folder-float${className ? ` ${className}` : ""}`}
      data-open={open ? "" : undefined}
      data-live={live ? "" : undefined}
      data-physics={physics ? "" : undefined}
      data-trigger={trigger}
      onPointerEnter={hover ? () => changeOpen(true) : undefined}
      onPointerLeave={hover ? () => { if (!world.current.drag) changeOpen(false); } : undefined}
      onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); changeOpen(false); } }}
      style={{
        "--ff-w": `${width}px`, "--ff-h": `${height}px`, "--ff-r": `${radius}px`, "--ff-back": folderColor, "--ff-front": frontColor,
        "--ff-paper": paperColor, "--ff-item": itemColor, "--ff-item-ink": itemTextColor, "--ff-label": labelColor, "--ff-spread": `${spread}px`,
        "--ff-lift": `${lift}px`, "--ff-angle": `${flapAngle}deg`, "--ff-rest": `${restAngle}deg`, "--ff-open": `${openDuration}ms`,
        "--ff-close": `${Math.round(openDuration * 0.6)}ms`, "--ff-stagger": `${stagger}ms`, "--ff-n": n,
        "--ff-spring": `cubic-bezier(0.34, ${(1 + bounce * 1.9).toFixed(2)}, 0.64, 1)`,
      } as React.CSSProperties}
    >
      <div ref={anchorRef} className="folder-float__items">
        {list.map((item, i) => {
          const p = pos[i];
          return (
            <button key={`${item.value}-${i}`} ref={(el) => { pillRefs.current[i] = el; }} type="button" className="folder-float__item" tabIndex={open ? 0 : -1} aria-hidden={!open} data-pop={popped === i ? "" : undefined}
              style={{ "--i": i, "--x": `${p.x.toFixed(1)}px`, "--y": `${p.y.toFixed(1)}px`, "--r": `${p.r.toFixed(2)}deg` } as React.CSSProperties}
              onPointerDown={(e) => down(e, i)} onPointerMove={(e) => move(e, i)} onPointerUp={(e) => up(e, i, item)} onPointerCancel={(e) => up(e, i, item)}
              onClick={(e) => {
                if (clickHandled.current) { clickHandled.current = false; return; }
                if (!world.current.live || e.detail === 0) pick(item, i);
              }}>
              <span className="folder-float__drift">{item.label}</span>
            </button>
          );
        })}
      </div>
      <div className="folder-float__folder">
        <span className="folder-float__back" aria-hidden="true" />
        <span className="folder-float__paper" aria-hidden="true" />
        <span className="folder-float__front" aria-hidden="true"><span className="folder-float__label">{label}</span><span className="folder-float__sub">{sub}</span></span>
        <button type="button" className="folder-float__trigger" aria-expanded={open} aria-label={`${label}, ${sub}`} onClick={() => changeOpen(!open)} />
      </div>
    </div>
  );
}
