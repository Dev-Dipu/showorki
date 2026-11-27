import React, { useEffect, useRef } from "react";

const CARD_WIDTH = 155;
const CARD_GAP = 16;
const STEP = CARD_WIDTH + CARD_GAP;

const HorizontalParallaxGallery = ({ images, isActive }) => {
    const containerRef = useRef(null);
    const cardRefs = useRef([]);
    const imgRefs = useRef([]);

    const stateRef = useRef({
        current: 0,
        target: 0,
        isDragging: false,
        startX: 0,
        lastX: 0,
    });

    // Duplicate items enough times to always fill the viewport seamlessly
    const repeatedImages = [...images, ...images, ...images];
    const totalCount = repeatedImages.length;
    const totalWidth = totalCount * STEP;

    useEffect(() => {
        if (!isActive) return;

        let rafId;
        const container = containerRef.current;

        const animate = () => {
            const state = stateRef.current;
            state.current += (state.target - state.current) * 0.085;

            const containerWidth = container?.offsetWidth || 800;
            const halfContainer = containerWidth / 2;

            for (let i = 0; i < totalCount; i++) {
                const cardEl = cardRefs.current[i];
                const imgEl = imgRefs.current[i];
                if (!cardEl || !imgEl) continue;

                // Infinite wrap-around position in [-STEP, totalWidth - STEP)
                const rawX = i * STEP - state.current;
                const wrappedX =
                    (((rawX + STEP) % totalWidth) + totalWidth) % totalWidth -
                    STEP;

                cardEl.style.transform = `translate3d(${wrappedX}px, 0, 0)`;

                // Horizontal parallax: normalized offset from container center [-1, 1]
                const cardCenter = wrappedX + CARD_WIDTH / 2;
                const normalized = Math.max(
                    -1,
                    Math.min(1, (cardCenter - halfContainer) / halfContainer)
                );

                // Shift inner image opposite to card travel for stronger depth parallax
                const parallaxX = -normalized * 28;
                imgEl.style.transform = `translate3d(${parallaxX}%, 0, 0) scale(1.45)`;
            }

            rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafId);
    }, [isActive, totalCount, totalWidth]);

    const handleWheel = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const delta =
            Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        stateRef.current.target += delta * 1.1;
    };

    const handlePointerDown = (e) => {
        stateRef.current.isDragging = true;
        stateRef.current.startX = e.clientX;
        stateRef.current.lastX = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e) => {
        if (!stateRef.current.isDragging) return;
        const dx = e.clientX - stateRef.current.lastX;
        stateRef.current.lastX = e.clientX;
        stateRef.current.target -= dx * 1.6;
    };

    const handlePointerUp = (e) => {
        if (!stateRef.current.isDragging) return;
        stateRef.current.isDragging = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    return (
        <div
            ref={containerRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full h-[225px] overflow-hidden select-none cursor-grab active:cursor-grabbing touch-pan-y"
        >
            {repeatedImages.map((img, i) => (
                <div
                    key={i}
                    ref={(el) => {
                        cardRefs.current[i] = el;
                    }}
                    style={{ width: `${CARD_WIDTH}px` }}
                    className="absolute top-0 left-0 h-full overflow-hidden bg-gray-200 will-change-transform"
                >
                    <img
                        ref={(el) => {
                            imgRefs.current[i] = el;
                        }}
                        src={img}
                        alt="gallery"
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none will-change-transform"
                    />
                </div>
            ))}
        </div>
    );
};

export default HorizontalParallaxGallery;
