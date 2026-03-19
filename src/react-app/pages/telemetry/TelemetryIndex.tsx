import { Routes, Route, useNavigate } from 'react-router';
import DeviceList from './DeviceList';
import PanelTelemetriaReal from './PanelTelemetriaReal';

export default function TelemetryIndex() {
    const navigate = useNavigate();

    return (
        <div className="min-h-full bg-[#F2F2F7]">
            <Routes>
                <Route index element={<DeviceList onSelectDevice={(id) => navigate(`/telemetry/${id}`)} />} />
                <Route path=":id" element={<PanelTelemetriaReal onBack={() => navigate('/telemetry')} />} />
            </Routes>
        </div>
    );
}
