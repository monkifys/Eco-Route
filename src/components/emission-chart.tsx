"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell } from "recharts"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { EmissionBreakdown } from "@/app/actions"
import { Bike, Bus, Car, Truck } from "lucide-react"

interface EmissionChartProps {
  breakdown: EmissionBreakdown
}

const chartConfig = {
  emissions: {
    label: "CO₂ (kg)",
  },
  twoWheelers: {
    label: "2-Wheelers",
    color: "hsl(var(--chart-1))",
    icon: Bike,
  },
  fourWheelers: {
    label: "Cars",
    color: "hsl(var(--chart-2))",
    icon: Car,
  },
  buses: {
    label: "Buses",
    color: "hsl(var(--chart-3))",
    icon: Bus,
  },
  trucks: {
    label: "Trucks",
    color: "hsl(var(--chart-4))",
    icon: Truck,
  },
} satisfies ChartConfig

export function EmissionChart({ breakdown }: EmissionChartProps) {
  const chartData = [
    { vehicle: 'twoWheelers', emissions: (breakdown.twoWheelers / 1000).toFixed(2), fill: "var(--color-twoWheelers)" },
    { vehicle: 'fourWheelers', emissions: (breakdown.fourWheelers / 1000).toFixed(2), fill: "var(--color-fourWheelers)" },
    { vehicle: 'buses', emissions: (breakdown.buses / 1000).toFixed(2), fill: "var(--color-buses)" },
    { vehicle: 'trucks', emissions: (breakdown.trucks / 1000).toFixed(2), fill: "var(--color-trucks)" },
  ]

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
      <BarChart
        accessibilityLayer
        data={chartData}
        margin={{
          top: 20,
        }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="vehicle"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => chartConfig[value as keyof typeof chartConfig]?.label}
        />
        <YAxis
          label={{
            value: "CO₂ Emissions (kg)",
            angle: -90,
            position: 'insideLeft',
            style: { textAnchor: 'middle' },
          }}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="dot" />}
        />
        <Bar dataKey="emissions" radius={4}>
            {chartData.map((entry) => (
                <Cell key={entry.vehicle} fill={entry.fill} />
            ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
