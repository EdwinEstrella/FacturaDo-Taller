"use client"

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
import { decimalToFraction } from "@/lib/desglose/fraction"
import {
    WINDOW_TYPE_BADGES,
    parseBreakdownItems,
    resolveWindowType,
    type WindowBreakdown,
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
}

export function BreakdownViewDialog({ breakdown, open, onOpenChange }: BreakdownViewDialogProps) {
    const isClient = useIsClient()

    const windowType = breakdown ? resolveWindowType(breakdown.windowType) : "TRADICIONAL"
    const badge = WINDOW_TYPE_BADGES[windowType]
    const items = breakdown ? parseBreakdownItems(breakdown.items) : []

    return (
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

                        <p className="text-sm font-semibold">Total de ventanas: {items.length}</p>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => onOpenChange(false)}>
                                Cerrar
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
