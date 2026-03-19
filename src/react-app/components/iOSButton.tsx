import { ReactNode } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface IOSButtonProps extends HTMLMotionProps<"button"> {
    children: ReactNode;
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    colorMode?: 'systemBlue' | 'systemGreen';
    className?: string;
}

export default function IOSButton({
    children,
    variant = 'primary',
    colorMode = 'systemBlue',
    className = '',
    ...props
}: IOSButtonProps) {
    const baseStyle = "w-full font-semibold rounded-2xl py-3.5 px-4 flex justify-center items-center gap-2 transition-all iOS-btn active:scale-[0.98] outline-none select-none";

    // macOS / iOS semantic default colors
    const colors = {
        systemBlue: { main: 'bg-[#007AFF]', hover: 'hover:bg-[#0062CC]', text: 'text-[#007AFF]', ghost: 'bg-[#007AFF]/10 hover:bg-[#007AFF]/20' },
        systemGreen: { main: 'bg-[#34C759]', hover: 'hover:bg-[#2DB04D]', text: 'text-[#34C759]', ghost: 'bg-[#34C759]/10 hover:bg-[#34C759]/20' }
    };

    const scheme = colors[colorMode];

    const variants = {
        primary: `${scheme.main} ${scheme.hover} text-white shadow-[0_4px_14px_0_rgba(0,0,0,0.2)]`,
        secondary: `bg-white/10 hover:bg-white/15 text-white backdrop-blur-md border-[0.5px] border-white/10`,
        danger: 'bg-[#FF3B30] hover:bg-[#D93025] text-white',
        ghost: `${scheme.ghost} ${scheme.text}`
    };

    return (
        <motion.button
            className={`${baseStyle} ${variants[variant]} ${className}`}
            whileTap={{ scale: 0.95 }}
            {...props}
        >
            {children}
        </motion.button>
    );
}
