import { ReactNode } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<"div"> {
    children: ReactNode;
    className?: string;
    intensity?: 'light' | 'medium' | 'heavy';
}

export default function GlassCard({ children, className = '', intensity = 'medium', ...props }: GlassCardProps) {
    const blurMap = {
        light: 'backdrop-blur-md bg-white/40 border-black/5',
        medium: 'backdrop-blur-xl bg-white/60 border-black/10',
        heavy: 'backdrop-blur-2xl bg-white/80 border-black/10',
    };

    return (
        <motion.div
            className={`rounded-[24px] border-[0.5px] shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] p-6 overflow-hidden relative ${blurMap[intensity]} ${className}`}
            {...props}
        >
            {/* Subtle light reflection on top edge */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-80" />

            <div className="relative z-10 w-full h-full">
                {children}
            </div>
        </motion.div>
    );
}
