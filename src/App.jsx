import { useState } from "react";
import Accordion from "./components/Accordion";
import Sidebar from "./components/Sidebar";

const App = () => {
    const [bookmarkedIds, setBookmarkedIds] = useState([]);
    const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
    const [reloadTrigger, setReloadTrigger] = useState(0);

    const handleToggleBookmark = (id) => {
        setBookmarkedIds((prev) =>
            prev.includes(id)
                ? prev.filter((item) => item !== id)
                : [...prev, id]
        );
    };

    const handleReload = () => {
        setShowBookmarksOnly(false);
        setReloadTrigger((n) => n + 1);
    };

    return (
        <div className="h-screen w-full flex bg-[#191818] overflow-hidden">
            <Sidebar
                showBookmarksOnly={showBookmarksOnly}
                onShowAll={() => setShowBookmarksOnly(false)}
                onToggleBookmarksView={() =>
                    setShowBookmarksOnly((prev) => !prev)
                }
                onReload={handleReload}
            />
            <div className="flex-1 h-full overflow-hidden">
                <Accordion
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={handleToggleBookmark}
                    showBookmarksOnly={showBookmarksOnly}
                    reloadTrigger={reloadTrigger}
                />
            </div>
        </div>
    );
};

export default App;
