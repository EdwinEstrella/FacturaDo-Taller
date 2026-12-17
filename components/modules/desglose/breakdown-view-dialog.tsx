"use client"

import { useEffect, useRef, useState } from "react"
import { Printer } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useIsClient } from "@/hooks/use-is-client"
import { useSilentPrint, type SilentPrintFormat } from "@/hooks/use-silent-print"
import { decimalToFraction } from "@/lib/desglose/fraction"
import { getCompanySettings, type CompanySettings } from "@/actions/settings-actions"
import { markAsPrinted } from "@/actions/window-breakdown-actions"
import { BreakdownPrintSheet } from "@/components/modules/desglose/breakdown-print-sheet"
import { MaterialSummary } from "@/components/modules/desglose/material-summary"
import {
    WINDOW_TYPE_BADGES,
    parseBreakdownItems,
    resolveWindowType,
    type WindowBreakdown,
    type WindowBreakdownItem,
} from "@/components/modules/desglose/window-breakdown-meta"

type CutFieldKey = "resCabRiel" | "resLateral" | "resJambas" | "resCabAlfDiv" | "resVAnchoDiv" | "resVAltura"

const CUT_COLUMNS: ReadonlyArray<{ key: CutFieldKey; label: string }> = [
    { key: "resCabRiel", label: "Cab/Riel" },
    { key: "resLateral", label: "Lateral" },
    { key: "resJambas", label: "Jambas" },
    { key: "resCabAlfDiv", label: "Cab/Alf" },
    { key: "resVAnchoDiv", label: "V. Ancho" },
    { key: "resVAltura", label: "V. Altura" },
]

interface BreakdownViewDialogProps {
    breakdown: WindowBreakdown | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onPrinted?: () => void
}

interface BreakdownPrintRequest {
    format: SilentPrintFormat
    title: string
    clientName: string
    technicianName: string
    items: WindowBreakdownItem[]
    date: Date
}

export function BreakdownViewDialog({ breakdown, open, onOpenChange, onPrinted }: BreakdownViewDialogProps) {
    const isClient = useIsClient()
    const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null)
    const [printFormat, setPrintFormat] = useState<SilentPrintFormat>("ticket")
    const [printRequest, setPrintRequest] = useState<BreakdownPrintRequest | null>(null)
    const [printing, setPrinting] = useState(false)
    const printContentRef = useRef<HTMLDivElement>(null)
    const markedPrintedRef = useRef(false)
    const { print } = useSilentPrint({ contentRef: printContentRef, format: printFormat })
    const printRef = useRef(print)
    printRef.current = print

    useEffect(() => {
        if (!open) return
        let cancelled = false
        const loadSettings = async () => {
            const settings = await getCompanySettings()
            if (!cancelled) setCompanySettings(settings)
        }
        void loadSettings()
        return () => {
            cancelled = true
        }
    }, [open])

    useEffect(() => {
        markedPrintedRef.current = false
    }, [breakdown?.id])

    useEffect(() => {
        if (!printRequest) return

        let cancelled = false
        const handle = requestAnimationFrame(async () => {
            try {
                await printRef.current()
            } catch (error) {
                console.error("Error al imprimir:", error)
                if (!cancelled) toast.error("Error al imprimir")
            }
        })

        return () => {
            cancelled = true
            cancelAnimationFrame(handle)
        }
    }, [printRequest])

    const windowType = breakdown ? resolveWindowType(breakdown.windowType) : "TRADICIONAL"
    const badge = WINDOW_TYPE_BADGES[windowType]
    const items = breakdown ? parseBreakdownItems(breakdown.items) : []

    const handlePrint = async (format: SilentPrintFormat) => {
        if (!breakdown || printing) return

        setPrinting(true)
        try {
            if (!breakdown.printedAt && !markedPrintedRef.current) {
                const result = await markAsPrinted(breakdown.id)
                if (result.success) {
                    markedPrintedRef.current = true
                    onPrinted?.()
                }
            }

            setPrintFormat(format)
            setPrintRequest({
                format,
                title: `Desglose Ventana ${badge.label}`,
                clientName: breakdown.clientName || "",
                technicianName: breakdown.technicianName || "",
                items,
                date: new Date(),
            })
        } catch (error) {
            console.error("Error al imprimir:", error)
            toast.error("Error al imprimir")
        } finally {
            setPrinting(false)
        }
    }

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    {breakdown && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Desglose {badge.label}</DialogTitle>
                                <DialogDescription>
                                    Vista de solo lectura del desglose guardado.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-sm">
                                <div>
                                    <p className="text-muted-foreground">Cliente</p>
                                    <p className="font-medium">{breakdown.clientName || "Sin cliente"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Técnico</p>
                                    <p className="font-medium">{breakdown.technicianName || "No especificado"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Creado por</p>
                                    <p className="font-medium">{breakdown.createdByName || "Sistema"}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Fecha</p>
                                    <p className="font-medium">
                                        {isClient && new Date(breakdown.createdAt).toLocaleDateString("es-DO")}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Estado</p>
                                    {breakdown.printedAt ? (
                                        <p className="font-medium text-green-600">
                                            Impreso{isClient && ` (${new Date(breakdown.printedAt).toLocaleDateString("es-DO")})`}
                                        </p>
                                    ) : (
                                        <p className="font-medium text-gray-400">Pendiente</p>
                                    )}
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-12">#</TableHead>
                                            <TableHead>Medida</TableHead>
                                            {CUT_COLUMNS.map((column) => (
                                                <TableHead key={column.key}>{column.label}</TableHead>
                                            ))}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {items.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={8} className="text-center text-muted-foreground">
                                                    Sin ventanas registradas
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            items.map((item, index) => (
                                                <TableRow key={item.id ?? index}>
                                                    <TableCell className="font-medium">{item.id ?? index + 1}</TableCell>
                                                    <TableCell className="font-semibold whitespace-nowrap">
                                                        {decimalToFraction(item.ancho)} x {decimalToFraction(item.alto)}
                                                    </TableCell>
                                                    {CUT_COLUMNS.map((column) => (
                                                        <TableCell key={column.key} className="whitespace-nowrap">
                                                            {decimalToFraction(item[column.key] ?? 0)}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            <MaterialSummary items={items} size="sm" />

                            <p className="text-sm font-semibold">Total de ventanas: {items.length}</p>

                            <DialogFooter className="flex gap-2 flex-wrap">
                                <Button variant="outline" onClick={() => onOpenChange(false)}>
                                    Cerrar
                                </Button>
                                <Button onClick={() => handlePrint("a4")} disabled={printing}>
                                    <Printer className="mr-2 h-4 w-4" />
                                    {printing ? "Imprimiendo..." : "Imprimir A4"}
                                </Button>
                                <Button variant="outline" onClick={() => handlePrint("ticket")} disabled={printing}>
                                    <Printer className="mr-2 h-4 w-4" />
                                    {printing ? "Imprimiendo..." : "Imprimir Térmica"}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {printRequest && (
                <div
                    style={{ position: "absolute", left: "-9999px", top: "-9999px" }}
                    aria-hidden="true"
                >
                    <BreakdownPrintSheet
                        ref={printContentRef}
                        format={printRequest.format}
                        title={printRequest.title}
                        clientName={printRequest.clientName}
                        technicianName={printRequest.technicianName}
                        items={printRequest.items}
                        companySettings={companySettings}
                        date={printRequest.date}
                    />
                </div>
            )}
        </>
    )
}
