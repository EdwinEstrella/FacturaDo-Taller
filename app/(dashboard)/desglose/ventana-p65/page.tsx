import { SlidingWindowBreakdown } from "@/components/modules/desglose/sliding-window-breakdown"
import { P65_CONFIG } from "@/lib/desglose/sliding-window-configs"

export default function VentanaP65Page() {
    return <SlidingWindowBreakdown config={P65_CONFIG} />
}
