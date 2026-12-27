"use client";

import React from "react";
import { motion } from "framer-motion";

type RevealVariant = "up" | "scale" | "left" | "right";

export function RevealSection({
  children,
  className,
  variant = "up",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
  delay?: number;
}) {
  const initial =
    variant === "scale"
      ? { opacity: 0, scale: 0.975, y: 12 }
      : variant === "left"
      ? { opacity: 0, x: -20 }
      : variant === "right"
      ? { opacity: 0, x: 20 }
      : { opacity: 0, y: 20 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
