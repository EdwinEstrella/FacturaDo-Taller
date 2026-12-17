"use client"

import { useSilentPrint } from "@/hooks/use-silent-print"

export type InvoicePrintFormat = "ticket" | "a4" | "a4-odoo"

export interface UseInvoicePrintOptions {
    contentRef: React.RefObject<HTMLDivElement | null>
    format: InvoicePrintFormat
}

export function useInvoicePrint({ contentRef, format }: UseInvoicePrintOptions) {
    const { print } = useSilentPrint({
        contentRef,
        format: format === "ticket" ? "ticket" : "a4",
    })

    return { print }
}
