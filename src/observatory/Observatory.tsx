import { useEffect, useRef } from 'react';
import { copyDefaults } from './settings';
import { createObservatory } from './renderer';
import './observatory.css';

export default function Observatory() {
  const sky = useRef<HTMLCanvasElement>(null);
  const city = useRef<HTMLCanvasElement>(null);
  const windows = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!sky.current || !city.current || !windows.current) return;
    const renderer = createObservatory(sky.current, city.current, windows.current, copyDefaults());
    return () => { renderer?.stop(); };
  }, []);

  return (
    <div className="observatory" aria-hidden="true">
      <canvas ref={sky} data-artwork="sky" />
      <canvas ref={city} data-artwork="city" />
      <canvas ref={windows} data-artwork="windows" />
    </div>
  );
}
