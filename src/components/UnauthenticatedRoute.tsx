import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface UnauthenticatedRouteProps {
  children: ReactNode;
}

const UnauthenticatedRoute = ({ children }: UnauthenticatedRouteProps) => {
  // Allow unauthenticated users to browse - no redirect needed
  return <>{children}</>;
};

export default UnauthenticatedRoute;
