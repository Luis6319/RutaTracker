import { useState, useActionState } from 'react';
import { useAuth, Role } from '../contexts/AuthContext';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Truck, Lock, User as UserIcon } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import IOSButton from '../components/iOSButton';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [role, setRole] = useState<Role>('ADMIN');

    const isHoveringAdmin = role === 'ADMIN';

    // iOS Colors
    const glowColor = isHoveringAdmin ? 'rgba(0, 122, 255, 0.4)' : 'rgba(52, 199, 89, 0.4)';
    const textBase = isHoveringAdmin ? 'text-[#007AFF]' : 'text-[#34C759]';
    const colorMode = isHoveringAdmin ? 'systemBlue' : 'systemGreen';

    // React 19 Action
    const [state, formAction, isPending] = useActionState(async (_prevState: any, formData: FormData) => {
        const u = formData.get('username') as string;
        const p = formData.get('password') as string;
        const success = await login(u, p);
        if (success) {
            navigate('/dashboard'); // Will be intercepted by RequireAuth if it's a driver
            return { error: null };
        }
        return { error: 'Credenciales incorrectas' };
    }, { error: null });

    return (
        <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-[#F2F2F7] font-sans">
            {/* Background topographic */}
            <div className="absolute inset-0 z-0 opacity-40 bg-[radial-gradient(circle_at_50%_50%,#FFFFFF_0%,#F2F2F7_100%)]">
                <svg className="absolute w-full h-full opacity-10" xmlns="http://www.w3.org/2000/svg">
                    <filter id="noise">
                        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch" />
                    </filter>
                    <rect width="100%" height="100%" filter="url(#noise)" />
                </svg>
            </div>

            {/* Glowing Orb */}
            <motion.div
                className="absolute w-96 h-96 rounded-full blur-[100px] opacity-20 z-0 pointer-events-none"
                animate={{ backgroundColor: isHoveringAdmin ? '#007AFF' : '#34C759' }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
            />

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                className="z-10 w-full max-w-sm px-6"
            >
                {/* Logo */}
                <div className="flex justify-center mb-8">
                    <motion.div
                        className="w-20 h-20 rounded-[20px] flex items-center justify-center text-4xl font-black text-[#1C1C1E] relative"
                        style={{
                            background: 'rgba(255, 255, 255, 0.6)',
                            backdropFilter: 'blur(20px)',
                            border: '0.5px solid rgba(0,0,0,0.1)'
                        }}
                        animate={{
                            boxShadow: `0 0 40px ${glowColor}, inset 0 0 20px ${glowColor}`,
                        }}
                        transition={{ duration: 0.5 }}
                    >
                        R
                    </motion.div>
                </div>

                <GlassCard intensity="heavy" className="p-8">
                    <h2 className="text-2xl font-bold text-[#1C1C1E] text-center mb-6 tracking-tight">
                        Ruta Tracker
                    </h2>

                    {/* Role Selector */}
                    <div className="flex bg-[#E5E5EA]/60 p-1 rounded-[18px] mb-8 border-[0.5px] border-black/5 relative shadow-inner">
                        <motion.div
                            className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-[14px] bg-white border-[0.5px] border-black/5 shadow-sm"
                            animate={{ left: isHoveringAdmin ? '4px' : 'calc(50% + 0px)' }}
                            transition={{ type: "spring", stiffness: 500, damping: 35 }}
                        />
                        <button
                            type="button"
                            onClick={() => setRole('ADMIN')}
                            className={`flex-1 py-2 flex items-center justify-center gap-1.5 text-[13px] font-semibold relative z-10 transition-colors ${isHoveringAdmin ? 'text-[#1C1C1E]' : 'text-gray-500'}`}
                        >
                            <Shield className="w-3.5 h-3.5" /> Admin
                        </button>
                        <button
                            type="button"
                            onClick={() => setRole('DRIVER')}
                            className={`flex-1 py-2 flex items-center justify-center gap-1.5 text-[13px] font-semibold relative z-10 transition-colors ${!isHoveringAdmin ? 'text-[#1C1C1E]' : 'text-gray-500'}`}
                        >
                            <Truck className="w-3.5 h-3.5" /> Chofer
                        </button>
                    </div>

                    <form action={formAction} className="space-y-4">
                        <div className="space-y-1">
                            <label className={`text-[11px] font-bold uppercase tracking-wider ${textBase} ml-1`}>
                                Usuario
                            </label>
                            <div className="relative">
                                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    name="username"
                                    key={role} // force re-render to autofill for demo
                                    defaultValue={isHoveringAdmin ? 'admin' : 'u1'}
                                    className="w-full bg-white/60 border-[0.5px] border-black/10 rounded-[14px] py-3.5 pl-11 pr-4 text-[#1C1C1E] placeholder-gray-400 focus:outline-none focus:border-black/20 focus:bg-white transition-all text-[15px]"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className={`text-[11px] font-bold uppercase tracking-wider ${textBase} ml-1`}>
                                Contraseña
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="password"
                                    name="password"
                                    key={role + 'pwd'}
                                    defaultValue={isHoveringAdmin ? 'admin' : 'u1'}
                                    className="w-full bg-white/60 border-[0.5px] border-black/10 rounded-[14px] py-3.5 pl-11 pr-4 text-[#1C1C1E] placeholder-gray-400 focus:outline-none focus:border-black/20 focus:bg-white transition-all text-[15px]"
                                    required
                                />
                            </div>
                        </div>

                        <IOSButton
                            type="submit"
                            disabled={isPending}
                            colorMode={colorMode}
                            className="mt-6"
                        >
                            {isPending ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                            ) : (
                                "Acceder"
                            )}
                        </IOSButton>
                    </form>
                </GlassCard>
            </motion.div>

            {/* iOS Toast Style Notification */}
            <AnimatePresence>
                {state.error && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, y: -20 }}
                        className="absolute top-12 left-1/2 -translate-x-1/2 z-50 bg-white/90 backdrop-blur-xl border-[0.5px] border-black/10 px-6 py-3 rounded-full flex items-center gap-3 shadow-[0_10px_40px_rgba(0,0,0,0.1)]"
                    >
                        <div className="w-2 h-2 rounded-full bg-[#FF3B30]" />
                        <span className="text-[#1C1C1E] text-[14px] font-medium tracking-wide">
                            {state.error}
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
