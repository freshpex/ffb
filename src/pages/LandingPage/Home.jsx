import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Header from "./Header";
import Homepage from "./Homepage";
import HomePageSection2 from "./HomePageSection2";
import HomePageSection3 from "./HomePageSection3";
import HomePageSection4 from "./HomePageSection4";
import TradingPlan from "./TradingPlan";
import HomePageLicense from "./HomePageLicense";
import HomeFooter from "./HomeFooter";
import { Suspense, lazy } from "react";
const TradingViewChart = lazy(() => import("./TradingViewChart"));
import "../../css/animations.css";

const Home = () => {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showChart, setShowChart] = useState(false);

  useEffect(() => {
    const darkModeEnabled = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setIsDarkMode(darkModeEnabled);
  }, []);

  const pageVariants = {
    initial: {
      opacity: 0,
    },
    in: {
      opacity: 1,
      transition: {
        duration: 0.6,
        ease: "easeInOut",
      },
    },
    exit: {
      opacity: 0,
      transition: {
        duration: 0.6,
        ease: "easeInOut",
      },
    },
  };

  return (
    <motion.div
      initial="initial"
      animate="in"
      exit="exit"
      variants={pageVariants}
    >
      <Header />
      <div className={isDarkMode ? "landing-dark" : "landing-light"}>
        <Homepage theme={isDarkMode ? "dark" : "light"} />
        <HomePageSection2 theme={isDarkMode ? "dark" : "light"} />
        <HomePageSection3 theme={isDarkMode ? "dark" : "light"} />
        <TradingPlan theme={isDarkMode ? "dark" : "light"} />
        <HomePageSection4 theme={isDarkMode ? "dark" : "light"} />
        <section className="bg-gray-900 px-4 py-8 text-center text-gray-100">
          <h2 className="text-xl font-semibold mb-3">
            Take a closer look at the markets.
          </h2>
          <button
            className="action-secondary"
            onClick={() => setShowChart((value) => !value)}
            aria-expanded={showChart}
          >
            {showChart ? "Hide market overview" : "Open market overview"}
          </button>
        </section>
        {showChart && (
          <Suspense
            fallback={
              <div className="chart-loading">Loading market overview…</div>
            }
          >
            <TradingViewChart />
          </Suspense>
        )}
        <HomePageLicense />
        <HomeFooter />
      </div>
    </motion.div>
  );
};

export default Home;
