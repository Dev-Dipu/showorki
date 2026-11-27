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
    onShowAll,
    onToggleBookmarksView,
    onReload,
}) => {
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
                            !showBookmarksOnly
                                ? "w-10 h-10 flex justify-center items-center text-[#312E2E] bg-[#F4F4F4] rounded-lg cursor-pointer transition"
                                : "icon-btn"
                        }
                    >
                        <FileText size={20} />
                    </button>

                    <div className="icon-btn">
                        <MagnifyingGlass size={18} />
                    </div>

                    <button
                        type="button"
                        onClick={onToggleBookmarksView}
                        aria-label="Bookmarked folders"
                        className={
                            showBookmarksOnly
                                ? "w-10 h-10 flex justify-center items-center text-[#312E2E] bg-[#F4F4F4] rounded-lg cursor-pointer transition"
                                : "icon-btn"
                        }
                    >
                        <BookmarkSimple
                            size={18}
                            weight={showBookmarksOnly ? "fill" : "regular"}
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
                    <div className="icon-btn">
                        <CaretLeft size={14} />
                    </div>
                    <div className="icon-btn">
                        <CaretRight size={14} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
