import { motion } from "framer-motion";

const StatCard = ({ title, value, subtitle, gradient = "from-sky-500 to-indigo-500" }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="glass spark-card card-glow rounded-2xl p-5 shadow-glass"
    whileHover={{ y: -4 }}
    transition={{ duration: 0.22 }}
  >
    <div className={`h-1.5 w-12 rounded-full bg-gradient-to-r ${gradient}`} />
    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{title}</p>
    <h3 className="mt-2 text-2xl font-bold">{value}</h3>
    {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
  </motion.div>
);

export default StatCard;
