import { cn } from "@/lib/utils"
import { decimalToFraction } from "@/lib/desglose/fraction"
import {
    GLASS_PIECES_PER_WINDOW,
    calculateBreakdownMaterial,
    formatFeet,
    type MaterialWindowInput,
} from "@/lib/desglose/material-usage"

export interface MaterialSummaryProps {
    items: readonly MaterialWindowInput[]
    variant?: "screen" | "print"
    size?: "sm" | "md"
    className?: string
}

export function MaterialSummary({
    items,
    variant = "screen",
    size = "md",
    className,
}: MaterialSummaryProps) {
    const material = calculateBreakdownMaterial(items)
    const isPrint = variant === "print"
    const isSmall = size === "sm"

    const titleClass = isPrint
        ? "mb-1.5 text-[11pt] font-bold uppercase tracking-wide text-black"
        : "border-b border-border px-3 py-2 text-sm font-semibold"

    const tableClass = cn(
        "w-full border-collapse tabular-nums",
        isPrint ? "text-[9.5pt]" : isSmall ? "text-xs" : "text-sm"
    )

    const headerCellBase = isPrint
        ? "border border-black bg-gray-100 px-2 py-1.5 font-bold text-black"
        : cn(
              "bg-muted/50 font-medium text-muted-foreground",
              isSmall ? "px-2 py-1.5" : "px-3 py-2"
          )

    const bodyCellBase = isPrint
        ? "border border-black px-2 py-1 text-black"
        : cn("border-b border-border", isSmall ? "px-2 py-1.5" : "px-3 py-2")

    const emphasizedRowClass = isPrint ? "bg-gray-50 font-semibold" : "bg-muted/30 font-semibold"

    const totalCellBase = isPrint
        ? "border border-black border-t-2 border-t-black bg-white px-2 py-1.5 font-bold text-black"
        : cn(
              "border-t-2 border-t-border bg-card font-bold",
              isSmall ? "px-2 py-1.5" : "px-3 py-2"
          )

    return (
        <div
            className={cn(
                isPrint ? undefined : "overflow-hidden rounded-md border border-border bg-card",
                className
            )}
        >
            <h3 className={titleClass}>Consumo de material</h3>
            <table className={tableClass}>
                <thead>
                    <tr>
                        <th className={cn(headerCellBase, "text-left")}>Perfil</th>
                        <th className={cn(headerCellBase, "text-right")}>Piezas</th>
                        <th className={cn(headerCellBase, "text-right")}>Total pulgadas</th>
                        <th className={cn(headerCellBase, "text-right")}>Total pies</th>
                    </tr>
                </thead>
                <tbody>
                    {material.profiles.map((profile) => {
                        const emphasized = profile.key === "riel" || profile.key === "cabezal"
                        return (
                            <tr key={profile.key} className={emphasized ? emphasizedRowClass : undefined}>
                                <td className={cn(bodyCellBase, "text-left")}>{profile.label}</td>
                                <td className={cn(bodyCellBase, "text-right")}>{profile.totalPieces}</td>
                                <td className={cn(bodyCellBase, "text-right")}>
                                    {decimalToFraction(profile.totalInches)}&quot;
                                </td>
                                <td className={cn(bodyCellBase, "text-right")}>
                                    {formatFeet(profile.totalFeet)}
                                </td>
                            </tr>
                        )
                    })}
                    <tr>
                        <td className={cn(totalCellBase, "text-left")}>Total</td>
                        <td className={cn(totalCellBase, "text-right")}>{material.totalPieces}</td>
                        <td className={cn(totalCellBase, "text-right")}>
                            {decimalToFraction(material.totalInches)}&quot;
                        </td>
                        <td className={cn(totalCellBase, "text-right")}>
                            {formatFeet(material.totalFeet)}
                        </td>
                    </tr>
                </tbody>
            </table>
            <p
                className={
                    isPrint
                        ? "mt-1.5 text-[8pt] leading-snug text-gray-600"
                        : "px-3 py-2 text-xs text-muted-foreground"
                }
            >
                Cristal: {GLASS_PIECES_PER_WINDOW} pzs por ventana; se lista aparte y no suma en el total
                de aluminio.
            </p>
        </div>
    )
}
