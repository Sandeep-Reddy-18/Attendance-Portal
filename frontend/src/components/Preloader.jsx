import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const IOSSpinner = ({ size = 36, className = "" }) => {
  const spokes = Array.from({ length: 12 });
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      style={{ animation: 'ios-spin 1s steps(12, end) infinite' }}
    >
      {spokes.map((_, i) => {
        const opacity = i === 0 ? 1 : i / 12;
        return (
          <g key={i} transform={`rotate(${i * 30} 12 12)`}>
            <line
              x1="12" y1="2.5" x2="12" y2="7"
              stroke="currentColor"
              strokeWidth="2.0"
              strokeLinecap="round"
              opacity={opacity}
            />
          </g>
        );
      })}
      {/* Keyframes */}
      <style>{`
        @keyframes ios-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </svg>
  );
};

export default function Preloader({ onComplete }) {
  const containerRef = useRef(null);
  const logoWrapperRef = useRef(null);
  const spinnerRef = useRef(null);

  useEffect(() => {
    const tl = gsap.timeline({
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });

    // Animate In
    tl.fromTo(logoWrapperRef.current, 
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, 
      0
    )
    .fromTo(spinnerRef.current, 
      { y: -30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, 
      0
    )
    
    // Hold
    .to({}, { duration: 1.0 }) 
    
    // Fade out
    .to(containerRef.current, {
      opacity: 0,
      duration: 0.6,
      ease: "power2.inOut"
    });

    return () => tl.kill();
  }, [onComplete]);

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#09090b] text-white"
    >
      <div ref={logoWrapperRef} className="flex items-center gap-2 mb-2 opacity-0">
        <img 
            src="/logo-512x512.png" 
            alt="Sandyy Logo" 
            className="w-14 h-14 object-contain" 
        />
        <h1 className="text-4xl font-sandyy tracking-wide text-zinc-200">Sandyy</h1>
      </div>
      
      <div ref={spinnerRef} className="opacity-0">
        <IOSSpinner size={48} className="text-white-500" />
      </div>
    </div>
  );
}