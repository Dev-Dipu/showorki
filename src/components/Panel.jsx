import React, { useRef, useEffect } from "react";
import gsap from "gsap";
import { X } from "@phosphor-icons/react";
import ShaderReveal from "./ShaderReveal";
import HorizontalParallaxGallery from "./HorizontalParallaxGallery";
import { loadRevealTexture } from "../utils/revealTextures";

const DEFAULT_GALLERY = [
    "https://cdn.cosmos.so/e8eaf7c3-e472-4778-ab82-849fdcdc2d7b?format=webp&w=2048",
    "https://cdn.cosmos.so/034752a9-581f-4a7e-8375-b85881d0c3fe?format=webp",
    "https://cdn.cosmos.so/5de66b83-5920-45c1-a3a8-81bdb2d24a10?format=webp",
    "https://cdn.cosmos.so/7de3a983-ba06-447f-8e3a-f8baba8e59b4?format=webp",
    "https://cdn.cosmos.so/e9a9d991-b4a1-4fec-9272-be6ad5a647d9?format=webp",
];

const Panel = ({ data, index, isActive, onClick, isAnyActive }) => {
    const panelRef = useRef(null);
    const contentRef = useRef(null);
    const textRef = useRef(null);
    const isFirstRender = useRef(true);

    useEffect(() => {
        const panelEl = panelRef.current;
        const contentEl = contentRef.current;
        const textEl = textRef.current;

        if (isFirstRender.current) {
            isFirstRender.current = false;
            gsap.set(panelEl, {
                width: "7.8vw",
                minWidth: "7.8vw",
            });
            gsap.set(contentEl, {
                opacity: 0,
                visibility: "hidden",
                pointerEvents: "none",
            });
            gsap.set(textEl, { opacity: 1 });
            return;
        }

        gsap.killTweensOf([panelEl, contentEl, textEl]);

        if (isActive) {
            // Active State
            gsap.to(panelEl, {
                width: "60vw",
                minWidth: "60vw",
                duration: 0.8,
                ease: "power3.inOut",
            });

            // Smoothly scroll container to center the active panel at its final position
            const container = panelEl?.closest(".overflow-x-auto");
            if (container) {
                gsap.killTweensOf(container);
                const containerWidth = container.offsetWidth;
                const targetPanelWidth = window.innerWidth * 0.6; // 60vw
                const inactivePanelWidth = window.innerWidth * 0.075; // 7.5vw
                const finalRelativeLeft = index * inactivePanelWidth;

                const targetScrollLeft = Math.max(
                    0,
                    finalRelativeLeft -
                        containerWidth / 2 +
                        targetPanelWidth / 2
                );

                gsap.to(container, {
                    scrollLeft: targetScrollLeft,
                    duration: 0.8,
                    ease: "power3.inOut",
                });
            }

            if (contentEl) {
                gsap.set(contentEl, {
                    visibility: "visible",
                    pointerEvents: "auto",
                });
                gsap.to(contentEl, {
                    opacity: 1,
                    duration: 0.35,
                    delay: 0.12,
                    ease: "power2.out",
                });
            }

            gsap.to(textEl, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.out",
            });
        } else if (isAnyActive) {
            // Inactive State (when another panel is active)
            gsap.to(panelEl, {
                width: "7.5vw",
                minWidth: "7.5vw",
                duration: 0.8,
                ease: "power3.inOut",
            });

            gsap.to(contentEl, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.out",
                onComplete: () => {
                    if (contentEl) {
                        gsap.set(contentEl, {
                            visibility: "hidden",
                            pointerEvents: "none",
                        });
                    }
                },
            });

            gsap.to(textEl, {
                opacity: 1,
                duration: 0.4,
                delay: 0.25,
            });
        } else {
            // Default State (no panels active)
            gsap.to(panelEl, {
                width: "7.8vw",
                minWidth: "7.8vw",
                duration: 0.8,
                ease: "power3.inOut",
            });

            gsap.to(contentEl, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.out",
                onComplete: () => {
                    if (contentEl) {
                        gsap.set(contentEl, {
                            visibility: "hidden",
                            pointerEvents: "none",
                        });
                    }
                },
            });

            gsap.to(textEl, {
                opacity: 1,
                duration: 0.4,
                delay: 0.25,
            });
        }
    }, [isActive, isAnyActive, index]);

    const handlePreload = () => {
        loadRevealTexture("/smoke_mask.png");
        loadRevealTexture(data.image);
    };

    const galleryImages = data.gallery?.length ? data.gallery : DEFAULT_GALLERY;

    return (
        <div
            ref={panelRef}
            onClick={!isActive ? onClick : undefined}
            onMouseEnter={handlePreload}
            style={{
                backgroundColor: data.color,
                width: "7.8vw",
                minWidth: "7.8vw",
            }}
            className="panel relative shrink-0 flex flex-col h-full overflow-hidden cursor-pointer border-r border-black/10 will-change-[width]"
        >
            {/* Collapsed Panel */}
            <div
                ref={textRef}
                className="panel-collapsed absolute inset-0 flex flex-col justify-between items-center px-2 py-5"
            >
                {/* Header */}
                <div className="flex gap-2 h-1/3">
                    <span className="vertical-text leading-none text-[12px] tracking-[2px] font-pp font-semibold">
                        {data.title}
                    </span>
                    <img
                        src={data.image}
                        alt="thumb"
                        className="w-16 h-16 object-cover"
                    />
                </div>

                {/* Center Large Text */}
                <div className="flex flex-col items-center justify-center opacity-80 h-1/3 border-y">
                    <h1 className="font-eight text-2xl leading-[0.9]">WEB</h1>
                    <h1 className="font-eight text-2xl leading-[0.9]">
                        DESIGN
                    </h1>
                    <h1 className="font-eight text-2xl leading-[0.9]">SINCE</h1>
                    <h1 className="font-eight text-2xl leading-[0.9]">{data.year}</h1>
                </div>

                {/* Footer */}
                <div className="flex justify-center items-end gap-2 h-1/3">
                    <span className="vertical-text text-[12px] font-pp font-semibold leading-tight">
                        {data.year} / ARCHIVE
                    </span>

                    <div className="h-18 w-fit rounded-sm flex flex-col items-center">
                        <img
                            src={"/ticket.png"}
                            alt="ticket"
                            className="h-full w-full object-contain"
                        />
                    </div>
                </div>
            </div>

            {/* Expanded Panel */}
            <div
                ref={contentRef}
                style={{ visibility: "hidden" }}
                className="panel-expanded opacity-0 pointer-events-none absolute top-0 left-0 bottom-0 w-[60vw] min-w-[60vw] flex flex-col bg-[#EBEBEB] text-black p-8 overflow-y-auto no-scrollbar"
            >
                {/* Close Button */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onClick();
                    }}
                    className="absolute top-6 right-6 text-2xl cursor-pointer z-50 hover:rotate-90 transition-transform duration-300"
                >
                    <X size={24} />
                </button>

                {/* Top Section */}
                <div className="flex w-full gap-10 h-[45%] min-h-[300px]">
                    {/* Main Image */}
                    <div className="w-[40%] h-full">
                        <img
                            src={data.image}
                            alt={data.title}
                            className="w-full h-full object-cover block"
                        />
                    </div>

                    {/* Header Info */}
                    <div className="flex-1 flex flex-col justify-between py-2">
                        <div>
                            <h2 className="text-5xl font-eight leading-[0.9] text-[#1a1a1a]">
                                WEB DESIGN SINCE <br />
                                {data.year}
                            </h2>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-sm font-pp tracking-widest uppercase text-[#555] leading-tight">
                                {data.year} / ARCHIVE
                            </span>
                            <h1 className="text-4xl font-pp font-medium text-[#1a1a1a] leading-tight">
                                {data.title}
                            </h1>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className="my-8 w-full" />

                {/* Middle Section */}
                <div className="flex w-full gap-10 mb-8">
                    {/* Description */}
                    <div className="w-1/2">
                        <p className="text-[15px] leading-tight font-pp text-[#333] text-justify">
                            <span className="float-left text-5xl font-eight leading-[0.8] mr-3 mt-[-4px]">
                                I
                            </span>
                            {data.description} took this shot without thinking
                            much, but later it felt like the universe had paused
                            for me. A single second captured between who I was
                            and who I'm becoming. Maybe that's why I keep coming
                            back to this frame - it feels like a quiet turning
                            point.
                        </p>
                    </div>

                    {/* Flower Graphic / Shader Reveal */}
                    <div className="w-1/2 flex justify-center items-center relative h-[300px]">
                        <div className="absolute inset-0 flex justify-center items-center opacity-10 pointer-events-none">
                            {/* Background texture or shape if needed */}
                        </div>
                        <div className="w-[300px] h-[300px] shrink-0">
                            {isActive && (
                                <ShaderReveal
                                    image={data.image}
                                    color={data.color}
                                    isActive={isActive}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Infinite Horizontal Parallax Gallery */}
                <div className="mt-auto">
                    <HorizontalParallaxGallery
                        images={galleryImages}
                        isActive={isActive}
                    />
                </div>
            </div>
        </div>
    );
};

export default Panel;
