"use client"

import { forwardRef } from "react"
import { decimalToFraction } from "@/lib/desglose/fraction"
import { normalizeStorageObjectUrl } from "@/lib/insforge/storage-url"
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
                className="print-container-wrapper mx-auto w-full max-w-[210mm] bg-white p-[8mm] font-sans text-black"
            >
                <style>{`
                    @media print {
                        @page { margin: 8mm; size: A4 portrait; }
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
                    }
                `}</style>

                <header className="mb-4 flex items-start justify-between gap-4 border-b-2 border-black pb-3">
                    <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={logoSrc} alt="Logo" className="h-16 w-16 shrink-0 object-contain" />
                        <div>
                            <h1 className="text-[18pt] font-bold uppercase leading-tight">{companyName}</h1>
                            {companyRnc && <p className="text-[11pt] leading-snug">RNC: {companyRnc}</p>}
                            {companyAddress && <p className="text-[11pt] leading-snug">{companyAddress}</p>}
                            {companyPhone && <p className="text-[11pt] leading-snug">Tel: {companyPhone}</p>}
                        </div>
                    </div>
                    <div className="text-right">
                        <h2 className="text-[15pt] font-bold uppercase leading-tight">{title}</h2>
                        <p className="text-[11pt]">Fecha: {dateLabel}</p>
                        <p className="text-[11pt]">Hora: {timeLabel}</p>
                    </div>
                </header>

                <section className="mb-4 grid grid-cols-2 gap-4 text-[11pt]">
                    <div>
                        <p>
                            <span className="font-bold">Cliente:</span> {clientName || "Sin cliente"}
                        </p>
                        <p>
                            <span className="font-bold">Técnico:</span> {technicianName || "No especificado"}
                        </p>
                    </div>
                    <div className="text-right">
                        <p>
                            <span className="font-bold">Fecha:</span> {dateLabel}
                        </p>
                        <p>
                            <span className="font-bold">Total ventanas:</span> {items.length}
                        </p>
                    </div>
                </section>

                <table className="w-full border-collapse text-[11pt]">
                    <thead>
                        <tr>
                            <th className="border border-black px-2 py-1.5 text-center w-[6%]">#</th>
                            <th className="border border-black px-2 py-1.5 text-center">Ancho x Alto</th>
                            {CUT_COLUMNS.map((column) => (
                                <th key={column.key} className="border border-black px-2 py-1.5 text-center">
                                    {column.a4Label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item) => (
                            <tr key={item.id}>
                                <td className="border border-black px-2 py-1.5 text-center">{item.id}</td>
                                <td className="border border-black px-2 py-1.5 text-center whitespace-nowrap font-semibold">
                                    {decimalToFraction(item.ancho)} x {decimalToFraction(item.alto)}
                                </td>
                                {CUT_COLUMNS.map((column) => (
                                    <td
                                        key={column.key}
                                        className="border border-black px-2 py-1.5 text-center whitespace-nowrap"
                                    >
                                        {decimalToFraction(item[column.key] ?? 0)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>

                <p className="mt-3 text-[12pt] font-bold">Total de ventanas: {items.length}</p>

                <footer className="mt-8 border-t-2 border-black pt-2 text-center text-[10pt] italic">
                    Generado por {companyName} - {title}
                </footer>
            </div>
        )
    }
)
