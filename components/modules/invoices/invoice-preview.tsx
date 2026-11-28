"use client"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Printer, FileDown, RotateCcw } from "lucide-react"
import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { reissueRejectedInvoiceEcf } from "@/actions/ecf-reissue-actions"
import { InvoiceTemplate } from "./invoice-template"
import { InvoiceOdooTemplate } from "./invoice-odoo-template"
import { ExportPdfModal } from "@/components/modules/pdf/export-pdf-modal"
import { useInvoicePrint } from "@/hooks/use-invoice-print"
import { useEcfPrintData } from "@/hooks/use-ecf-print-data"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function InvoicePreviewDialog({ invoice, settings }: { invoice: any, settings?: any }) {
    const contentRef = useRef<HTMLDivElement>(null)

    const initialTemplate: "ticket" | "a4-odoo" = settings?.invoiceTemplate === "a4" ? "a4-odoo" : "ticket"
    const [template, setTemplate] = useState<"ticket" | "a4-odoo">(initialTemplate)
    const [pdfModalOpen, setPdfModalOpen] = useState(false)

    const [open, setOpen] = useState(false)
    const { ecf, waiting, reload } = useEcfPrintData(invoice?.id, invoice?.ncf, open)
    const rejected = ecf?.state === "rejected"
    const router = useRouter()
    const [reissuing, startReissue] = useTransition()

    const reissue = () => {
        startReissue(async () => {
            const result = await reissueRejectedInvoiceEcf(invoice.id)
            if (!result.success) {
                toast.error(result.error)
                return
            }
            toast.success(`Comprobante reenviado a la DGII con el e-NCF ${result.encf}.`)
            router.refresh()
            reload()
        })
    }

    const { print } = useInvoicePrint({ contentRef, format: template })

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" title="Imprimir">
                    <Printer className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto overflow-x-hidden" style={{ maxWidth: '900px', width: '95vw' }}>
                <DialogHeader>
                    <DialogTitle>Vista Previa de Factura</DialogTitle>
                </DialogHeader>

                {/* Selector de tipo de impresión */}
                <div className="flex items-center justify-between mb-3 gap-4">
                    <div className="text-xs text-muted-foreground">
                        Tipo de impresión
                    </div>
                    <Select value={template} onValueChange={(v) => setTemplate(v as "ticket" | "a4-odoo")}>
                        <SelectTrigger className="w-[220px]">
                            <SelectValue placeholder="Selecciona formato" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ticket">Ticket 80mm (térmica)</SelectItem>
                            <SelectItem value="a4-odoo">Factura A4</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="border p-2 bg-gray-100 flex justify-center">
                    <div ref={contentRef}>
                        {template === "ticket" ? (
                            <InvoiceTemplate invoice={invoice} settings={settings} ecf={ecf} />
                        ) : (
                            <InvoiceOdooTemplate invoice={invoice} settings={settings} ecf={ecf} />
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setPdfModalOpen(true)}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Guardar como PDF
                    </Button>
                    {ecf?.state === "rejected" && (
                        <>
                            <p className="mr-auto self-center text-xs font-medium text-rose-600">
                                La DGII rechazó este comprobante: {ecf.message}
                            </p>
                            <Button variant="outline" onClick={reissue} disabled={reissuing}>
                                <RotateCcw className="mr-2 h-4 w-4" />
                                {reissuing ? "Reenviando..." : "Reenviar con nuevo e-NCF"}
                            </Button>
                        </>
                    )}
                    <Button onClick={print} disabled={waiting || rejected}>
                        <Printer className="mr-2 h-4 w-4" />
                        {waiting ? "Esperando firma del comprobante..." : "Imprimir"}
                    </Button>
                </div>

                <ExportPdfModal
                    open={pdfModalOpen}
                    onOpenChange={setPdfModalOpen}
                    title="Exportar Factura a PDF"
                    defaultFilename={`Factura-${invoice.sequenceNumber || invoice.id || "documento"}.pdf`}
                    initialFormat={template === "ticket" ? "ticket" : "a4"}
                    onFormatChange={(fmt) => setTemplate(fmt === "ticket" ? "ticket" : "a4-odoo")}
                    getContentElement={() => contentRef.current}
                    getHtmlContent={() => contentRef.current?.innerHTML || ""}
                />
            </DialogContent>
        </Dialog>
    )
}
