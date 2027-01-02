import { useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";
import {
  FaShieldAlt,
  FaCheckCircle,
  FaBuilding,
  FaPassport,
  FaLink,
} from "react-icons/fa";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const regulators = [
  {
    id: "usa",
    jurisdiction: "United States",
    title: "U.S. Securities & Exchange Commission",
    subtitle: "Registered Broker-Dealer & Investment Platform",
    badge: "USA · SEC Registered",
    icon: FaShieldAlt,
    gradient: "from-blue-500 to-cyan-500",
    shadowColor: "rgba(59, 130, 246, 0.4)",
    details: [
      "CRD #: 7784",
      "SEC #: 8-23292",
      "Member FINRA · Member SIPC",
      "Regulated under the Securities Exchange Act of 1934",
    ],
    verify: {
      label: "Verify on FINRA BrokerCheck",
      url: "https://brokercheck.finra.org",
    },
  },
  {
    id: "uk",
    jurisdiction: "United Kingdom",
    title: "Financial Conduct Authority",
    subtitle: "Authorised & Regulated Investment Firm",
    badge: "UK · FCA Regulated",
    icon: FaPassport,
    gradient: "from-emerald-500 to-teal-500",
    shadowColor: "rgba(16, 185, 129, 0.4)",
    details: [
      "FCA Authorised investment platform",
      "Client assets held under FCA rules",
      "Regulated under the Financial Services & Markets Act 2000",
      "Verification available on the FCA Register",
    ],
    verify: {
      label: "Verify on FCA Register",
      url: "https://register.fca.org.uk",
    },
  },
  {
    id: "parent",
    jurisdiction: "Parent Company",
    title: "Fidelity Brokerage Services LLC Group",
    subtitle: "Parent Holding & Regulatory Umbrella",
    badge: "Parent Company",
    icon: FaBuilding,
    gradient: "from-primary-500 to-purple-600",
    shadowColor: "rgba(145, 85, 253, 0.4)",
    details: [
      "Operating entity: Fidelity First Brokers",
      "CRD #: 7784 · SEC #: 8-23292",
      "Cross-border coverage: USA & United Kingdom",
      "Segregated client accounts & audited reporting",
    ],
    verify: {
      label: "Verify on SEC IAPD",
      url: "https://adviserinfo.sec.gov",
    },
  },
];

const HomePageLicense = () => {
  const { darkMode } = useDarkMode();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, amount: 0.2 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray(".license-card").forEach((card, i) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 40, scale: 0.95 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            delay: i * 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 85%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      gsap.fromTo(
        ".parent-highlight",
        { opacity: 0, y: 40, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          delay: 0.5,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".parent-highlight",
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );
    });

    return () => ctx.revert();
  }, []);

  return (
    <section
      className={`py-24 px-4 relative overflow-hidden ${darkMode ? "bg-gradient-to-b from-gray-900 via-gray-950 to-gray-900" : "bg-gradient-to-b from-gray-50 via-white to-gray-50"}`}
      ref={ref}
    >
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid-background opacity-20" />
        <motion.div
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(145, 85, 253, 0.12) 0%, transparent 70%)",
          }}
          animate={{
            x: [0, -30, 0],
            y: [0, 20, 0],
          }}
          transition={{ duration: 16, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-[420px] h-[420px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(247, 160, 141, 0.12) 0%, transparent 70%)",
          }}
          animate={{
            x: [0, 30, 0],
            y: [0, -20, 0],
          }}
          transition={{ duration: 14, repeat: Infinity, delay: 3 }}
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5 }}
          >
            <span
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6 ${darkMode ? "bg-primary-900/50 text-primary-400 border border-primary-700/50" : "bg-primary-50 text-primary-700 border border-primary-200"}`}
            >
              <FaShieldAlt className="text-primary-500" />
              Licensed & Regulated
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: -30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
            className={`text-4xl md:text-5xl lg:text-6xl font-bold mb-6 ${darkMode ? "text-white" : "text-gray-900"}`}
          >
            Your investments, protected by{" "}
            <span className="gradient-text-animated">regulation</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0 }}
            animate={isInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`text-lg md:text-xl max-w-3xl mx-auto ${darkMode ? "text-gray-400" : "text-gray-600"}`}
          >
            Fidelity First Brokers is a registered broker and investment
            platform operating under the{" "}
            <strong className={`${darkMode ? "text-primary-400" : "text-primary-700"}`}>
              Fidelity Brokerage Services LLC Group
            </strong>{" "}
            — regulated across the United States and the United Kingdom.
          </motion.p>
        </div>

        {/* Regulatory Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {regulators.map((reg, index) => (
            <motion.div
              key={reg.id}
              className={`license-card group relative rounded-3xl overflow-hidden transition-all duration-500 p-8 ${darkMode ? "glass-card-dark hover:border-primary-500/50" : "glass-card hover:border-primary-500/50"}`}
              whileHover={{ y: -8 }}
            >
              {/* Icon */}
              <div className="flex-shrink-0 mb-5">
                <motion.div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${reg.gradient} flex items-center justify-center`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  style={{
                    boxShadow: `0 20px 40px ${reg.shadowColor}`,
                  }}
                >
                  <reg.icon className="text-white text-2xl" />
                </motion.div>
              </div>

              {/* Badge */}
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4 block ${darkMode ? "bg-gray-800 text-gray-300 border border-gray-700" : "bg-gray-100 text-gray-700 border border-gray-200"}`}
              >
                <FaCheckCircle className="text-primary-500" /> {reg.badge}
              </span>

              {/* Title */}
              <h3
                className={`text-xl font-bold mb-2 ${darkMode ? "text-white" : "text-gray-900"}`}
              >
                {reg.title}
              </h3>
              <p
                className={`text-sm mb-5 ${darkMode ? "text-gray-400" : "text-gray-500"} leading-relaxed`}
              >
                {reg.subtitle}
              </p>

              {/* Details */}
              <ul className="space-y-3 mb-6">
                {reg.details.map((detail, i) => (
                  <li
                    key={i}
                    className={`flex items-start gap-3 ${darkMode ? "text-gray-300" : "text-gray-700"} text-sm`}
                  >
                    <FaCheckCircle
                      className={`mt-0.5 text-primary-500 flex-shrink-0`}
                    />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>

              {/* Verify Link */}
              <a
                href={reg.verify.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`text-xs font-medium flex items-center gap-1.5 transition-colors ${darkMode ? "text-primary-400 hover:text-primary-300" : "text-primary-600 hover:text-primary-700"}`}
              >
                {reg.verify.label} <FaLink size={14} />
              </a>
            </motion.div>
          ))}
        </div>

        {/* Parent Company Highlight */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.6 }}
          className={`parent-highlight relative rounded-3xl overflow-hidden p-8 md:p-12 border border-primary-200/30 ${darkMode ? "bg-gray-900/50" : "bg-primary-50"}`}
        >
          {/* Glow accent */}
          <div
            className={`absolute inset-0 ${darkMode ? "bg-gradient-to-r from-primary-900/40 via-purple-900/20 to-primary-900/40" : "bg-gradient-to-r from-primary-100 via-purple-50 to-primary-100"}`}
          />
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10"
              animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
              transition={{ duration: 20, repeat: Infinity }}
            />
            <motion.div
              className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-white/10"
              animate={{ scale: [1.2, 1, 1.2], rotate: [90, 0, 90] }}
              transition={{ duration: 25, repeat: Infinity }}
            />
          </div>

          <div className="relative z-10 text-center">
            <div
              className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-6 ${darkMode ? "bg-white/10 border border-white/20" : "bg-white border border-primary-100"}`}
            >
              <FaBuilding className={`text-2xl ${darkMode ? "text-white" : "text-primary-600"}`} />
            </div>

            <h3
              className={`text-2xl md:text-4xl font-bold mb-4 ${darkMode ? "text-white" : "text-gray-900"}`}
            >
              Parent Company{" "}
              <span className="gradient-text-animated">Fidelity Brokerage Services LLC Group</span>
            </h3>
            <p
              className={`text-lg mb-8 max-w-2xl mx-auto ${darkMode ? "text-gray-300" : "text-gray-700"}`}
            >
              All brokerage and investment activities are carried out under the
              regulatory umbrella of Fidelity Brokerage Services LLC Group,
              covering both the USA and United Kingdom markets.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-sm mx-auto text-left">
              <div className={`p-5 rounded-2xl ${darkMode ? "bg-white/5 border border-white/10" : "bg-white border border-gray-200 shadow-sm"}`}>
                <p className="text-xs uppercase tracking-wider mb-1.5">
                  {darkMode ? "text-gray-400" : "text-gray-500"}
                  CRD #
                </p>
                <p className={`text-2xl font-mono font-bold ${darkMode ? "text-primary-400" : "text-primary-700"}`}>
                  7784
                </p>
              </div>
              <div className={`p-5 rounded-2xl ${darkMode ? "bg-white/5 border border-white/10" : "bg-white border border-gray-200 shadow-sm"}`}>
                <p className="text-xs uppercase tracking-wider mb-1.5">
                  {darkMode ? "text-gray-400" : "text-gray-500"}
                  SEC #
                </p>
                <p className={`text-2xl font-mono font-bold ${darkMode ? "text-primary-400" : "text-primary-700"}`}>
                  8-23292
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Disclaimer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ duration: 0.5, delay: 0.8 }}
          className={`mt-14 text-xs text-center max-w-3xl mx-auto leading-relaxed ${darkMode ? "text-gray-500" : "text-gray-500"}`}
        >
          Registration and authorization details are maintained with the U.S.{" "}
          <a
            href="https://brokercheck.finra.org"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-primary-600 hover:text-primary-700 transition-colors ${darkMode ? "text-primary-400" : ""}`}
          >
            Financial Industry Regulatory Authority (FINRA)
          </a>
          , the U.S.{" "}
          <a
            href="https://adviserinfo.sec.gov"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-primary-600 hover:text-primary-700 transition-colors ${darkMode ? "text-primary-400" : ""}`}
          >
            Securities and Exchange Commission (SEC)
          </a>
          , and the UK{" "}
          <a
            href="https://register.fca.org.uk"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-primary-600 hover:text-primary-700 transition-colors ${darkMode ? "text-primary-400" : ""}`}
          >
            Financial Conduct Authority (FCA)
          </a>
          . Registration does not imply endorsement or guarantee of returns.
          Investments carry risk; please review each plan&rsquo;s terms before
          investing.
        </motion.p>
      </div>
    </section>
  );
};

export default HomePageLicense;
