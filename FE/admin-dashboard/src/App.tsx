import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PrivateRoute from "./PrivateRoute";

import SignIn from "./pages/AuthPages/SignIn";
import SignUp from "./pages/AuthPages/SignUp";
import NotFound from "./pages/OtherPage/NotFound";
import UserProfiles from "./pages/UserProfiles";
import Calendar from "./pages/Calendar";
import FormElements from "./pages/Forms/FormElements";
import UserManagement from "./pages/Forms/UserManagement";
import AppLayout from "./layout/AppLayout";
import { ScrollToTop } from "./components/common/ScrollToTop";
import Home from "./pages/Dashboard/Home";
import AddAccounts from "./pages/Forms/AddAccounts";
import Apply from "./pages/Forms/application";
import RegistrationTopcv from "./pages/topcvPro/TopCVProRegister";
import Notify from "./components/header/AllNotificationsPage";
import AdminJobPostsModeration from "./pages/Forms/AdminJobPostsModeration";
import AdminPackageManagement from "./pages/Forms/AdminPackageManagement";

export default function App() {
  return (
    <Router>
      <ScrollToTop />

      <Routes>
        {/* Public routes */}
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Protected + Layout (Admin & Approved Employer) */}
        <Route
          path="/"
          element={
            <PrivateRoute allowedRoles={["Admin", "admin", "Employer", "employer"]}>
              <AppLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="profile" element={<UserProfiles />} />
          <Route path="notifications" element={<Notify />} />
          <Route path="calendar" element={<Calendar />} />

          {/* Employer-only routes (Admin không được truy cập) */}
          <Route
            path="form-elements"
            element={
              <PrivateRoute allowedRoles={["Employer", "employer"]}>
                <FormElements />
              </PrivateRoute>
            }
          />
          <Route
            path="application"
            element={
              <PrivateRoute allowedRoles={["Employer", "employer"]}>
                <Apply />
              </PrivateRoute>
            }
          />
          <Route
            path="topcvpro-registration"
            element={
              <PrivateRoute allowedRoles={["Employer", "employer"]}>
                <RegistrationTopcv />
              </PrivateRoute>
            }
          />

          {/* Admin-only routes (Nhà tuyển dụng không được truy cập) */}
          <Route
            path="admin/job-posts"
            element={
              <PrivateRoute allowedRoles={["Admin", "admin"]}>
                <AdminJobPostsModeration />
              </PrivateRoute>
            }
          />
          <Route
            path="admin/packages"
            element={
              <PrivateRoute allowedRoles={["Admin", "admin"]}>
                <AdminPackageManagement />
              </PrivateRoute>
            }
          />
          <Route
            path="AddAccounts"
            element={
              <PrivateRoute allowedRoles={["Admin", "admin"]}>
                <AddAccounts />
              </PrivateRoute>
            }
          />
          <Route
            path="UserManagement"
            element={
              <PrivateRoute allowedRoles={["Admin", "admin"]}>
                <UserManagement />
              </PrivateRoute>
            }
          />
        </Route>

        {/* Other */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
