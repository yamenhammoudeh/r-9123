import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import PageTransition from "./PageTransition";
import { FirstRunIntro } from "./fun/FirstRunIntro";

const MobileLayout = () => {
  return (
    <div className="mobile-layout bg-background">
      <main className="min-w-0">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <BottomNav />
      <FirstRunIntro onStartTour={() => setTimeout(() => window.dispatchEvent(new Event("lekebytte:start-tour")), 300)} />
    </div>
  );
};

export default MobileLayout;
