// Self-check for sliding window breakdown calculations.
// Run with: npx tsx scripts/check-sliding-window.ts

import assert from "node:assert/strict"
import { decimalToFraction } from "../lib/desglose/fraction"
import { calculateSlidingWindow } from "../lib/desglose/sliding-window-calc"
import { P65_CONFIG, P92_CONFIG } from "../lib/desglose/sliding-window-configs"

function checkApprox(actual: number, expected: number, label: string) {
    assert.ok(
        Math.abs(actual - expected) < 1e-9,
        `${label} -> ${actual}, expected ${expected}`
    )
}

function main() {
    // P65, ancho 41.75, alto 50
    const p65 = calculateSlidingWindow(41.75, 50, P65_CONFIG.discounts)
    checkApprox(p65.resCabRiel, 40.25, "P65 resCabRiel")
    checkApprox(p65.resLateral, 49.875, "P65 resLateral")
    checkApprox(p65.resJambas, 47.875, "P65 resJambas")
    checkApprox(p65.resCabAlfDiv, 20.1875, "P65 resCabAlfDiv")
    checkApprox(p65.resVAnchoDiv, 17.625, "P65 resVAnchoDiv")
    checkApprox(p65.resVAltura, 45.125, "P65 resVAltura")

    // P92, ancho 60, alto 50
    const p92 = calculateSlidingWindow(60, 50, P92_CONFIG.discounts)
    checkApprox(p92.resCabRiel, 58.375, "P92 resCabRiel")
    checkApprox(p92.resLateral, 49.875, "P92 resLateral")
    checkApprox(p92.resJambas, 47.5, "P92 resJambas")
    checkApprox(p92.resCabAlfDiv, 29.3125, "P92 resCabAlfDiv")
    checkApprox(p92.resVAnchoDiv, 26.375, "P92 resVAnchoDiv")
    checkApprox(p92.resVAltura, 43.675, "P92 resVAltura")
    assert.equal(decimalToFraction(p92.resVAltura), "43 11/16")

    console.log("check-sliding-window: all assertions passed")
}

try {
    main()
} catch (error) {
    console.error(error)
    process.exit(1)
}
