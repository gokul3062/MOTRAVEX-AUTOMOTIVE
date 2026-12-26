"use client";
import { MotionConfig, motion } from "motion/react";

/** Photos open upwards the first time they come into view. Used on a few large images only. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className={className} initial={{ clipPath: "inset(18% 0% 0% 0%)", y: 30 }} whileInView={{ clipPath: "inset(0% 0% 0% 0%)", y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 1, ease: [0.22, 0.8, 0.24, 1] }}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}
