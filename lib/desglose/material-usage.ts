// Pure material usage helpers for window breakdowns (display only, no inventory writes).
// Aluminum bars are measured in inches, summed per profile, then shown in feet.

import { decimalToFraction } from "./fraction"

export type MaterialProfileField = "resCabRiel" | "resLateral" | "resJambas" | "resCabAlfDiv"

export interface MaterialProfile {
    key: string
    label: string
    shortLabel: string
    itemField: MaterialProfileField
    piecesPerWindow: number
}

export const MATERIAL_PROFILES: readonly MaterialProfile[] = [
    {
        key: "riel",
        label: "Riel",
        shortLabel: "Riel",
        itemField: "resCabRiel",
        piecesPerWindow: 1,
    },
    {
        key: "cabezal",
        label: "Cabezal",
        shortLabel: "Cabezal",
        itemField: "resCabRiel",
        piecesPerWindow: 1,
    },
    {
        key: "lateral",
        label: "Lateral",
        shortLabel: "Lateral",
        itemField: "resLateral",
        piecesPerWindow: 2,
    },
    {
        key: "llavin-enganche",
        label: "Llavín y Enganche",
        shortLabel: "Llavín/Eng.",
        itemField: "resJambas",
        piecesPerWindow: 4,
    },
    {
        key: "ruleta",
        label: "Ruleta",
        shortLabel: "Ruleta",
        itemField: "resCabAlfDiv",
        piecesPerWindow: 4,
    },
]

export const GLASS_PIECES_PER_WINDOW = 2

export interface MaterialWindowInput {
    resCabRiel?: number
    resLateral?: number
    resJambas?: number
    resCabAlfDiv?: number
    resVAnchoDiv?: number
    resVAltura?: number
}

export interface WindowMaterialProfile {
    key: string
    label: string
    shortLabel: string
    pieces: number
    lengthInches: number
    totalInches: number
}

export interface WindowGlass {
    pieces: number
    widthInches: number
    heightInches: number
}

export interface WindowMaterial {
    profiles: WindowMaterialProfile[]
    totalInches: number
    totalFeet: number
    glass: WindowGlass
}

export interface BreakdownMaterialProfile {
    key: string
    label: string
    shortLabel: string
    totalPieces: number
    totalInches: number
    totalFeet: number
}

export interface BreakdownMaterial {
    profiles: BreakdownMaterialProfile[]
    totalPieces: number
    totalInches: number
    totalFeet: number
    windowCount: number
    glassPieces: number
}

function safeNumber(value: number | undefined | null): number {
    return typeof value === "number" && Number.isFinite(value) ? value : 0
}

export function inchesToFeet(inches: number): number {
    return inches / 12
}

export function formatFeet(feet: number): string {
    return `${feet.toFixed(2)} pies`
}

/**
 * Per-window material usage: aluminum pieces per profile (missing values count as 0)
 * plus the glass panes listed separately (never added to aluminum inches/feet).
 */
export function calculateWindowMaterial(item: MaterialWindowInput): WindowMaterial {
    const fieldValues: Record<MaterialProfileField, number> = {
        resCabRiel: safeNumber(item?.resCabRiel),
        resLateral: safeNumber(item?.resLateral),
        resJambas: safeNumber(item?.resJambas),
        resCabAlfDiv: safeNumber(item?.resCabAlfDiv),
    }

    const profiles: WindowMaterialProfile[] = MATERIAL_PROFILES.map((profile) => {
        const lengthInches = fieldValues[profile.itemField]
        return {
            key: profile.key,
            label: profile.label,
            shortLabel: profile.shortLabel,
            pieces: profile.piecesPerWindow,
            lengthInches,
            totalInches: lengthInches * profile.piecesPerWindow,
        }
    })

    const totalInches = profiles.reduce((sum, profile) => sum + profile.totalInches, 0)

    return {
        profiles,
        totalInches,
        totalFeet: inchesToFeet(totalInches),
        glass: {
            pieces: GLASS_PIECES_PER_WINDOW,
            widthInches: safeNumber(item?.resVAnchoDiv),
            heightInches: safeNumber(item?.resVAltura),
        },
    }
}

/**
 * Breakdown material totals across every window. Only aluminum is summed into
 * inches/feet; glass pieces are counted separately.
 */
export function calculateBreakdownMaterial(items: readonly MaterialWindowInput[]): BreakdownMaterial {
    const safeItems = Array.isArray(items) ? items : []
    const windowMaterials = safeItems.map((item) => calculateWindowMaterial(item))

    const profiles: BreakdownMaterialProfile[] = MATERIAL_PROFILES.map((profile, index) => {
        const totalPieces = windowMaterials.reduce(
            (sum, windowMaterial) => sum + windowMaterial.profiles[index].pieces,
            0
        )
        const totalInches = windowMaterials.reduce(
            (sum, windowMaterial) => sum + windowMaterial.profiles[index].totalInches,
            0
        )
        return {
            key: profile.key,
            label: profile.label,
            shortLabel: profile.shortLabel,
            totalPieces,
            totalInches,
            totalFeet: inchesToFeet(totalInches),
        }
    })

    const totalPieces = profiles.reduce((sum, profile) => sum + profile.totalPieces, 0)
    const totalInches = profiles.reduce((sum, profile) => sum + profile.totalInches, 0)
    const glassPieces = windowMaterials.reduce((sum, windowMaterial) => sum + windowMaterial.glass.pieces, 0)

    return {
        profiles,
        totalPieces,
        totalInches,
        totalFeet: inchesToFeet(totalInches),
        windowCount: windowMaterials.length,
        glassPieces,
    }
}

/** Compact per-window line: "Riel 45 · Cabezal 45 · Lateral 2×23 1/8 · ... · Total 25.81 pies". */
export function formatWindowMaterialLine(material: WindowMaterial): string {
    const parts = material.profiles.map((profile) => {
        const lengthLabel = decimalToFraction(profile.lengthInches)
        if (profile.pieces > 1) {
            return `${profile.shortLabel} ${profile.pieces}×${lengthLabel}`
        }
        return `${profile.shortLabel} ${lengthLabel}`
    })

    parts.push(`Total ${formatFeet(material.totalFeet)}`)
    return parts.join(" · ")
}

/** Glass is listed separately with piece sizes only, never in feet. */
export function formatGlassLine(glass: WindowGlass): string {
    return `Cristal: ${glass.pieces} pzs de ${decimalToFraction(glass.widthInches)} x ${decimalToFraction(glass.heightInches)}`
}
