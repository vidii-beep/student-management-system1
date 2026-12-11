import { animate, cubicBezier, useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import "./CountUp.css";

export type CountUpProps = {
  to: number;
  from?: number;
  mode?: "count" | "roll";
  easing?: "easeOut" | "linear" | "expo" | "spring";
  format?: "standard" | "compact";
  decimals?: number;
  direction?: "up" | "down";
  trigger?: "view" | "load";
  replayOnHover?: boolean;
  delay?: number;
  duration?: number;
  className?: string;
  style?: React.CSSProperties;
  startWhen?: boolean;
  separator?: string;
  prefix?: string;
  suffix?: string;
  onStart?: () => void;
  onEnd?: () => void;
};

const EASINGS = {
  linear: (t: number) => t,
  easeOut: cubicBezier(0.33, 1, 0.68, 1),
  expo: (t: number) => t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10)),
  spring: cubicBezier(0.34, 1.35, 0.64, 1),
};

function formatNumber(value: number, options: Pick<CountUpProps, "format" | "decimals" | "from" | "to" | "separator" | "prefix" | "suffix">) {
  const { format = "standard", decimals, from = 0, to, separator = "", prefix = "", suffix = "" } = options;
  if (format === "compact") {
    const digits = decimals ?? (Math.abs(value) >= 100 && Math.abs(value) < 1000 ? 1 : 1);
    const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: digits, minimumFractionDigits: decimals ?? 0 }).format(value);
    return `${prefix}${compact}${suffix}`;
  }
  const places = decimals ?? Math.max(decimalPlaces(from), decimalPlaces(to));
  const [whole, fraction] = Math.abs(value).toFixed(places).split(".");
  const grouped = separator ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : whole;
  const sign = value < 0 && Number(whole) !== 0 ? "-" : "";
  return `${prefix}${sign}${grouped}${fraction ? `.${fraction}` : ""}${suffix}`;
}

function decimalPlaces(value: number) {
  const text = String(value);
  return text.includes(".") ? text.split(".")[1].length : 0;
}

export default function CountUp({
  to,
  from = 0,
  mode = "count",
  easing = "easeOut",
  format = "standard",
  decimals,
  direction = "up",
  trigger = "view",
  replayOnHover = false,
  delay = 0,
  duration = 2,
  className = "",
  style,
  startWhen = true,
  separator = "",
  prefix = "",
  suffix = "",
  onStart,
  onEnd,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });
  const [displayValue, setDisplayValue] = useState(direction === "down" ? to : from);
  const [replay, setReplay] = useState(0);
  const hasStarted = useRef(false);
  const startValue = direction === "down" ? to : from;
  const endValue = direction === "down" ? from : to;
  const active = (trigger === "load" || isInView) && startWhen;
  const formatOptions = useMemo(() => ({ format, decimals, from, to, separator, prefix, suffix }), [format, decimals, from, to, separator, prefix, suffix]);

  useEffect(() => {
    if (!active) return undefined;
    hasStarted.current = true;
    setDisplayValue(startValue);
    onStart?.();

    const finish = () => {
      setDisplayValue(endValue);
      onEnd?.();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || duration <= 0) {
      finish();
      return undefined;
    }

    const controls = animate(startValue, endValue, {
      duration,
      delay: Math.max(0, delay),
      ease: EASINGS[easing],
      onUpdate: setDisplayValue,
      onComplete: finish,
    });
    return () => controls.stop();
  }, [active, startValue, endValue, duration, delay, easing, replay, onStart, onEnd]);

  const replayCount = () => {
    if (!replayOnHover || !hasStarted.current) return;
    setReplay((count) => count + 1);
  };
  const text = formatNumber(displayValue, formatOptions);

  return (
    <span
      ref={ref}
      className={`${className}${mode === "roll" ? " count-up-roll" : ""}`.trim()}
      style={{ fontVariantNumeric: "tabular-nums", ...style }}
      onPointerEnter={replayCount}
      onFocus={replayCount}
      aria-label={formatNumber(endValue, formatOptions)}
    >
      {mode === "roll" ? [...text].map((character, index) => <span key={`${index}-${character}`} className={/\d/.test(character) ? "count-up-roll-digit" : undefined}>{character}</span>) : text}
    </span>
  );
}
