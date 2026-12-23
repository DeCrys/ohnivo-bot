"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface NavItemsProps {
  items: {
    name: string;
    link: string;
    active?: boolean;
  }[];
  className?: string;
  onItemClick?: (item: { name: string; link: string }) => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose: () => void;
}

const SPRING = { type: "spring" as const, stiffness: 200, damping: 50 };

export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 100);
  });

  return (
    <motion.div
      ref={ref}
      className={cn("fixed inset-x-0 top-0 z-40 w-full", className)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ visible?: boolean }>,
              { visible },
            )
          : child,
      )}
    </motion.div>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  const reduce = useReducedMotion();
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const shrunkWidth = viewportWidth
    ? Math.min(viewportWidth * 0.68, 1120)
    : "68%";

  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(24px)" : "none",
        boxShadow: visible
          ? "0 0 0 1px rgba(255, 255, 255, 0.06), 0 18px 48px -18px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06)"
          : "none",
        width: visible ? shrunkWidth : viewportWidth ?? "100%",
        borderRadius: visible ? 999 : 0,
        y: visible ? 16 : 0,
      }}
      transition={reduce ? { duration: 0 } : SPRING}
      className={cn(
        "relative z-[60] mx-auto hidden w-full flex-row items-center justify-between self-start px-5 py-2 lg:flex",
        visible && "border border-wire bg-[rgb(var(--card-rgb)/0.82)]",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const reduce = useReducedMotion();

  return (
    <motion.div
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "flex flex-1 flex-row items-center justify-center gap-1 text-sm font-medium lg:flex",
        className,
      )}
    >
      {items.map((item, idx) => (
        <Link
          key={`link-${idx}`}
          href={item.link}
          aria-current={item.active ? "page" : undefined}
          onMouseEnter={() => setHovered(idx)}
          onClick={() => onItemClick?.(item)}
          className={cn(
            "focus-ring relative rounded-pill px-4 py-2 text-[13px] transition-colors duration-150 motion-reduce:transition-none",
            item.active ? "text-white" : "text-chalk-300 hover:text-white",
          )}
        >
          {hovered === idx && (
            <motion.div
              layoutId="dashboard-nav-hovered"
              transition={reduce ? { duration: 0 } : SPRING}
              className="absolute inset-0 h-full w-full rounded-pill bg-spark-500"
            />
          )}
          {item.active && hovered !== idx ? (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-pill border border-spark-500/40 bg-spark-500/[0.12]"
            />
          ) : null}
          <span className="relative z-20">{item.name}</span>
        </Link>
      ))}
    </motion.div>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  const reduce = useReducedMotion();

  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(16px)" : "none",
        boxShadow: visible
          ? "0 0 0 1px rgba(255, 255, 255, 0.06), 0 18px 48px -18px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06)"
          : "none",
        width: visible ? "90%" : "100%",
        paddingRight: visible ? "12px" : "20px",
        paddingLeft: visible ? "12px" : "20px",
        borderRadius: visible ? "16px" : "0px",
        y: visible ? 12 : 0,
      }}
      transition={reduce ? { duration: 0 } : SPRING}
      className={cn(
        "relative z-50 mx-auto flex w-full flex-col items-center justify-between border border-transparent bg-transparent py-2 lg:hidden",
        visible && "border-wire bg-[rgb(var(--card-rgb)/0.85)]",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps) => {
  return (
    <div
      className={cn(
        "flex w-full flex-row items-center justify-between gap-2",
        className,
      )}
    >
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
  onClose,
}: MobileNavMenuProps) => {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -8 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className={cn(
            "absolute inset-x-0 top-[calc(100%+8px)] z-50 flex w-full flex-col items-start justify-start gap-2 rounded-card border border-wire bg-[rgb(var(--card-2-rgb)/0.96)] p-4 shadow-nav backdrop-blur-xl",
            className,
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
  openLabel,
  closeLabel,
}: {
  isOpen: boolean;
  onClick: () => void;
  openLabel: string;
  closeLabel: string;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? closeLabel : openLabel}
      aria-expanded={isOpen}
      className="focus-ring grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-pill border border-wire text-chalk transition-colors hover:bg-white/[0.04] motion-reduce:transition-none"
    >
      {isOpen ? (
        <X className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Menu className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
};
