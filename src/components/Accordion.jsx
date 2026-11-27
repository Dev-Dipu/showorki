import React, { useState, useEffect, useRef } from "react";
import Panel from "./Panel";
import { panels } from "../data/panels";
import gsap from "gsap";
import { preloadRevealAssets } from "../utils/revealTextures";

const DEFAULT_VW = 7.8;
const INACTIVE_VW = 7.5;
const ACTIVE_VW = 60;

const Accordion = () => {
    const [activeIndex, setActiveIndex] = useState(null);
    const containerRef = useRef(null);
    const panelRefs = useRef([]);
    const thumbImgRefs = useRef([]);

    // Two copies ensure seamless infinite wrapping in both directions
    const repeatedPanels = [...panels, ...panels];
    const totalCount = repeatedPanels.length;

    const animRef = useRef({
        current: 0,
        target: 0,
        openFactor: 0,
        activeIdx: null,
        activeStartX: 0,
        isDragging: false,
        startX: 0,
        lastX: 0,
        didDrag: false,
    });

    useEffect(() => {
        preloadRevealAssets(panels.map((panel) => panel.image));

        const ctx = gsap.context(() => {
            gsap.from(".panel", {
                y: 1000,
                opacity: 0,
                duration: 1.4,
                stagger: {
                    from: "end",
                    amount: 0.2,
                },
                ease: "expo.inOut",
                delay: 0.2,
            });
        }, containerRef);

        return () => ctx.revert();
    }, []);

    useEffect(() => {
        let rafId;
        const container = containerRef.current;

        const animate = () => {
            const s = animRef.current;
            const vw = window.innerWidth / 100;
            const defaultW = DEFAULT_VW * vw;
            const inactiveW = INACTIVE_VW * vw;
            const activeW = ACTIVE_VW * vw;
            const totalDefaultW = totalCount * defaultW;
            const containerWidth = container?.offsetWidth || window.innerWidth;
            const halfContainer = containerWidth / 2;

            if (s.activeIdx === null && s.openFactor < 0.001) {
                // Infinite scroll mode
                s.current += (s.target - s.current) * 0.085;

                for (let i = 0; i < totalCount; i++) {
                    const panelEl = panelRefs.current[i];
                    if (!panelEl) continue;

                    const rawX = i * defaultW - s.current;
                    const wrappedX =
                        (((rawX + defaultW) % totalDefaultW) + totalDefaultW) %
                            totalDefaultW -
                        defaultW;

                    panelEl.style.width = `${defaultW}px`;
                    panelEl.style.translate = `${wrappedX}px 0px`;

                    // Horizontal parallax on folder thumbnail image
                    const thumbEl = thumbImgRefs.current[i];
                    if (thumbEl) {
                        const center = wrappedX + defaultW / 2;
                        const normalized = Math.max(
                            -1,
                            Math.min(1, (center - halfContainer) / halfContainer)
                        );
                        const parallaxX = -normalized * 22;
                        thumbEl.style.transform = `translate3d(${parallaxX}%, 0, 0) scale(1.38)`;
                    }
                }
            } else if (s.activeIdx !== null) {
                // Opening / open / closing transition synced around activeIdx
                const f = s.openFactor;
                const curActiveW = defaultW + (activeW - defaultW) * f;
                const curInactiveW = defaultW + (inactiveW - defaultW) * f;
                const targetCenterX = (containerWidth - activeW) / 2;
                const activeX =
                    s.activeStartX + (targetCenterX - s.activeStartX) * f;

                const halfCount = Math.floor(totalCount / 2);

                for (let i = 0; i < totalCount; i++) {
                    const panelEl = panelRefs.current[i];
                    if (!panelEl) continue;

                    let diff = i - s.activeIdx;
                    if (diff > halfCount) diff -= totalCount;
                    if (diff < -halfCount) diff += totalCount;

                    let x;
                    let w;
                    if (diff === 0) {
                        x = activeX;
                        w = curActiveW;
                    } else if (diff < 0) {
                        x = activeX + diff * curInactiveW;
                        w = curInactiveW;
                    } else {
                        x = activeX + curActiveW + (diff - 1) * curInactiveW;
                        w = curInactiveW;
                    }

                    panelEl.style.width = `${w}px`;
                    panelEl.style.translate = `${x}px 0px`;

                    const thumbEl = thumbImgRefs.current[i];
                    if (thumbEl) {
                        const center = x + w / 2;
                        const normalized = Math.max(
                            -1,
                            Math.min(1, (center - halfContainer) / halfContainer)
                        );
                        const parallaxX = -normalized * 22;
                        thumbEl.style.transform = `translate3d(${parallaxX}%, 0, 0) scale(1.38)`;
                    }
                }
            }

            rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafId);
    }, [totalCount]);

    const handlePanelClick = (idx) => {
        if (animRef.current.didDrag) return;

        const s = animRef.current;
        gsap.killTweensOf(s);

        if (activeIndex === idx) {
            // Closing active panel
            setActiveIndex(null);
            gsap.to(s, {
                openFactor: 0,
                duration: 0.8,
                ease: "power3.inOut",
                onComplete: () => {
                    // Sync infinite scroll offset to where activeIdx settled
                    const vw = window.innerWidth / 100;
                    const defaultW = DEFAULT_VW * vw;
                    s.current = idx * defaultW - s.activeStartX;
                    s.target = s.current;
                    s.activeIdx = null;
                },
            });
        } else {
            // Opening a panel from infinite scroll (or switching)
            const vw = window.innerWidth / 100;
            const defaultW = DEFAULT_VW * vw;
            const totalDefaultW = totalCount * defaultW;

            if (s.activeIdx === null) {
                const rawX = idx * defaultW - s.current;
                s.activeStartX =
                    (((rawX + defaultW) % totalDefaultW) + totalDefaultW) %
                        totalDefaultW -
                    defaultW;
            } else {
                // Switching from another open panel: compute current x of idx
                const containerWidth =
                    containerRef.current?.offsetWidth || window.innerWidth;
                const activeW = ACTIVE_VW * vw;
                const inactiveW = INACTIVE_VW * vw;
                const prevCenterX = (containerWidth - activeW) / 2;
                const halfCount = Math.floor(totalCount / 2);
                let diff = idx - s.activeIdx;
                if (diff > halfCount) diff -= totalCount;
                if (diff < -halfCount) diff += totalCount;
                const currentX =
                    diff < 0
                        ? prevCenterX + diff * inactiveW
                        : prevCenterX + activeW + (diff - 1) * inactiveW;
                s.activeStartX = currentX;
                s.openFactor = 0;
            }

            s.activeIdx = idx;
            setActiveIndex(idx);
            gsap.to(s, {
                openFactor: 1,
                duration: 0.8,
                ease: "power3.inOut",
            });
        }
    };

    const handleWheel = (e) => {
        if (activeIndex !== null) return;
        const delta =
            Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        animRef.current.target += delta * 1.1;
    };

    const handlePointerDown = (e) => {
        if (activeIndex !== null) return;
        animRef.current.isDragging = true;
        animRef.current.didDrag = false;
        animRef.current.startX = e.clientX;
        animRef.current.lastX = e.clientX;
    };

    const handlePointerMove = (e) => {
        if (!animRef.current.isDragging) return;
        const dx = e.clientX - animRef.current.lastX;
        if (Math.abs(e.clientX - animRef.current.startX) > 6) {
            animRef.current.didDrag = true;
        }
        animRef.current.lastX = e.clientX;
        animRef.current.target -= dx * 1.4;
    };

    const handlePointerUp = () => {
        animRef.current.isDragging = false;
    };

    return (
        <div
            ref={containerRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative h-screen w-full bg-[#191818] overflow-hidden select-none"
        >
            {repeatedPanels.map((panel, idx) => (
                <Panel
                    key={`${panel.id}-${idx}`}
                    ref={(el) => {
                        panelRefs.current[idx] = el;
                    }}
                    thumbImgRef={(el) => {
                        thumbImgRefs.current[idx] = el;
                    }}
                    data={panel}
                    isActive={activeIndex === idx}
                    isAnyActive={activeIndex !== null}
                    onClick={() => handlePanelClick(idx)}
                />
            ))}
        </div>
    );
};

export default Accordion;
