import { NavLink, Outlet, useNavigate } from 'react-router';
import { LayoutDashboard, Users, Truck, Store, Map as MapIcon, Moon, Sun, Navigation, Activity, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Choferes', href: '/drivers', icon: Users },
    { name: 'Unidades', href: '/vehicles', icon: Truck },
    { name: 'Tiendas', href: '/stores', icon: Store },
    { name: 'Rutas', href: '/routes', icon: Navigation },
    { name: 'Mapa', href: '/map', icon: MapIcon },
    { name: 'Telemetría', href: '/telemetry', icon: Activity },
];


export default function Layout() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [dark, setDark] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('theme') === 'dark' ||
                document.documentElement.classList.contains('dark');
        }
        return false;
    });

    useEffect(() => {
        if (dark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [dark]);

    return (
        /* Root wrapper — bg via CSS variable so .dark works instantly */
        <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: 'var(--color-bg)', transition: 'background-color 0.3s' }}>

            {/* ── Sidebar ─────────────────────────────────────────── */}
            <div
                className="w-64 hidden md:flex flex-col fixed h-full z-20 backdrop-blur-md"
                style={{ backgroundColor: 'var(--color-card)', borderRight: '1px solid var(--color-separator)' }}
            >
                {/* Logo */}
                <div
                    className="flex items-center justify-center h-16"
                    style={{ borderBottom: '1px solid var(--color-separator)' }}
                >
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#007AFF] flex items-center justify-center shadow-lg">
                            <Truck className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-base tracking-tight" style={{ color: 'var(--color-text)' }}>
                            RutaTracker
                        </span>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-5 px-3 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.name}
                                to={item.href}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200"
                                style={({ isActive }) => isActive
                                    ? { backgroundColor: '#007AFF', color: '#FFFFFF', boxShadow: '0 4px 12px rgba(0,122,255,0.3)' }
                                    : { color: 'var(--color-text)', backgroundColor: 'transparent' }
                                }
                                onMouseEnter={e => {
                                    const el = e.currentTarget;
                                    if (el.style.backgroundColor !== 'rgb(0, 122, 255)') {
                                        el.style.backgroundColor = 'var(--color-elevated)';
                                    }
                                }}
                                onMouseLeave={e => {
                                    const el = e.currentTarget;
                                    if (el.style.backgroundColor !== 'rgb(0, 122, 255)') {
                                        el.style.backgroundColor = 'transparent';
                                    }
                                }}
                            >
                                <Icon className="w-4 h-4 flex-none" />
                                {item.name}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* Footer */}
                <div className="px-4 py-4 space-y-4" style={{ borderTop: '1px solid var(--color-separator)' }}>
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#007AFF] flex items-center justify-center text-white font-bold text-xs">
                            A
                        </div>
                        <div>
                            <p className="text-xs font-semibold" style={{ color: 'var(--color-text)' }}>Administrador</p>
                            <p className="text-[10px]" style={{ color: 'var(--color-secondary)' }}>Sistema Central</p>
                        </div>
                    </div>
                    
                    <button 
                        onClick={() => {
                            logout();
                            navigate('/login');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 transition-all active:scale-95 group"
                    >
                        <LogOut className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        Cerrar Sesión
                    </button>
                </div>
            </div>

            {/* ── Main content ────────────────────────────────────── */}
            <div className="flex-1 flex flex-col md:ml-64">

                {/* Header */}
                <header
                    className="h-14 px-6 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md"
                    style={{
                        backgroundColor: 'var(--color-card)',
                        borderBottom: '1px solid var(--color-separator)',
                        transition: 'background-color 0.3s'
                    }}
                >
                    {/* Left — spacer */}
                    <div />

                    {/* Right — Dark mode toggle */}
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-medium select-none" style={{ color: 'var(--color-secondary)' }}>
                            {dark ? 'Modo Oscuro' : 'Modo Claro'}
                        </span>
                        <button
                            onClick={() => setDark(!dark)}
                            className="relative w-12 h-6 rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/50"
                            style={{ backgroundColor: dark ? '#007AFF' : '#E5E5EA' }}
                            aria-label="Cambiar tema"
                        >
                            <span
                                className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center transition-transform duration-300"
                                style={{ left: '2px', transform: dark ? 'translateX(24px)' : 'translateX(0)' }}
                            >
                                {dark
                                    ? <Moon className="w-3 h-3 text-[#007AFF]" />
                                    : <Sun className="w-3 h-3 text-[#FF9500]" />
                                }
                            </span>
                        </button>
                    </div>
                </header>

                {/* Page content */}
                <main
                    className="flex-1 p-6"
                    style={{ backgroundColor: 'var(--color-bg)', transition: 'background-color 0.3s' }}
                >
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
