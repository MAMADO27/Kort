import { useEffect, useState } from 'react';
import Snowfall from 'react-snowfall';

const COLOR = '#8a8f98';

const FLAKE_SVG = `
<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='-12 -12 24 24' fill='none'
  stroke='${COLOR}' stroke-opacity='0.7' stroke-width='1.2' stroke-linecap='round'>
  <g id='arm'><path d='M0 0V-10M0 -6.5L-2.5 -9M0 -6.5L2.5 -9'/></g>
  <use href='#arm' transform='rotate(60)'/>
  <use href='#arm' transform='rotate(120)'/>
  <use href='#arm' transform='rotate(180)'/>
  <use href='#arm' transform='rotate(240)'/>
  <use href='#arm' transform='rotate(300)'/>
</svg>`;

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
};

export default function SnowLayer() {
  const reduced = useReducedMotion();
  const [images, setImages] = useState(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setImages([img]);
    img.src = `data:image/svg+xml,${encodeURIComponent(FLAKE_SVG)}`;
  }, []);

  if (reduced || !images) return null;

  return (
    <Snowfall
      images={images}
      snowflakeCount={35}
      radius={[8, 16]}
      speed={[0.4, 1.1]}
      wind={[-0.4, 0.8]}
      rotationSpeed={[-0.8, 0.8]}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
    />
  );
}
