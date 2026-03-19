import { motion } from 'framer-motion';
import { Camera, CheckCircle2, Clock } from 'lucide-react';

export interface TimelineEvent {
    time: string;
    location: string;
    description: string;
    status: 'done' | 'pending';
    type: 'TM' | 'BAE';
}

export default function RouteTimeline({ events }: { events: TimelineEvent[] }) {
    return (
        <div className="relative pl-6">
            {/* Soft native iOS Health timeline line */}
            <div className="absolute top-4 bottom-4 left-[22px] w-[1px] bg-black/10" />

            <div className="space-y-8">
                {events.map((event, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.15 }}
                        className="relative"
                    >
                        {/* Apple-style Timeline Dot */}
                        <div className={`absolute -left-[35px] top-1.5 w-[14px] h-[14px] rounded-full border-[2px] 
                            ${event.status === 'done' ? 'border-[#34C759] bg-[#F2F2F7]' : 'border-gray-300 bg-[#F2F2F7]'}
                            z-10 shadow-[0_0_8px_rgba(52,199,89,0.3)]
                        `} />

                        <div className={`transition-opacity ${event.status === 'pending' ? 'opacity-40 grayscale' : ''}`}>
                            <div className="flex justify-between items-start mb-0.5">
                                <h3 className="text-[#1C1C1E] font-semibold tracking-tight text-[15px]">{event.location}</h3>
                                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border-[0.5px] border-black/5 shadow-sm">
                                    <Clock className="w-3 h-3 text-[#34C759]/80" />
                                    <span className="text-[11px] font-medium text-gray-500 tracking-wide">{event.time}</span>
                                </div>
                            </div>

                            <p className={`text-[13px] ${event.status === 'done' ? 'text-gray-600' : 'text-gray-400'} mb-2`}>
                                {event.description}
                            </p>

                            {event.status === 'done' && (
                                <div className="flex items-center gap-2 mt-2">
                                    <div className="flex bg-[#34C759]/10 text-[#34C759] border-[0.5px] border-[#34C759]/20 px-2 py-1 rounded-full items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Confirmado</span>
                                    </div>
                                    <div className="bg-white border-[0.5px] border-black/5 p-1 flex items-center shadow-sm rounded-full text-gray-500">
                                        <Camera className="w-3.5 h-3.5" />
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
