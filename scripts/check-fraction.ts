// Self-check for shared window breakdown fraction helpers.
// Run with: npx tsx scripts/check-fraction.ts

import assert from "node:assert/strict"
import { decimalToFraction, parseFraction } from "../lib/desglose/fraction"

function checkDecimal(value: number, expected: string) {
    const actual = decimalToFraction(value)
    assert.equal(actual, expected, `decimalToFraction(${value}) -> ${actual}, expected ${expected}`)
}

function checkParse(value: string, expected: number) {
    const actual = parseFraction(value)
    assert.equal(actual, expected, `parseFraction("${value}") -> ${actual}, expected ${expected}`)
}

function main() {
    // decimalToFraction
    checkDecimal(20.1875, "20 3/16")
    checkDecimal(20.25, "20 1/4")
    checkDecimal(19.5, "19 1/2")
    checkDecimal(30, "30")
    checkDecimal(0.1875, "3/16")
    checkDecimal(29.97, "30")
    checkDecimal(10.0625, "10 1/16")
    checkDecimal(16.9375, "16 15/16")
    checkDecimal(0.0625, "1/16")
    checkDecimal(0.375, "3/8")
    checkDecimal(0.09375, "1/8") // 3/32 rounds half up to 2/16 = 1/8
    checkDecimal(-0.5, "-1/2")
    checkDecimal(-20.1875, "-20 3/16")

    // parseFraction
    checkParse("60", 60)
    checkParse("60.5", 60.5)
    checkParse("60 1/2", 60.5)
    checkParse("60-1/2", 60.5)
    checkParse("41 3/4", 41.75)
    checkParse("1/2", 0.5)
    checkParse("", 0)
    checkParse("abc", 0)

    // End-to-end P65 example: ancho 41 3/4, zocalos = (ancho - 1.375) / 2
    const ancho = parseFraction("41 3/4")
    const zocalos = (ancho - 1.375) / 2
    assert.equal(decimalToFraction(zocalos), "20 3/16", `zocalos -> ${decimalToFraction(zocalos)}`)

    console.log("check-fraction: all assertions passed")
}

try {
    main()
} catch (error) {
    console.error(error)
    process.exit(1)
}
