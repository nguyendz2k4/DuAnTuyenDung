import { memo, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Header from "../pages/users/theme/header";
import Footer from "../pages/users/theme/footer";
import RightSidebar from "../pages/users/theme/RightSidebar/RightSidebar";
import "./layouts.scss";

const PublicLayout = ({ children, showSidebar = true }) => {
  const location = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType === "PUSH" && !location.hash && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location, navigationType]);

  return (
    <div className="site-layout public-layout">
      <Header />
      {showSidebar && <RightSidebar />}
      <main>{children}</main>
      <Footer />
    </div>
  );
};

export default memo(PublicLayout);
