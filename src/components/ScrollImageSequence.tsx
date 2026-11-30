import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMAGES } from '../data/catalog';

gsap.registerPlugin(ScrollTrigger);

export function ScrollImageSequence() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sequence image sources using valid IMAGES keys
    const frameUrls = [
      IMAGES.shawlKashmiriBrown,
      IMAGES.shawlBannerWide,
      IMAGES.shawlMacroEmbroidery,
      IMAGES.catWinterShawls,
      IMAGES.catSweaters,
      IMAGES.catCardigans,
      IMAGES.catWinterSuits,
      IMAGES.catCoatsJackets,
      IMAGES.catAccessories,
      IMAGES.galleryOutdoorWinter,
      IMAGES.galleryLookKani,
      IMAGES.galleryLookTailored,
      IMAGES.shawlTraditionEmbroidered,
      IMAGES.shawlTraditionPashmina,
    ];

    // Expand frames to 40 smooth scrubbing steps
    const totalFrames = 40;
    const sequenceUrls: string[] = [];
    for (let i = 0; i < totalFrames; i++) {
      sequenceUrls.push(frameUrls[i % frameUrls.length]);
    }

    const images: HTMLImageElement[] = [];
    let loadedCount = 0;

    const renderFrame = (index: number) => {
      const img = images[index];
      if (img && img.complete) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const hRatio = canvas.width / img.width;
        const vRatio = canvas.height / img.height;
        const ratio = Math.max(hRatio, vRatio);
        const centerShiftX = (canvas.width - img.width * ratio) / 2;
        const centerShiftY = (canvas.height - img.height * ratio) / 2;
        ctx.drawImage(img, 0, 0, img.width, img.height, centerShiftX, centerShiftY, img.width * ratio, img.height * ratio);
      }
    };

    sequenceUrls.forEach((url, idx) => {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        loadedCount++;
        setLoadingProgress(Math.round((loadedCount / totalFrames) * 100));
        if (loadedCount === totalFrames) {
          setIsLoaded(true);
          canvas.width = 1200;
          canvas.height = 750;
          renderFrame(0);
        }
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === totalFrames) {
          setIsLoaded(true);
          canvas.width = 1200;
          canvas.height = 750;
          renderFrame(0);
        }
      };
      images[idx] = img;
    });

    let animationCtx: gsap.Context;

    const timer = setTimeout(() => {
      animationCtx = gsap.context(() => {
        const obj = { frame: 0 };
        gsap.to(obj, {
          frame: totalFrames - 1,
          snap: 'frame',
          ease: 'none',
          scrollTrigger: {
            trigger: container,
            start: 'top top',
            end: '+=2200',
            pin: true,
            scrub: 1.2,
            anticipatePin: 1,
          },
          onUpdate: () => {
            renderFrame(Math.round(obj.frame));
          },
        });
      }, container);
    }, 500);

    return () => {
      clearTimeout(timer);
      animationCtx?.revert();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === container) st.kill();
      });
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-[#0e0705] text-[#FDF9F3] flex flex-col items-center justify-center overflow-hidden border-t border-b border-[#321910]"
    >
      <div className="absolute top-12 left-0 right-0 z-20 text-center px-6">
        <span className="text-xs uppercase tracking-[0.3em] text-[#fb8305] font-semibold">
          Scroll-Based Cinematic Sequence
        </span>
        <h2 className="text-2xl md:text-4xl font-serif tracking-wide text-[#FDF9F3] mt-2">
          The Art of Hand-Loomed Cashmere Weaving
        </h2>
        <p className="text-stone-400 text-xs md:text-sm mt-1 max-w-lg mx-auto">
          Scroll down gently to scrub through the multi-stage artisanal heritage creation process.
        </p>
      </div>

      {!isLoaded && (
        <div className="absolute inset-0 bg-[#0e0705]/90 z-30 flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 border-4 border-[#fb8305] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-serif tracking-widest text-[#f8dbb9]">
            Loading Sequence Frames ({loadingProgress}%)...
          </p>
        </div>
      )}

      <div className="relative w-[90vw] md:w-[75vw] h-[65vh] md:h-[70vh] rounded-2xl overflow-hidden border border-[#4A2E23] shadow-[0_20px_50px_rgba(0,0,0,0.8)] mt-16 bg-[#1a0c07]">
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e0705]/80 via-transparent to-transparent pointer-events-none" />
        
        <div className="absolute bottom-6 left-8 right-8 flex items-center justify-between text-xs text-stone-300 font-mono tracking-widest">
          <span>FRAME SCRUBBER</span>
          <span className="text-[#fb8305]">SCROLL TO EXPLORE ↓</span>
          <span>ZARI & PASHM ATELIER</span>
        </div>
      </div>
    </div>
  );
}
