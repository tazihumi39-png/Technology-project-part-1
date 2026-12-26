
import { useEffect, useRef, useState } from "react";

export default function AnimatedNumber({ value, duration = 800 }) {
  const rawValue = value ?? "N/A";

  const match = String(rawValue)
    .trim()
    .match(/^(-?\d[\d,]*(?:\.\d+)?)(.*)$/);

  const target = match
    ? Number(match[1].replace(/,/g, ""))
    : NaN;

  const suffix = match?.[2] ?? "";

  const decimals = match?.[1].includes(".")
    ? match[1].split(".")[1].length
    : 0;

  const [displayValue, setDisplayValue] = useState(
    Number.isFinite(target) ? 0 : rawValue
  );

  const currentValue = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(target)) {
      setDisplayValue(rawValue);
      return;
    }

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;

    if (reducedMotion || duration <= 0) {
      currentValue.current = target;
      setDisplayValue(target);
      return;
    }

    let animationFrame;
    let startTime = null;

    const startValue = currentValue.current;

    const animate = (time) => {
      if (startTime === null) startTime = time;

      const progress = Math.min(
        (time - startTime) / duration,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 3);

      const nextValue =
        startValue + (target - startValue) * eased;

      currentValue.current = nextValue;
      setDisplayValue(nextValue);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [target, rawValue, duration]);

  if (!Number.isFinite(target)) {
    return <>{rawValue}</>;
  }

  const formattedValue = Number(displayValue).toLocaleString(
    undefined,
    {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }
  );

  return (
    <span
      className="animated-number"
      aria-label={`${target}${suffix}`}
    >
      {formattedValue}{suffix}
    </span>
  );
}
