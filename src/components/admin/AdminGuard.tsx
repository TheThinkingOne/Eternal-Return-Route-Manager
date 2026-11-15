import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isAdminLoggedIn } from "../../api/adminApi";

type Props = {
  children: ReactNode;
};

export default function AdminGuard({ children }: Props) {
  const location = useLocation();

  if (!isAdminLoggedIn()) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
