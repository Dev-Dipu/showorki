import React, { useState, useEffect, useRef } from "react";
import Panel from "./Panel";
import { panels } from "../data/panels";
import gsap from "gsap";
import { preloadRevealAssets } from "../utils/revealTextures";

const DEFAULT_VW = 7.8;
const INACTIVE_VW = 7.5;
const ACTIVE_VW = 60;

const getSearchMatchState = (panel, rawQuery) => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return "none";

    const title = panel.title.toLowerCase();
    const subtitle = panel.subtitle.toLowerCase();
    const english = panel.english.toLowerCase();
    const year = panel.year.toLowerCase();

    if (title === q || subtitle === q || english === q) {
        return "exact";
    }
    if (
        title.includes(q) ||
        subtitle.includes(q) ||
        english.includes(q) ||
        year.includes(q)
    ) {
        return "partial";
    }
    return "none";
};

const Accordion = ({
    bookmarkedIds = [],
    onToggleBookmark,
    showBookmarksOnly = false,
    isSearchOpen = false,
    searchQuery = "",
    reloadTrigger = 0,
    navTrigger = { dir: 0, tick: 0 },
    onActiveChange,
}) => {
    const [activeIndex, setActiveIndex] = useState(null);
    const containerRef = useRef(null);
    const panelRefs = useRef([]);
    const thumbImgRefs = useRef([]);
    const hasMountedFilter = useRef(false);
    const lastReloadTrigger = useRef(0);

    useEffect(() => {
        onActiveChange?.(activeIndex !== null);
    }, [activeIndex, onActiveChange]);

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
        showBookmarksOnly: false,
        bookmarkedIds: [],
        isSearchOpen: false,
        searchQuery: "",
        panelX: new Array(totalCount).fill(0),
        alignBookmarks: false,
        alignProgress: 0,
        alignStartX: new Array(totalCount).fill(0),
    });

    animRef.current.showBookmarksOnly = showBookmarksOnly;
    animRef.current.bookmarkedIds = bookmarkedIds;
    animRef.current.isSearchOpen = isSearchOpen;
    animRef.current.searchQuery = searchQuery;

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

    // Replay initial folder-in entrance animation when Sidebar reload is clicked
    useEffect(() => {
        if (reloadTrigger === 0 || reloadTrigger === lastReloadTrigger.current) {
            return;
        }
        lastReloadTrigger.current = reloadTrigger;

        const s = animRef.current;
        const allEls = panelRefs.current.filter(Boolean);
        gsap.killTweensOf(allEls);
        gsap.killTweensOf(s);

        s.openFactor = 0;
        s.activeIdx = null;
        s.current = 0;
        s.target = 0;
        s.alignBookmarks = false;
        s.alignProgress = 0;
        if (s.showBookmarksOnly) {
            s.skipFilterAnim = true;
        }
        setActiveIndex(null);

        gsap.set(allEls, { pointerEvents: "auto" });
        gsap.fromTo(
            allEls,
            { y: 1000, opacity: 0 },
            {
                y: 0,
                opacity: 1,
                duration: 1.4,
                stagger: {
                    from: "end",
                    amount: 0.2,
                },
                ease: "expo.inOut",
                delay: 0.1,
            }
        );
    }, [reloadTrigger]);

    // Search mode: drop all folders down, pop 20% for partial matches, 100% for exact match
    useEffect(() => {
        const s = animRef.current;

        if (!isSearchOpen) {
            if (!hasMountedFilter.current) return;
            if (
                !s.showBookmarksOnly &&
                reloadTrigger === lastReloadTrigger.current
            ) {
                const allEls = panelRefs.current.filter(Boolean);
                gsap.killTweensOf(allEls);
                gsap.set(allEls, { pointerEvents: "auto" });
                gsap.to(allEls, {
                    y: 0,
                    opacity: 1,
                    duration: 1.15,
                    stagger: { from: "end", amount: 0.22 },
                    ease: "expo.inOut",
                });
            }
            return;
        }

        if (s.activeIdx !== null) {
            gsap.killTweensOf(s);
            s.openFactor = 0;
            s.activeIdx = null;
            setActiveIndex(null);
        }

        const peekY = window.innerHeight * 0.8; // 20% visible from bottom

        repeatedPanels.forEach((panel, idx) => {
            const el = panelRefs.current[idx];
            if (!el) return;

            gsap.killTweensOf(el);

            if (idx >= panels.length) {
                gsap.set(el, { pointerEvents: "none" });
                gsap.to(el, {
                    y: 1000,
                    opacity: 0,
                    duration: 0.7,
                    ease: "expo.inOut",
                });
                return;
            }

            const matchState = getSearchMatchState(panel, searchQuery);
            if (matchState === "exact") {
                gsap.set(el, { pointerEvents: "auto" });
                gsap.to(el, {
                    y: 0,
                    opacity: 1,
                    duration: 0.75,
                    ease: "back.out(1.2)",
                });
            } else if (matchState === "partial") {
                gsap.set(el, { pointerEvents: "auto" });
                gsap.to(el, {
                    y: peekY,
                    opacity: 1,
                    duration: 0.65,
                    ease: "back.out(1.7)",
                });
            } else {
                gsap.set(el, { pointerEvents: "none" });
                gsap.to(el, {
                    y: 1000,
                    opacity: 0,
                    duration: 0.75,
                    ease: "expo.inOut",
                });
            }
        });
    }, [isSearchOpen, searchQuery]);

    // Smooth drop-down / rise-up animation ONLY when toggling Bookmark filter
    useEffect(() => {
        if (!hasMountedFilter.current) {
            hasMountedFilter.current = true;
            return;
        }
        if (animRef.current.skipFilterAnim) {
            animRef.current.skipFilterAnim = false;
            return;
        }
        if (animRef.current.isSearchOpen) {
            return;
        }

        const s = animRef.current;
        const currentBookmarkedIds = s.bookmarkedIds;

        // Close any open folder before filtering
        if (s.activeIdx !== null) {
            gsap.killTweensOf(s);
            s.openFactor = 0;
            s.activeIdx = null;
            setActiveIndex(null);
        }

        const allEls = panelRefs.current.filter(Boolean);
        gsap.killTweensOf(allEls);
        gsap.killTweensOf(s);
        s.alignBookmarks = false;
        s.alignProgress = 0;

        if (showBookmarksOnly) {
            const hideEls = [];
            const keepEls = [];

            repeatedPanels.forEach((panel, idx) => {
                const el = panelRefs.current[idx];
                if (!el) return;
                const isPrimaryBookmarked =
                    idx < panels.length &&
                    currentBookmarkedIds.includes(panel.id);
                if (isPrimaryBookmarked) {
                    keepEls.push(el);
                } else {
                    hideEls.push(el);
                }
            });

            if (keepEls.length) {
                gsap.set(keepEls, { pointerEvents: "auto" });
                gsap.to(keepEls, {
                    y: 0,
                    opacity: 1,
                    duration: 0.6,
                    ease: "power2.out",
                });
            }

            if (hideEls.length) {
                gsap.set(hideEls, { pointerEvents: "none" });
                const tl = gsap.timeline();
                // Step 1: Unbookmarked folders anticipate upward slightly, then drop down
                tl.to(hideEls, {
                    y: -22,
                    duration: 0.22,
                    stagger: {
                        from: "end",
                        amount: 0.12,
                    },
                    ease: "power2.out",
                }).to(hideEls, {
                    y: 1000,
                    opacity: 0,
                    duration: 0.95,
                    stagger: {
                        from: "end",
                        amount: 0.22,
                    },
                    ease: "expo.inOut",
                    onComplete: () => {
                        // Step 2: Snapshot current positions & slide remaining bookmarked folders with anticipation
                        for (let i = 0; i < panels.length; i++) {
                            s.alignStartX[i] = s.panelX[i];
                        }
                        s.alignBookmarks = true;
                        s.alignProgress = 0;
                        gsap.to(s, {
                            alignProgress: 1,
                            duration: 1.05,
                            ease: "back.inOut(1.25)",
                        });
                    },
                });
            }
        } else {
            gsap.set(allEls, { pointerEvents: "auto" });
            gsap.to(allEls, {
                y: 0,
                opacity: 1,
                duration: 1.25,
                stagger: {
                    from: "end",
                    amount: 0.25,
                },
                ease: "expo.inOut",
            });
        }
    }, [showBookmarksOnly]);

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

            if (s.isSearchOpen) {
                // Search mode layout: center matched folders horizontally
                const matchedOrder = [];
                for (let i = 0; i < panels.length; i++) {
                    if (
                        getSearchMatchState(panels[i], s.searchQuery) !== "none"
                    ) {
                        matchedOrder.push(i);
                    }
                }

                const f = s.openFactor;
                const curActiveW = defaultW + (activeW - defaultW) * f;
                const curInactiveW = defaultW + (inactiveW - defaultW) * f;
                const activeOrderPos =
                    s.activeIdx !== null
                        ? matchedOrder.indexOf(s.activeIdx)
                        : -1;
                const totalOpenWidth =
                    Math.max(0, matchedOrder.length - 1) * inactiveW + activeW;
                const shouldCenter = totalOpenWidth > containerWidth;
                const targetActiveX = shouldCenter
                    ? (containerWidth - activeW) / 2
                    : Math.max(0, activeOrderPos) * curInactiveW;
                const activeX =
                    s.activeIdx !== null
                        ? s.activeStartX + (targetActiveX - s.activeStartX) * f
                        : 0;

                const groupWidth = matchedOrder.length * defaultW;
                const groupStartX = Math.max(
                    0,
                    (containerWidth - groupWidth) / 2
                );

                matchedOrder.forEach((panelIdx, orderPos) => {
                    const panelEl = panelRefs.current[panelIdx];
                    if (!panelEl) return;

                    let targetX;
                    let w;
                    if (s.activeIdx !== null && activeOrderPos !== -1) {
                        const diff = orderPos - activeOrderPos;
                        if (diff === 0) {
                            targetX = activeX;
                            w = curActiveW;
                        } else if (diff < 0) {
                            targetX = activeX + diff * curInactiveW;
                            w = curInactiveW;
                        } else {
                            targetX =
                                activeX + curActiveW + (diff - 1) * curInactiveW;
                            w = curInactiveW;
                        }
                        s.panelX[panelIdx] = targetX;
                    } else {
                        targetX = groupStartX + orderPos * defaultW;
                        w = defaultW;
                        s.panelX[panelIdx] +=
                            (targetX - s.panelX[panelIdx]) * 0.14;
                    }

                    const x = s.panelX[panelIdx];
                    panelEl.style.width = `${w}px`;
                    panelEl.style.translate = `${x}px 0px`;

                    const thumbEl = thumbImgRefs.current[panelIdx];
                    if (thumbEl) {
                        const center = x + w / 2;
                        const normalized = Math.max(
                            -1,
                            Math.min(1, (center - halfContainer) / halfContainer)
                        );
                        const parallaxX = -normalized * 22;
                        thumbEl.style.transform = `translate3d(${parallaxX}%, 0, 0) scale(1.38)`;
                    }
                });
            } else if (s.showBookmarksOnly) {
                // Filtered bookmarks layout
                const bookmarkedOrder = [];
                for (let i = 0; i < panels.length; i++) {
                    if (s.bookmarkedIds.includes(panels[i].id)) {
                        bookmarkedOrder.push(i);
                    }
                }

                const f = s.openFactor;
                const curActiveW = defaultW + (activeW - defaultW) * f;
                const curInactiveW = defaultW + (inactiveW - defaultW) * f;
                const activeOrderPos =
                    s.activeIdx !== null
                        ? bookmarkedOrder.indexOf(s.activeIdx)
                        : -1;
                const totalOpenWidth =
                    Math.max(0, bookmarkedOrder.length - 1) * inactiveW +
                    activeW;
                const shouldCenter = totalOpenWidth > containerWidth;
                const targetActiveX = shouldCenter
                    ? (containerWidth - activeW) / 2
                    : Math.max(0, activeOrderPos) * curInactiveW;
                const activeX =
                    s.activeIdx !== null
                        ? s.activeStartX + (targetActiveX - s.activeStartX) * f
                        : 0;

                bookmarkedOrder.forEach((panelIdx, orderPos) => {
                    const panelEl = panelRefs.current[panelIdx];
                    if (!panelEl) return;

                    let targetX;
                    let w;
                    if (s.activeIdx !== null && activeOrderPos !== -1) {
                        const diff = orderPos - activeOrderPos;
                        if (diff === 0) {
                            targetX = activeX;
                            w = curActiveW;
                        } else if (diff < 0) {
                            targetX = activeX + diff * curInactiveW;
                            w = curInactiveW;
                        } else {
                            targetX =
                                activeX + curActiveW + (diff - 1) * curInactiveW;
                            w = curInactiveW;
                        }
                        s.panelX[panelIdx] = targetX;
                    } else if (s.alignBookmarks) {
                        const startX = s.alignStartX[panelIdx] ?? 0;
                        targetX = orderPos * defaultW;
                        w = defaultW;
                        s.panelX[panelIdx] =
                            startX + (targetX - startX) * s.alignProgress;
                    } else {
                        // Hold current x while unbookmarked folders drop down
                        w = defaultW;
                    }

                    const x = s.panelX[panelIdx];
                    panelEl.style.width = `${w}px`;
                    panelEl.style.translate = `${x}px 0px`;

                    const thumbEl = thumbImgRefs.current[panelIdx];
                    if (thumbEl) {
                        const center = x + w / 2;
                        const normalized = Math.max(
                            -1,
                            Math.min(1, (center - halfContainer) / halfContainer)
                        );
                        const parallaxX = -normalized * 22;
                        thumbEl.style.transform = `translate3d(${parallaxX}%, 0, 0) scale(1.38)`;
                    }
                });
            } else if (s.activeIdx === null && s.openFactor < 0.001) {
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

                    s.panelX[i] = wrappedX;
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

                    s.panelX[i] = x;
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

    // Handle Sidebar left/right navigation arrows
    useEffect(() => {
        if (!navTrigger || navTrigger.tick === 0) return;

        const s = animRef.current;
        const dir = navTrigger.dir;

        if (s.activeIdx !== null) {
            let targetIdx = null;

            if (s.showBookmarksOnly) {
                const bookmarkedOrder = [];
                for (let i = 0; i < panels.length; i++) {
                    if (s.bookmarkedIds.includes(panels[i].id)) {
                        bookmarkedOrder.push(i);
                    }
                }
                if (bookmarkedOrder.length > 1) {
                    const pos = bookmarkedOrder.indexOf(s.activeIdx);
                    const nextPos =
                        (pos + dir + bookmarkedOrder.length) %
                        bookmarkedOrder.length;
                    targetIdx = bookmarkedOrder[nextPos];
                }
            } else if (s.isSearchOpen) {
                const matchedOrder = [];
                for (let i = 0; i < panels.length; i++) {
                    if (
                        getSearchMatchState(panels[i], s.searchQuery) !== "none"
                    ) {
                        matchedOrder.push(i);
                    }
                }
                if (matchedOrder.length > 1) {
                    const pos = matchedOrder.indexOf(s.activeIdx);
                    const nextPos =
                        (pos + dir + matchedOrder.length) % matchedOrder.length;
                    targetIdx = matchedOrder[nextPos];
                }
            } else {
                targetIdx = (s.activeIdx + dir + totalCount) % totalCount;
            }

            if (targetIdx !== null && targetIdx !== s.activeIdx) {
                const vw = window.innerWidth / 100;
                const inactiveW = INACTIVE_VW * vw;
                const activeW = ACTIVE_VW * vw;
                const containerWidth =
                    containerRef.current?.offsetWidth || window.innerWidth;

                gsap.killTweensOf(s);
                if (s.showBookmarksOnly || s.isSearchOpen) {
                    s.activeStartX = s.panelX[targetIdx] ?? 0;
                    if (s.isSearchOpen && panelRefs.current[targetIdx]) {
                        gsap.to(panelRefs.current[targetIdx], {
                            y: 0,
                            opacity: 1,
                            duration: 0.65,
                            ease: "power3.out",
                        });
                    }
                } else {
                    const prevCenterX = (containerWidth - activeW) / 2;
                    const halfCount = Math.floor(totalCount / 2);
                    let diff = targetIdx - s.activeIdx;
                    if (diff > halfCount) diff -= totalCount;
                    if (diff < -halfCount) diff += totalCount;
                    s.activeStartX =
                        diff < 0
                            ? prevCenterX + diff * inactiveW
                            : prevCenterX + activeW + (diff - 1) * inactiveW;
                }

                s.openFactor = 0;
                s.activeIdx = targetIdx;
                setActiveIndex(targetIdx);
                gsap.to(s, {
                    openFactor: 1,
                    duration: 1.25,
                    ease: "power3.inOut",
                });
            }
        } else if (!s.showBookmarksOnly && !s.isSearchOpen) {
            const step = (window.innerWidth / 100) * DEFAULT_VW * 3;
            s.target += dir * step;
        }
    }, [navTrigger, totalCount]);

    const handlePanelClick = (idx) => {
        if (animRef.current.didDrag) return;

        const s = animRef.current;
        gsap.killTweensOf(s);

        if (activeIndex === idx) {
            // Closing active panel
            setActiveIndex(null);
            if (s.isSearchOpen && panelRefs.current[idx]) {
                const matchState = getSearchMatchState(
                    panels[idx],
                    s.searchQuery
                );
                if (matchState === "partial") {
                    gsap.to(panelRefs.current[idx], {
                        y: window.innerHeight * 0.8,
                        duration: 0.75,
                        ease: "back.out(1.4)",
                    });
                }
            }
            gsap.to(s, {
                openFactor: 0,
                duration: 1.2,
                ease: "power3.inOut",
                onComplete: () => {
                    if (!s.showBookmarksOnly && !s.isSearchOpen) {
                        const vw = window.innerWidth / 100;
                        const defaultW = DEFAULT_VW * vw;
                        s.current = idx * defaultW - s.activeStartX;
                        s.target = s.current;
                    }
                    s.activeIdx = null;
                },
            });
        } else {
            // Opening a panel from current position (or switching)
            const vw = window.innerWidth / 100;
            const defaultW = DEFAULT_VW * vw;
            const totalDefaultW = totalCount * defaultW;

            if (s.showBookmarksOnly || s.isSearchOpen) {
                s.activeStartX = s.panelX[idx] ?? 0;
                s.openFactor = 0;
                if (s.isSearchOpen && panelRefs.current[idx]) {
                    gsap.to(panelRefs.current[idx], {
                        y: 0,
                        opacity: 1,
                        duration: 0.65,
                        ease: "power3.out",
                    });
                }
            } else if (s.activeIdx === null) {
                const rawX = idx * defaultW - s.current;
                s.activeStartX =
                    (((rawX + defaultW) % totalDefaultW) + totalDefaultW) %
                        totalDefaultW -
                    defaultW;
            } else {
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
                duration: 1.25,
                ease: "power3.inOut",
            });
        }
    };

    const handleWheel = (e) => {
        if (activeIndex !== null || showBookmarksOnly || isSearchOpen) return;
        const delta =
            Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        animRef.current.target += delta * 1.1;
    };

    const handlePointerDown = (e) => {
        if (activeIndex !== null || showBookmarksOnly || isSearchOpen) return;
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
            {showBookmarksOnly && !isSearchOpen && bookmarkedIds.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <p className="font-pp text-sm tracking-widest uppercase text-white/40">
                        No bookmarked folders yet
                    </p>
                </div>
            )}

            {isSearchOpen &&
                searchQuery.trim() !== "" &&
                !panels.some(
                    (panel) =>
                        getSearchMatchState(panel, searchQuery) !== "none"
                ) && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <p className="font-pp text-sm tracking-widest uppercase text-white/40">
                            No matching folders found
                        </p>
                    </div>
                )}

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
                    isBookmarked={bookmarkedIds.includes(panel.id)}
                    onToggleBookmark={onToggleBookmark}
                    onClick={() => handlePanelClick(idx)}
                />
            ))}
        </div>
    );
};

export default Accordion;
