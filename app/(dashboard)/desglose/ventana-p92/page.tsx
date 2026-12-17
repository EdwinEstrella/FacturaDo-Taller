import { SlidingWindowBreakdown } from "@/components/modules/desglose/sliding-window-breakdown"
import { P92_CONFIG } from "@/lib/desglose/sliding-window-configs"

export default function VentanaP92Page() {
    return <SlidingWindowBreakdown config={P92_CONFIG} />
}
