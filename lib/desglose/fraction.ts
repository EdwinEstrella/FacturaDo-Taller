// Shared helpers to parse and format measurements for window breakdowns.

function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b)
}

/**
 * Rounds a decimal measurement to the nearest 1/16 inch and returns it as a
 * mixed fraction string: "20", "20 3/16", "3/16". Negative values keep a
 * leading "-".
 */
export function decimalToFraction(value: number): string {
    const sign = value < 0 ? "-" : ""
    const totalSixteenths = Math.round(Math.abs(value) * 16)

    if (totalSixteenths === 0) return "0"

    const whole = Math.floor(totalSixteenths / 16)
    const numerator = totalSixteenths % 16

    if (numerator === 0) return `${sign}${whole}`

    const divisor = gcd(numerator, 16)
    const simplifiedNum = numerator / divisor
    const simplifiedDenom = 16 / divisor
    const fraction = `${simplifiedNum}/${simplifiedDenom}`

    if (whole === 0) return `${sign}${fraction}`
    return `${sign}${whole} ${fraction}`
}

/**
 * Parses a measurement string into inches. Accepts plain numbers ("60", "60.5"),
 * mixed numbers ("60 1/2"), hyphenated mixed numbers ("60-1/2") and fractions
 * ("1/2"). Empty or invalid input returns 0.
 */
export function parseFraction(value: string): number {
    const trimmed = value.trim()
    if (!trimmed) return 0

    // Support hyphenated mixed numbers such as "60-1/2".
    const normalized = trimmed.replace(/^(-?\d+)-(\d+\/\d+)$/, "$1 $2")

    // Direct decimal number.
    if (!normalized.includes("/") && !normalized.includes(" ")) {
        const num = parseFloat(normalized)
        return isNaN(num) ? 0 : num
    }

    // Formats: "14 1/4", "7 5/8"
    const parts = normalized.split(" ")
    let total = 0

    for (const part of parts) {
        if (part.includes("/")) {
            const [numerator, denominator] = part.split("/").map(p => parseInt(p.trim()))
            if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                total += numerator / denominator
            }
        } else {
            const num = parseInt(part.trim())
            if (!isNaN(num)) {
                total += num
            }
        }
    }

    return total
}
