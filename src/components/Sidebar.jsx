import React from "react";
import {
    Spinner,
    FileText,
    MagnifyingGlass,
    BookmarkSimple,
    ArrowCounterClockwise,
    CaretLeft,
    CaretRight,
} from "@phosphor-icons/react";

const Sidebar = ({
    showBookmarksOnly,
    isSearchOpen,
    onShowAll,
    onToggleBookmarksView,
    onToggleSearch,
    onReload,
    onPrev,
    onNext,
}) => {
    const isAllActive = !showBookmarksOnly && !isSearchOpen;
    const isBookmarksActive = showBookmarksOnly && !isSearchOpen;

    return (
        <div className="h-full p-6">
            <div className="px-4 w-20 h-full bg-[#191818] flex flex-col justify-between items-center py-5 border border-[#9F9F9F] z-[100] rounded-2xl">
                {/* Top */}
                <div className="flex flex-col items-center">
                    <div className="w-10 h-10 flex justify-center items-center text-white mb-5">
                        <Spinner size={24} className="animate-spin-slow" />
                    </div>
                </div>

                {/* Middle */}
                <div className="flex flex-col gap-3">
                    <button
                        type="button"
                        onClick={onShowAll}
                        aria-label="All folders"
                        className={
                            isAllActive
                                ? "w-10 h-10 flex justify-center items-center text-[#312E2E] bg-[#F4F4F4] rounded-lg cursor-pointer transition"
                                : "icon-btn"
                        }
                    >
                        <FileText size={20} />
                    </button>

                    <button
                        type="button"
                        onClick={onToggleSearch}
                        aria-label="Search folders"
                        className={
                            isSearchOpen
                                ? "w-10 h-10 flex justify-center items-center text-[#312E2E] bg-[#F4F4F4] rounded-lg cursor-pointer transition"
                                : "icon-btn"
                        }
                    >
                        <MagnifyingGlass size={18} />
                    </button>

                    <button
                        type="button"
                        onClick={onToggleBookmarksView}
                        aria-label="Bookmarked folders"
                        className={
                            isBookmarksActive
                                ? "w-10 h-10 flex justify-center items-center text-[#312E2E] bg-[#F4F4F4] rounded-lg cursor-pointer transition"
                                : "icon-btn"
                        }
                    >
                        <BookmarkSimple
                            size={18}
                            weight={isBookmarksActive ? "fill" : "regular"}
                        />
                    </button>

                    <button
                        type="button"
                        onClick={onReload}
                        aria-label="Reload folders"
                        className="icon-btn"
                    >
                        <ArrowCounterClockwise size={16} />
                    </button>
                </div>

                {/* Bottom */}
                <div className="flex flex-col gap-2">
                    <button
                        type="button"
                        onClick={onPrev}
                        aria-label="Previous"
                        className="icon-btn"
                    >
                        <CaretLeft size={14} />
                    </button>
                    <button
                        type="button"
                        onClick={onNext}
                        aria-label="Next"
                        className="icon-btn"
                    >
                        <CaretRight size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
