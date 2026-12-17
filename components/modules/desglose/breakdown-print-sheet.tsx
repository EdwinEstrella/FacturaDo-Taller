"use client"

import { forwardRef } from "react"
import { decimalToFraction } from "@/lib/desglose/fraction"
import {
    calculateWindowMaterial,
    formatGlassLine,
    formatWindowMaterialLine,
} from "@/lib/desglose/material-usage"
import { normalizeStorageObjectUrl } from "@/lib/insforge/storage-url"
import { MaterialSummary } from "@/components/modules/desglose/material-summary"
import type { CompanySettings } from "@/actions/settings-actions"

export type BreakdownPrintFormat = "ticket" | "a4"

export interface BreakdownPrintItem {
    id: number
    ancho: number
    alto: number
    resCabRiel?: number
    resLateral?: number
    resJambas?: number
    resCabAlfDiv?: number
    resVAnchoDiv?: number
    resVAltura?: number
}

export interface BreakdownPrintSheetProps {
    format: BreakdownPrintFormat
    title: string
    clientName: string
    technicianName: string
    items: BreakdownPrintItem[]
    companySettings: CompanySettings | null
    date?: Date | string
}

type CutFieldKey = "resCabRiel" | "resLateral" | "resJambas" | "resCabAlfDiv" | "resVAnchoDiv" | "resVAltura"

const CUT_COLUMNS: ReadonlyArray<{ key: CutFieldKey; a4Label: string; ticketLabel: string }> = [
    { key: "resCabRiel", a4Label: "Cab/Riel", ticketLabel: "Cab/R" },
    { key: "resLateral", a4Label: "Lateral", ticketLabel: "Lat" },
    { key: "resJambas", a4Label: "Jambas", ticketLabel: "Jam" },
    { key: "resCabAlfDiv", a4Label: "Cab/Alf", ticketLabel: "C/A" },
    { key: "resVAnchoDiv", a4Label: "V. Ancho", ticketLabel: "V.A" },
    { key: "resVAltura", a4Label: "V. Altura", ticketLabel: "V.Al" },
]

export const BreakdownPrintSheet = forwardRef<HTMLDivElement, BreakdownPrintSheetProps>(
    function BreakdownPrintSheet(
        { format, title, clientName, technicianName, items, companySettings, date },
        ref
    ) {
        const companyName = companySettings?.companyName || "FacturaDO"
        const companyRnc = companySettings?.companyRnc || ""
        const companyAddress = companySettings?.companyAddress || ""
        const companyPhone = companySettings?.companyPhone || ""
        const logoSrc = normalizeStorageObjectUrl(companySettings?.companyLogo) || "/logo.png"

        const printDate = date ? new Date(date) : new Date()
        const isValidDate = !Number.isNaN(printDate.getTime())
        const dateLabel = isValidDate ? printDate.toLocaleDateString("es-DO") : ""
        const timeLabel = isValidDate
            ? printDate.toLocaleTimeString("es-DO", { hour: "2-digit", minute: "2-digit" })
            : ""

        if (format === "ticket") {
            return (
                <div
                    ref={ref}
                    className="font-mono text-sm w-[80mm] p-2 bg-white text-black mx-auto relative overflow-hidden"
                >
                    <style>{`
                        @media print {
                            @page { margin: 0; size: 80mm auto; }
                            body { width: 80mm; }
                        }
                    `}</style>

                    <div className="text-center mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={logoSrc} alt="Logo" className="h-11 max-w-20 object-contain mx-auto mb-2" />
                        <h1 className="font-bold text-lg uppercase">{companyName}</h1>
                        {companyRnc && <p className="text-xs">RNC: {companyRnc}</p>}
                        {companyAddress && <p className="text-xs">{companyAddress}</p>}
                        {companyPhone && <p className="text-xs">Tel: {companyPhone}</p>}
                        <p className="text-xs font-bold">{title}</p>
                        <p className="text-xs">Fecha: {dateLabel}</p>
                        <p className="text-xs">Hora: {timeLabel}</p>
                    </div>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <div className="mb-2 text-xs">
                        {clientName && (
                            <p>
                                <strong>Cliente:</strong> {clientName}
                            </p>
                        )}
                        {technicianName && (
                            <p>
                                <strong>Técnico:</strong> {technicianName}
                            </p>
                        )}
                        <p>
                            <strong>Fecha:</strong> {dateLabel}
                        </p>
                        <p>
                            <strong>Total Ventanas:</strong> {items.length}
                        </p>
                    </div>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <table className="w-full mb-2 text-xs">
                        <thead>
                            <tr className="border-b border-black">
                                <th className="text-left py-1 w-6">Fab</th>
                                <th className="text-center py-1 w-8">No</th>
                                <th className="text-center py-1 w-12 bg-blue-100">Ancho</th>
                                <th className="text-center py-1 w-12 bg-green-100">Alto</th>
                                {CUT_COLUMNS.map((column) => (
                                    <th key={column.key} className="text-center py-1">
                                        {column.ticketLabel}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id} className="border-b border-dashed border-gray-300">
                                    <td className="py-1 text-center">
                                        <span className="inline-block h-3 w-3 border border-black align-middle"></span>
                                    </td>
                                    <td className="py-1 text-center">{item.id}</td>
                                    <td className="py-1 text-center bg-blue-50">{decimalToFraction(item.ancho)}</td>
                                    <td className="py-1 text-center bg-green-50">{decimalToFraction(item.alto)}</td>
                                    {CUT_COLUMNS.map((column) => (
                                        <td key={column.key} className="py-1 text-center">
                                            {decimalToFraction(item[column.key] ?? 0)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="border-b border-dashed border-black mb-2"></div>

                    <div className="text-xs">
                        <p className="font-bold">Total Ventanas: {items.length}</p>
                    </div>

                    <div className="border-t border-dashed border-black mt-3 pt-2 text-center">
                        <p className="text-[10px] italic">
                            Generado por {companyName} - {title}
                        </p>
                    </div>
                </div>
            )
        }

        return (
            <div
                ref={ref}
                className="print-container-wrapper mx-auto w-full max-w-[210mm] bg-white p-[12mm] font-sans text-[11pt] text-black"
            >
                <style>{`
                    @media print {
                        @page { margin: 12mm; size: A4 portrait; }
                        html, body {
                            background: white !important;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                        .print-container-wrapper {
                            background: transparent !important;
                            padding: 0 !important;
                            margin: 0 !important;
                            width: 100% !important;
                            max-width: none !important;
                            min-height: auto !important;
                        }
                        .material-window-block {
                            break-inside: avoid;
                            page-break-inside: avoid;
                        }
                    }
                `}</style>

                <header className="mb-4 flex items-start justify-between gap-5 border-b-2 border-black pb-3">
                    <div className="flex min-w-0 items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={logoSrc}
                            alt="Logo"
                            className="h-[18mm] w-[18mm] shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                            <h1 className="text-[20pt] font-bold uppercase leading-none tracking-tight">
                                {companyName}
                            </h1>
                            <div className="mt-1.5 space-y-0.5 text-[8.5pt] leading-snug text-gray-600">
                                {companyRnc && <p>RNC: {companyRnc}</p>}
                                {companyAddress && <p>{companyAddress}</p>}
                                {companyPhone && <p>Tel: {companyPhone}</p>}
                            </div>
                        </div>
                    </div>
                    <div className="shrink-0 border border-black px-3 py-2 text-right">
                        <h2 className="text-[16pt] font-bold uppercase leading-tight">{title}</h2>
                        <p className="mt-1 text-[9pt] leading-snug text-gray-700">Fecha: {dateLabel}</p>
                        <p className="text-[9pt] leading-snug text-gray-700">Hora: {timeLabel}</p>
                    </div>
                </header>

                <section className="mb-4 border border-black">
                    <div className="grid grid-cols-2">
                        <div className="border-r border-black px-3 py-2">
                            <p className="text-[7.5pt] font-semibold uppercase tracking-wider text-gray-500">
                                Cliente
                            </p>
                            <p className="text-[11pt] font-bold leading-snug">
                                {clientName || "Sin cliente"}
                            </p>
                        </div>
                        <div className="px-3 py-2">
                            <p className="text-[7.5pt] font-semibold uppercase tracking-wider text-gray-500">
                                Técnico
                            </p>
                            <p className="text-[11pt] font-bold leading-snug">
                                {technicianName || "No especificado"}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-black px-3 py-1.5 text-[9pt]">
                        <span className="font-semibold uppercase tracking-wider text-gray-500">
                            Total de ventanas
                        </span>
                        <span className="text-[11pt] font-bold tabular-nums">{items.length}</span>
                    </div>
                </section>

                <table className="w-full border-collapse text-[9.5pt] tabular-nums">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="w-[5%] border border-black px-1.5 py-1.5 text-center font-bold">
                                #
                            </th>
                            <th className="border border-black px-2 py-1.5 text-left font-bold">Medida</th>
                            {CUT_COLUMNS.map((column) => (
                                <th
                                    key={column.key}
                                    className="border border-black px-2 py-1.5 text-right font-bold whitespace-nowrap"
                                >
                                    {column.a4Label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    {items.length === 0 ? (
                        <tbody>
                            <tr>
                                <td
                                    colSpan={2 + CUT_COLUMNS.length}
                                    className="border border-black px-2 py-3 text-center text-gray-500"
                                >
                                    Sin ventanas registradas
                                </td>
                            </tr>
                        </tbody>
                    ) : (
                        items.map((item, index) => {
                            const windowMaterial = calculateWindowMaterial(item)
                            const stripeClass = index % 2 === 1 ? "bg-gray-50" : "bg-white"
                            return (
                                <tbody
                                    key={item.id}
                                    className="material-window-block"
                                    style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
                                >
                                    <tr className={stripeClass}>
                                        <td className="w-[5%] border-x border-t border-black px-1.5 py-1.5 text-center">
                                            {item.id}
                                        </td>
                                        <td className="border-x border-t border-black px-2 py-1.5 font-bold whitespace-nowrap">
                                            {decimalToFraction(item.ancho)} x{" "}
                                            {decimalToFraction(item.alto)}
                                        </td>
                                        {CUT_COLUMNS.map((column) => (
                                            <td
                                                key={column.key}
                                                className="border-x border-t border-black px-2 py-1.5 text-right whitespace-nowrap"
                                            >
                                                {decimalToFraction(item[column.key] ?? 0)}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr className={stripeClass}>
                                        <td
                                            colSpan={2 + CUT_COLUMNS.length}
                                            className="border-x border-b border-black px-2 pb-1.5 pt-0.5 text-[8pt] leading-snug text-gray-600"
                                        >
                                            <p>{formatWindowMaterialLine(windowMaterial)}</p>
                                            <p>{formatGlassLine(windowMaterial.glass)}</p>
                                        </td>
                                    </tr>
                                </tbody>
                            )
                        })
                    )}
                </table>

                <MaterialSummary items={items} variant="print" className="mt-5" />

                <footer className="mt-6 flex items-end justify-between gap-6 border-t border-black pt-2 text-[8.5pt] text-gray-600">
                    <p className="italic">
                        Generado por {companyName} - {title}
                    </p>
                    <p className="shrink-0 text-right">Recibido por: ________</p>
                </footer>
            </div>
        )
    }
)
