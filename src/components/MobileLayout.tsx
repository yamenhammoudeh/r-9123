import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";

const MobileLayout = () => {
  return (
    <div className="min-h-screen bg-background pb-16">
      <main className="h-full">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default MobileLayout;
