import React, { useEffect, useState, useRef } from 'react';

export default function CustomCursor() {
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const cursorDotRef = useRef<HTMLDivElement | null>(null);
  const cursorOutlineRef = useRef<HTMLDivElement | null>(null);

  const mousePosition = useRef({ x: 0, y: 0 });
  const outlinePosition = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Check if device supports hover/coarse pointer (touchscreen check)
    const isTouchOnly = window.matchMedia('(pointer: coarse)').matches;
    if (isTouchOnly) return;

    const onMouseMove = (e: MouseEvent) => {
      mousePosition.current.x = e.clientX;
      mousePosition.current.y = e.clientY;
      if (!visible) setVisible(true);
    };

    const onMouseLeave = () => {
      setVisible(false);
    };

    const onMouseEnter = () => {
      setVisible(true);
    };

    // Global listener for interactive scaling on premium buttons, links, inputs
    const addHoverEvents = () => {
      const selectors = 'button, a, input, textarea, select, [role="button"], .cursor-pointer';
      
      const onOver = () => setHovered(true);
      const onOut = () => setHovered(false);

      const items = document.querySelectorAll(selectors);
      items.forEach(item => {
        item.addEventListener('mouseover', onOver);
        item.addEventListener('mouseout', onOut);
      });
    };

    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);
    
    // Set up hover event bindings
    addHoverEvents();

    // Observe DOM mutations to bind hover events to dynamic nodes (e.g. products added from Admin)
    const observer = new MutationObserver(addHoverEvents);
    observer.observe(document.body, { childList: true, subtree: true });

    // Custom tick loop using requestAnimationFrame for perfect fluid inertia
    let animId: number;
    const updateCursor = () => {
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${mousePosition.current.x}px, ${mousePosition.current.y}px, 0)`;
      }

      // Smooth outline lag behind effect
      const ease = 0.16; // Lerp factor
      outlinePosition.current.x += (mousePosition.current.x - outlinePosition.current.x) * ease;
      outlinePosition.current.y += (mousePosition.current.y - outlinePosition.current.y) * ease;

      if (cursorOutlineRef.current) {
        cursorOutlineRef.current.style.transform = `translate3d(${outlinePosition.current.x}px, ${outlinePosition.current.y}px, 0)`;
      }

      animId = requestAnimationFrame(updateCursor);
    };

    animId = requestAnimationFrame(updateCursor);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      observer.disconnect();
      cancelAnimationFrame(animId);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      {/* Inner precise gold grain dot */}
      <div
        ref={cursorDotRef}
        className="custom-cursor-dot fixed top-0 left-0 w-2 h-2 -ml-1 -mt-1 rounded-full bg-[#d4af37] z-[99999] pointer-events-none transition-transform duration-100 ease-out"
        style={{ willChange: 'transform' }}
      />
      {/* Outer elegant glow ring lagger */}
      <div
        ref={cursorOutlineRef}
        className={`custom-cursor-outline fixed top-0 left-0 rounded-full border border-[#d4af37] z-[99998] pointer-events-none transition-all duration-300 transform -translate-x-1/2 -translate-y-1/2 will-change-transform ${
          hovered 
            ? 'w-12 h-12 bg-[#d4af37]/10 border-white shadow-[0_0_20px_rgba(212,175,55,0.4)]' 
            : 'w-6 h-6 bg-transparent border-[#d4af37]/60'
        }`}
      />
    </>
  );
}
