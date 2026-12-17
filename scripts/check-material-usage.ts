// Self-check for window breakdown material usage helpers.
// Run with: npx tsx scripts/check-material-usage.ts

import assert from "node:assert/strict"
import {
    GLASS_PIECES_PER_WINDOW,
    MATERIAL_PROFILES,
    calculateBreakdownMaterial,
    calculateWindowMaterial,
    formatFeet,
    formatGlassLine,
    formatWindowMaterialLine,
    inchesToFeet,
} from "../lib/desglose/material-usage"
import { decimalToFraction } from "../lib/desglose/fraction"

function checkApprox(actual: number, expected: number, label: string) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `${label} -> ${actual}, expected ${expected}`)
}

function main() {
    // Profile table: label, item field, pieces per window.
    assert.deepEqual(
        MATERIAL_PROFILES.map((profile) => [profile.label, profile.itemField, profile.piecesPerWindow]),
        [
            ["Riel", "resCabRiel", 1],
            ["Cabezal", "resCabRiel", 1],
            ["Lateral", "resLateral", 2],
            ["Llavín y Enganche", "resJambas", 4],
            ["Ruleta", "resCabAlfDiv", 4],
        ],
        "MATERIAL_PROFILES"
    )

    // Three windows with resCabRiel 45, 45, 45.625 -> Riel and Cabezal total 135 5/8" = 11.30 pies.
    const breakdown = calculateBreakdownMaterial([
        { resCabRiel: 45 },
        { resCabRiel: 45 },
        { resCabRiel: 45.625 },
    ])
    const riel = breakdown.profiles.find((profile) => profile.label === "Riel")
    const cabezal = breakdown.profiles.find((profile) => profile.label === "Cabezal")
    assert.ok(riel, "Riel profile exists")
    assert.ok(cabezal, "Cabezal profile exists")

    checkApprox(riel.totalInches, 135.625, "Riel total inches")
    assert.equal(decimalToFraction(riel.totalInches), "135 5/8")
    checkApprox(riel.totalFeet, inchesToFeet(135.625), "Riel total feet")
    assert.equal(formatFeet(riel.totalFeet), "11.30 pies")
    assert.equal(riel.totalPieces, 3)

    checkApprox(cabezal.totalInches, 135.625, "Cabezal total inches")
    checkApprox(cabezal.totalFeet, inchesToFeet(135.625), "Cabezal total feet")
    assert.equal(formatFeet(cabezal.totalFeet), "11.30 pies")
    assert.equal(cabezal.totalPieces, 3)

    // Profiles without length data count as 0 inches; pieces per window stay fixed.
    const lateralTotals = breakdown.profiles.find((profile) => profile.label === "Lateral")
    assert.ok(lateralTotals, "Lateral profile exists")
    assert.equal(lateralTotals.totalInches, 0)
    assert.equal(lateralTotals.totalFeet, 0)
    assert.equal(lateralTotals.totalPieces, 3 * 2)

    // Villa #1 single window:
    // Riel 1x45 = 45, Cabezal 1x45 = 45, Lateral 2x23.125 = 46.25,
    // Llavín y Enganche 4x20.75 = 83, Ruleta 4x22.625 = 90.5 -> 309.75" = 25.81 pies.
    const villaInput = {
        resCabRiel: 45,
        resLateral: 23.125,
        resJambas: 20.75,
        resCabAlfDiv: 22.625,
        resVAnchoDiv: 17.25,
        resVAltura: 45.125,
    }
    const villa = calculateWindowMaterial(villaInput)
    const villaByLabel = Object.fromEntries(villa.profiles.map((profile) => [profile.label, profile]))
    checkApprox(villaByLabel.Riel.totalInches, 45, "Villa Riel")
    checkApprox(villaByLabel.Cabezal.totalInches, 45, "Villa Cabezal")
    checkApprox(villaByLabel.Lateral.totalInches, 46.25, "Villa Lateral")
    assert.equal(villaByLabel.Lateral.pieces, 2)
    checkApprox(villaByLabel["Llavín y Enganche"].totalInches, 83, "Villa Llavín y Enganche")
    assert.equal(villaByLabel["Llavín y Enganche"].pieces, 4)
    checkApprox(villaByLabel.Ruleta.totalInches, 90.5, "Villa Ruleta")
    assert.equal(villaByLabel.Ruleta.pieces, 4)

    checkApprox(villa.totalInches, 309.75, "Villa total inches")
    assert.equal(decimalToFraction(villa.totalInches), "309 3/4")
    checkApprox(villa.totalFeet, inchesToFeet(309.75), "Villa total feet")
    assert.equal(formatFeet(villa.totalFeet), "25.81 pies")

    // Glass is listed separately, 2 pieces of resVAnchoDiv x resVAltura, no feet.
    assert.equal(villa.glass.pieces, GLASS_PIECES_PER_WINDOW)
    checkApprox(villa.glass.widthInches, 17.25, "Villa glass width")
    checkApprox(villa.glass.heightInches, 45.125, "Villa glass height")
    assert.equal(formatGlassLine(villa.glass), "Cristal: 2 pzs de 17 1/4 x 45 1/8")

    assert.equal(
        formatWindowMaterialLine(villa),
        "Riel 45 · Cabezal 45 · Lateral 2×23 1/8 · Llavín/Eng. 4×20 3/4 · Ruleta 4×22 5/8 · Total 25.81 pies"
    )

    // Feet formatting.
    assert.equal(formatFeet(inchesToFeet(135.625)), "11.30 pies")
    assert.equal(formatFeet(0), "0.00 pies")
    checkApprox(inchesToFeet(12), 1, "inchesToFeet(12)")

    // Missing res* values count as 0 and never throw.
    const emptyWindow = calculateWindowMaterial({})
    assert.equal(emptyWindow.totalInches, 0)
    assert.equal(emptyWindow.totalFeet, 0)
    assert.equal(emptyWindow.glass.pieces, 2)
    assert.equal(emptyWindow.glass.widthInches, 0)
    assert.equal(emptyWindow.glass.heightInches, 0)
    assert.equal(
        formatWindowMaterialLine(emptyWindow),
        "Riel 0 · Cabezal 0 · Lateral 2×0 · Llavín/Eng. 4×0 · Ruleta 4×0 · Total 0.00 pies"
    )

    const emptyBreakdown = calculateBreakdownMaterial([])
    assert.equal(emptyBreakdown.totalPieces, 0)
    assert.equal(emptyBreakdown.totalInches, 0)
    assert.equal(emptyBreakdown.totalFeet, 0)
    assert.equal(emptyBreakdown.windowCount, 0)
    assert.equal(emptyBreakdown.glassPieces, 0)
    assert.equal(emptyBreakdown.profiles.length, MATERIAL_PROFILES.length)

    // Partial fields: missing ones default to 0 without affecting the present ones.
    const partial = calculateWindowMaterial({ resLateral: 10 })
    checkApprox(partial.totalInches, 20, "Partial window Lateral only")
    assert.equal(partial.profiles[0].lengthInches, 0)
    assert.equal(partial.profiles[0].totalInches, 0)

    // Breakdown grand totals across three Villa #1-like windows.
    const threeVillas = calculateBreakdownMaterial([villaInput, villaInput, villaInput])
    checkApprox(threeVillas.totalInches, 309.75 * 3, "Three windows grand total inches")
    assert.equal(formatFeet(threeVillas.totalFeet), "77.44 pies")
    assert.equal(threeVillas.totalPieces, 12 * 3)
    assert.equal(threeVillas.windowCount, 3)
    assert.equal(threeVillas.glassPieces, 6)

    console.log("check-material-usage: all assertions passed")
}

try {
    main()
} catch (error) {
    console.error(error)
    process.exit(1)
}
