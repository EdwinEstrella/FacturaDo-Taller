// Shared configuration for sliding window breakdown calculators (P65 and P92).

import type { WindowType } from "@/actions/window-breakdown-actions"

export interface SlidingWindowDiscounts {
    cabRiel: number // applied to width
    lateral: number // applied to height
    jambas: number // applied to height
    cabAlf: number // applied to original width, then / 2
    glassWidth: number // applied to original width, then / 2
    glassHeight: number // applied to height
}

export interface SlidingWindowConfig {
    windowType: Extract<WindowType, "P65" | "P92">
    title: string
    storageKey: string
    discounts: SlidingWindowDiscounts
}

export const P65_CONFIG: SlidingWindowConfig = {
    windowType: "P65",
    title: "Desglose Ventana P65",
    storageKey: "ventana-p65-data",
    discounts: {
        cabRiel: 1.5, // 1 1/2
        lateral: 0.125, // 1/8
        jambas: 2.125, // 2 1/8
        cabAlf: 1.375, // 1 3/8
        glassWidth: 6.5, // 6 1/2
        glassHeight: 4.875, // 4 7/8
    },
}

export const P92_CONFIG: SlidingWindowConfig = {
    windowType: "P92",
    title: "Desglose Ventana P92",
    storageKey: "ventana-p92-data",
    discounts: {
        cabRiel: 1.625, // 1 5/8
        lateral: 0.125, // 1/8
        jambas: 2.5, // 2 1/2
        cabAlf: 1.375, // 1 3/8
        glassWidth: 7.25, // 7 1/4
        glassHeight: 6.325, // Written literally as in the shop discount table (not a valid 1/16 fraction)
    },
}
