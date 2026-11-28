"use server"

import { revalidatePath } from "next/cache"
import { getCurrentUser } from "@/actions/auth-actions"
import { createFiscalAdminClient } from "@/lib/fiscal/admin-client"

export type ReissueEcfResult = { success: true; encf: string } | { success: false; error: string }

/**
 * Sends a DGII-rejected invoice again with the next e-NCF of its type. DGII never accepts a rejected
 * e-NCF a second time (1209), so the same fiscal document gets a new number; the old one stays in the
 * document history. Admin only, because it consumes a number of the authorized sequence.
 */
export async function reissueRejectedInvoiceEcf(invoiceId: string): Promise<ReissueEcfResult> {
    const user = await getCurrentUser()
    if (!user || String(user.role).toUpperCase() !== "ADMIN") {
        return { success: false, error: "Solo un administrador puede reenviar un comprobante rechazado." }
    }

    const db = createFiscalAdminClient().database
    const { data: doc, error: lookupError } = await db
        .from("EcfDocument")
        .select("id, status")
        .eq("invoiceId", invoiceId)
        .maybeSingle()
    if (lookupError) {
        console.error("reissueRejectedInvoiceEcf lookup failed:", lookupError.message)
        return { success: false, error: "No se pudo consultar el comprobante de la factura." }
    }
    if (!doc) return { success: false, error: "La factura no tiene comprobante electrónico." }
    if (doc.status !== "rejected") return { success: false, error: "Solo se pueden reenviar comprobantes rechazados por la DGII." }

    const { data, error } = await db.rpc("reissue_rejected_ecf_document", { p_ecf_document_id: doc.id })
    if (error) {
        console.error("reissue_rejected_ecf_document failed:", error.message)
        if (error.message.includes("ECF_SEQUENCE_EXHAUSTED")) {
            return { success: false, error: "No quedan e-NCF disponibles en la secuencia autorizada." }
        }
        if (error.message.includes("ECF_SEQUENCE_EXPIRED")) {
            return { success: false, error: "La secuencia de e-NCF autorizada está vencida." }
        }
        return { success: false, error: "No se pudo reenviar el comprobante." }
    }

    revalidatePath("/invoices")
    return { success: true, encf: String((data as { encf?: string } | null)?.encf ?? "") }
}
