// Pure calculation for sliding window cut sheets.

import type { SlidingWindowDiscounts } from "./sliding-window-configs"

export interface SlidingWindowResults {
    resCabRiel: number
    resLateral: number
    resJambas: number
    resCabAlfDiv: number
    resVAnchoDiv: number
    resVAltura: number
}

export function calculateSlidingWindow(
    ancho: number,
    alto: number,
    discounts: SlidingWindowDiscounts
): SlidingWindowResults {
    const resCabRiel = ancho - discounts.cabRiel
    const resLateral = alto - discounts.lateral
    const resJambas = alto - discounts.jambas
    const resCabAlfDiv = (ancho - discounts.cabAlf) / 2
    const resVAnchoDiv = (ancho - discounts.glassWidth) / 2
    const resVAltura = alto - discounts.glassHeight

    return {
        resCabRiel,
        resLateral,
        resJambas,
        resCabAlfDiv,
        resVAnchoDiv,
        resVAltura,
    }
}
