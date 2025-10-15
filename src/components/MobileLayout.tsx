import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import PageTransition from "./PageTransition";

const MobileLayout = () => {
  return (
    <div className="min-h-screen bg-background pb-16 overflow-hidden">
      <main className="h-full">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <BottomNav />
    </div>
  );
};

export default MobileLayout;
