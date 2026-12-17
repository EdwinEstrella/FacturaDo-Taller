"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { getWindowBreakdowns, deleteWindowBreakdown, markAsProduction } from "@/actions/window-breakdown-actions"
import type { WindowType } from "@/actions/window-breakdown-actions"
import { useRouter } from "next/navigation"
import { useIsClient } from "@/hooks/use-is-client"

const WINDOW_TYPE_PATHS: Record<WindowType, string> = {
    P65: "/desglose/ventana-p65",
    P92: "/desglose/ventana-p92",
    TRADICIONAL: "/desglose/ventana-tradicional",
}

const WINDOW_TYPE_BADGES: Record<WindowType, { label: string; className: string }> = {
    P65: { label: "P65", className: "bg-blue-100 text-blue-800" },
    P92: { label: "P92", className: "bg-purple-100 text-purple-800" },
    TRADICIONAL: { label: "Tradicional", className: "bg-green-100 text-green-800" },
}

interface FilterOptions {
    dateFrom: string
    dateTo: string
    clientName: string
    windowType: string
    minWindows: string
    maxWindows: string
}

interface WindowBreakdown {
    id: string
    windowType: string
    clientName: string | null
    technicianName: string | null
    createdByName: string | null
    totalWindows: number
    createdAt: string
    printedAt: string | null
    sentToProductionAt: string | null
    items: WindowBreakdownItem[]
}

interface WindowBreakdownItem {
    id: number
    ancho: number
    alto: number
    resCabRiel?: number
    resLateral?: number
    resJambas?: number
    resCabAlfDiv?: number
    resVAnchoDiv?: number
    resVAltura?: number
    notas?: string
}

export default function HistorialDesglosePage() {
    const router = useRouter()
    const [desgloses, setDesgloses] = useState<WindowBreakdown[]>([])
    const [filteredDesgloses, setFilteredDesgloses] = useState<WindowBreakdown[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const isClient = useIsClient()
    const [mostrarConfirmarEliminar, setMostrarConfirmarEliminar] = useState<boolean>(false)
    const [desgloseAEliminar, setDesgloseAEliminar] = useState<WindowBreakdown | null>(null)
    const [mostrarConfirmarProduccion, setMostrarConfirmarProduccion] = useState<boolean>(false)
    const [desgloseAProduccion, setDesgloseAProduccion] = useState<WindowBreakdown | null>(null)

    const [filters, setFilters] = useState<FilterOptions>({
        dateFrom: "",
        dateTo: "",
        clientName: "",
        windowType: "",
        minWindows: "",
        maxWindows: ""
    })


    const cargarDesgloses = async () => {
        setLoading(true)
        try {
            const data = await getWindowBreakdowns()
            setDesgloses(data as WindowBreakdown[])
            setFilteredDesgloses(data as WindowBreakdown[])
        } catch (error) {
            console.error("Error cargando desgloses:", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (isClient) {
            cargarDesgloses()
        }
    }, [isClient])

    const aplicarFiltros = useCallback(() => {
        let filtrados = [...desgloses]

        // Filtro por fecha desde
        if (filters.dateFrom) {
            filtrados = filtrados.filter(d => {
                const fecha = new Date(d.createdAt)
                const fechaDesde = new Date(filters.dateFrom)
                return fecha >= fechaDesde
            })
        }

        // Filtro por fecha hasta
        if (filters.dateTo) {
            filtrados = filtrados.filter(d => {
                const fecha = new Date(d.createdAt)
                const fechaHasta = new Date(filters.dateTo)
                fechaHasta.setHours(23, 59, 59)
                return fecha <= fechaHasta
            })
        }

        // Filtro por nombre del cliente
        if (filters.clientName) {
            filtrados = filtrados.filter(d =>
                d.clientName?.toLowerCase().includes(filters.clientName.toLowerCase())
            )
        }

        // Filtro por tipo de ventana
        if (filters.windowType) {
            filtrados = filtrados.filter(d => d.windowType === filters.windowType)
        }

        // Filtro por cantidad mínima de ventanas
        if (filters.minWindows) {
            filtrados = filtrados.filter(d => d.totalWindows >= parseInt(filters.minWindows))
        }

        // Filtro por cantidad máxima de ventanas
        if (filters.maxWindows) {
            filtrados = filtrados.filter(d => d.totalWindows <= parseInt(filters.maxWindows))
        }

        setFilteredDesgloses(filtrados)
    }, [filters, desgloses])

    useEffect(() => {
        aplicarFiltros()
    }, [aplicarFiltros])

    const limpiarFiltros = () => {
        setFilters({
            dateFrom: "",
            dateTo: "",
            clientName: "",
            windowType: "",
            minWindows: "",
            maxWindows: ""
        })
    }

    const handleEditar = (desglose: WindowBreakdown) => {
        // Redirigir a la página correspondiente con el ID del desglose
        const path = WINDOW_TYPE_PATHS[desglose.windowType as WindowType] ?? WINDOW_TYPE_PATHS.TRADICIONAL
        router.push(`${path}?edit=${desglose.id}`)
    }

    const handleMandarProduccion = (desglose: WindowBreakdown) => {
        setDesgloseAProduccion(desglose)
        setMostrarConfirmarProduccion(true)
    }

    const confirmarProduccion = async () => {
        if (!desgloseAProduccion) return

        try {
            await markAsProduction(desgloseAProduccion.id)
            await cargarDesgloses()
            setMostrarConfirmarProduccion(false)
            setDesgloseAProduccion(null)
        } catch (error) {
            console.error("Error al mandar a producción:", error)
        }
    }

    const cancelarProduccion = () => {
        setMostrarConfirmarProduccion(false)
        setDesgloseAProduccion(null)
    }

    const handleEliminar = (desglose: WindowBreakdown) => {
        setDesgloseAEliminar(desglose)
        setMostrarConfirmarEliminar(true)
    }

    const confirmarEliminar = async () => {
        if (!desgloseAEliminar) return

        try {
            await deleteWindowBreakdown(desgloseAEliminar.id)
            await cargarDesgloses()
            setMostrarConfirmarEliminar(false)
            setDesgloseAEliminar(null)
        } catch (error) {
            console.error("Error al eliminar desglose:", error)
        }
    }

    const cancelarEliminar = () => {
        setMostrarConfirmarEliminar(false)
        setDesgloseAEliminar(null)
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Historial de Desgloses</h1>
                <p className="text-muted-foreground">
                    Consulta y filtra el historial completo de desgloses de ventanas
                </p>
            </div>

            {/* Filtros */}
            <Card>
                <CardHeader>
                    <CardTitle>Filtros de Búsqueda</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="dateFrom">Fecha Desde</Label>
                            <Input
                                id="dateFrom"
                                type="date"
                                value={filters.dateFrom}
                                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dateTo">Fecha Hasta</Label>
                            <Input
                                id="dateTo"
                                type="date"
                                value={filters.dateTo}
                                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="clientName">Nombre del Cliente</Label>
                            <Input
                                id="clientName"
                                type="text"
                                placeholder="Buscar por nombre..."
                                value={filters.clientName}
                                onChange={(e) => setFilters({ ...filters, clientName: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="windowType">Tipo de Ventana</Label>
                            <select
                                id="windowType"
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={filters.windowType}
                                onChange={(e) => setFilters({ ...filters, windowType: e.target.value })}
                            >
                                <option value="">Todos los tipos</option>
                                <option value="P65">Ventana P65</option>
                                <option value="P92">Ventana P92</option>
                                <option value="TRADICIONAL">Ventana Tradicional</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="minWindows">Mínimo de Ventanas</Label>
                            <Input
                                id="minWindows"
                                type="number"
                                placeholder="Ej: 5"
                                value={filters.minWindows}
                                onChange={(e) => setFilters({ ...filters, minWindows: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="maxWindows">Máximo de Ventanas</Label>
                            <Input
                                id="maxWindows"
                                type="number"
                                placeholder="Ej: 20"
                                value={filters.maxWindows}
                                onChange={(e) => setFilters({ ...filters, maxWindows: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                        <Button onClick={limpiarFiltros} variant="outline">
                            Limpiar Filtros
                        </Button>
                        <Button onClick={cargarDesgloses} variant="outline">
                            Recargar
                        </Button>
                    </div>
                    <div className="mt-2 text-sm text-muted-foreground">
                        Mostrando {filteredDesgloses.length} de {desgloses.length} desgloses
                    </div>
                </CardContent>
            </Card>

            {/* Tabla de resultados */}
            <Card>
                <CardHeader>
                    <CardTitle>Resultados</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8">
                            <p className="text-muted-foreground">Cargando historial...</p>
                        </div>
                    ) : filteredDesgloses.length === 0 ? (
                        <div className="text-center py-8">
                            <p className="text-muted-foreground">No se encontraron desgloses con los filtros aplicados</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>Tipo</TableHead>
                                        <TableHead>Ventanas</TableHead>
                                        <TableHead>Técnico</TableHead>
                                        <TableHead>Creado por</TableHead>
                                        <TableHead>Impreso</TableHead>
                                        <TableHead>Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredDesgloses.map((desglose) => {
                                        const badge = WINDOW_TYPE_BADGES[desglose.windowType as WindowType] ?? WINDOW_TYPE_BADGES.TRADICIONAL
                                        return (
                                        <TableRow key={desglose.id}>
                                            <TableCell>
                                                {isClient && new Date(desglose.createdAt).toLocaleDateString('es-DO')}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {desglose.clientName || "Sin cliente"}
                                            </TableCell>
                                            <TableCell>
                                                <span className={`px-2 py-1 rounded text-xs ${badge.className}`}>
                                                    {badge.label}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-center font-semibold">
                                                {desglose.totalWindows}
                                            </TableCell>
                                            <TableCell>
                                                {desglose.technicianName || "No especificado"}
                                            </TableCell>
                                            <TableCell>
                                                {desglose.createdByName || "Sistema"}
                                            </TableCell>
                                            <TableCell>
                                                {desglose.printedAt ? (
                                                    <span className="text-green-600 text-xs">
                                                        ✓ {isClient && new Date(desglose.printedAt).toLocaleDateString('es-DO')}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400 text-xs">Pendiente</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-1 flex-wrap">
                                                    <Button
                                                        size="sm"
                                                        variant="default"
                                                        onClick={() => handleEditar(desglose)}
                                                    >
                                                        Editar
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-green-600 text-green-600 hover:bg-green-50"
                                                        disabled={desglose.sentToProductionAt !== null}
                                                        onClick={() => handleMandarProduccion(desglose)}
                                                    >
                                                        {desglose.sentToProductionAt ? "En Producción" : "Producción"}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() => handleEliminar(desglose)}
                                                    >
                                                        Eliminar
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Modal de confirmación para eliminar */}
            <Dialog open={mostrarConfirmarEliminar} onOpenChange={setMostrarConfirmarEliminar}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>¿Eliminar desglose?</DialogTitle>
                        <DialogDescription>
                            ¿Estás seguro de eliminar el desglose de {desgloseAEliminar?.clientName || 'este cliente'}? Esta acción no se puede deshacer.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={cancelarEliminar}>
                            Cancelar
                        </Button>
                        <Button variant="destructive" onClick={confirmarEliminar}>
                            Eliminar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal de confirmación para mandar a producción */}
            <Dialog open={mostrarConfirmarProduccion} onOpenChange={setMostrarConfirmarProduccion}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>¿Enviar a producción?</DialogTitle>
                        <DialogDescription>
                            ¿Estás seguro de mandar a producción el desglose de {desgloseAProduccion?.clientName || 'este cliente'}?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={cancelarProduccion}>
                            Cancelar
                        </Button>
                        <Button className="bg-green-600 hover:bg-green-700" onClick={confirmarProduccion}>
                            Enviar a Producción
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
