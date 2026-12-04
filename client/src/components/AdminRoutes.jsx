import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const AdminRoute = () => {
  const { user, isLoading } = useSelector((state) => state?.userReducer || {});

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[rgb(var(--background))]">
        <div className="w-10 h-10 border-4 border-[rgb(var(--primary))] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;