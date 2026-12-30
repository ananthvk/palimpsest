import { useEffect, useRef } from 'react';

type G = CanvasRenderingContext2D;
/** A canvas that draws itself once, when it first comes into view. A page not yet met shows only a shape. */
export function Plate({
  w,
  h,
  draw,
  dim = false,
  label,
  id,
}: {
  w: number;
  h: number;
  draw: (g: G) => void;
  dim?: boolean;
  label: string;
  id: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const go = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      c.width = w * d;
      c.height = h * d;
      const g = c.getContext('2d')!;
      g.scale(d, d);
      draw(g);
      if (dim) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#c3d1cd';
        g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'source-over';
      }
    };
    const o = new IntersectionObserver(
      x => {
        if (x.some(q => q.isIntersecting)) {
          o.disconnect();
          go();
        }
      },
      { rootMargin: '200px' },
    );
    o.observe(c);
    return () => o.disconnect();
  }, [id, dim]);
  return (
    <canvas
      ref={ref}
      className="plated"
      style={{ aspectRatio: `${w} / ${h}` }}
      role="img"
      aria-label={dim ? 'A shape in the distance' : label}
    />
  );
}
