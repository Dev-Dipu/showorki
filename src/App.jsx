import { useState, useEffect, useRef } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import Accordion from "./components/Accordion";
import Sidebar from "./components/Sidebar";

const App = () => {
    const [bookmarkedIds, setBookmarkedIds] = useState([]);
    const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [reloadTrigger, setReloadTrigger] = useState(0);
    const [navTrigger, setNavTrigger] = useState({ dir: 0, tick: 0 });
    const [hasActivePanel, setHasActivePanel] = useState(false);
    const searchInputRef = useRef(null);

    useEffect(() => {
        if (isSearchOpen) {
            const timer = setTimeout(() => {
                searchInputRef.current?.focus();
            }, 120);
            return () => clearTimeout(timer);
        }
    }, [isSearchOpen]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && isSearchOpen) {
                setIsSearchOpen(false);
                setSearchQuery("");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isSearchOpen]);

    const handleToggleBookmark = (id) => {
        setBookmarkedIds((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id]
        );
    };

    const handleShowAll = () => {
        setIsSearchOpen(false);
        setSearchQuery("");
        setShowBookmarksOnly(false);
    };

    const handleToggleBookmarksView = () => {
        setIsSearchOpen(false);
        setSearchQuery("");
        setShowBookmarksOnly((prev) => !prev);
    };

    const handleToggleSearch = () => {
        setShowBookmarksOnly(false);
        setIsSearchOpen((prev) => {
            if (prev) setSearchQuery("");
            return !prev;
        });
    };

    const handleReload = () => {
        setIsSearchOpen(false);
        setSearchQuery("");
        setShowBookmarksOnly(false);
        setReloadTrigger((n) => n + 1);
    };

    return (
        <div className="h-screen w-full flex bg-[#191818] overflow-hidden">
            <Sidebar
                showBookmarksOnly={showBookmarksOnly}
                isSearchOpen={isSearchOpen}
                onShowAll={handleShowAll}
                onToggleBookmarksView={handleToggleBookmarksView}
                onToggleSearch={handleToggleSearch}
                onReload={handleReload}
                onPrev={() =>
                    setNavTrigger((prev) => ({ dir: -1, tick: prev.tick + 1 }))
                }
                onNext={() =>
                    setNavTrigger((prev) => ({ dir: 1, tick: prev.tick + 1 }))
                }
            />
            <div className="flex-1 h-full overflow-hidden relative">
                {isSearchOpen && (
                    <div
                        className={`absolute top-6 left-1/2 -translate-x-1/2 w-[540px] max-w-[85%] z-50 transition-all duration-300 ${
                            hasActivePanel
                                ? "opacity-0 -translate-y-4 pointer-events-none"
                                : "opacity-100 translate-y-0"
                        }`}
                    >
                        <div className="flex items-center gap-3 px-4 py-2.5 bg-[#E6E6E4] text-[#222] rounded-sm">
                            <MagnifyingGlass
                                size={16}
                                className="text-[#777] shrink-0"
                            />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for..."
                                className="w-full bg-transparent text-sm font-pp text-[#1a1a1a] placeholder-[#888] outline-none leading-tight"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Clear search"
                                    className="text-[#777] hover:text-[#1a1a1a] cursor-pointer transition-colors shrink-0"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <Accordion
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={handleToggleBookmark}
                    showBookmarksOnly={showBookmarksOnly}
                    isSearchOpen={isSearchOpen}
                    searchQuery={searchQuery}
                    reloadTrigger={reloadTrigger}
                    navTrigger={navTrigger}
                    onActiveChange={setHasActivePanel}
                />
            </div>
        </div>
    );
};

export default App;
