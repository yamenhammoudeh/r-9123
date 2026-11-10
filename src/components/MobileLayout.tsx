import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import PageTransition from "./PageTransition";

const MobileLayout = () => {
  return (
    <div className="mobile-layout bg-background">
      <main className="min-w-0">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <BottomNav />
    </div>
  );
};

export default MobileLayout;
