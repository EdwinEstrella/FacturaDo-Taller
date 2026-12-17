import type { WindowType } from "@/actions/window-breakdown-actions"

export const WINDOW_TYPE_BADGES: Record<WindowType, { label: string; className: string }> = {
    P65: { label: "P65", className: "bg-blue-100 text-blue-800" },
    P92: { label: "P92", className: "bg-purple-100 text-purple-800" },
    TRADICIONAL: { label: "Tradicional", className: "bg-green-100 text-green-800" },
}

export interface WindowBreakdownItem {
    id: number
    ancho: number
    alto: number
    resCabRiel?: number
    resLateral?: number
    resJambas?: number
    resCabAlfDiv?: number
    resVAnchoDiv?: number
    resVAltura?: number
    notas?: string
}

export interface WindowBreakdown {
    id: string
    windowType: string
    clientName: string | null
    technicianName: string | null
    createdByName: string | null
    totalWindows: number
    createdAt: string
    printedAt: string | null
    sentToProductionAt: string | null
    items: WindowBreakdownItem[] | string
}

export function parseBreakdownItems(items: unknown): WindowBreakdownItem[] {
    if (Array.isArray(items)) return items as WindowBreakdownItem[]
    if (typeof items === "string") {
        try {
            const parsed: unknown = JSON.parse(items)
            return Array.isArray(parsed) ? (parsed as WindowBreakdownItem[]) : []
        } catch {
            return []
        }
    }
    return []
}

export function resolveWindowType(windowType: string): WindowType {
    return windowType in WINDOW_TYPE_BADGES ? (windowType as WindowType) : "TRADICIONAL"
}
