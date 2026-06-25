"use client";

import { useState, useEffect } from "react";

// Cache for Recharts modules to avoid re-importing on every mount
let rechartsCache: any = null;

function useRecharts() {
  const [recharts, setRecharts] = useState<any>(rechartsCache);

  useEffect(() => {
    if (rechartsCache) {
      return;
    }

    import("recharts")
      .then((mod) => {
        rechartsCache = mod;
        setRecharts(mod);
      })
      .catch((err) => {
        console.error("Failed to load recharts dynamically:", err);
      });
  }, []);

  return recharts;
}

export function MiniArea({ data, dataKey = "value", color = "var(--primary)" }: { data: any[]; dataKey?: string; color?: string }) {
  const rc = useRecharts();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !rc) {
    return <div style={{ height: 60 }} className="w-full bg-muted/10 animate-pulse rounded" />;
  }

  const { ResponsiveContainer, AreaChart, Area } = rc;

  return (
    <ResponsiveContainer width="100%" height={60}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#grad-${dataKey})`} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function LineSeries({ data, keys }: { data: any[]; keys: { key: string; color: string; label: string }[] }) {
  const rc = useRecharts();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !rc) {
    return <div style={{ height: 280 }} className="w-full bg-muted/10 animate-pulse rounded" />;
  }

  const { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } = rc;

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{
          backgroundColor: "var(--popover)",
          borderColor: "var(--border)",
          borderRadius: 8,
          color: "var(--popover-foreground)",
          fontSize: 12,
        }} />
        {keys.map((k: any) => (
          <Line key={k.key} type="monotone" dataKey={k.key} stroke={k.color} strokeWidth={2} dot={false} name={k.label} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AreaSeries({ data, dataKey, color = "var(--primary)", label }: { data: any[]; dataKey: string; color?: string; label?: string }) {
  const rc = useRecharts();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !rc) {
    return <div style={{ height: 260 }} className="w-full bg-muted/10 animate-pulse rounded" />;
  }

  const { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } = rc;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <defs>
          <linearGradient id={`area-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{
          backgroundColor: "var(--popover)",
          borderColor: "var(--border)",
          borderRadius: 8,
          color: "var(--popover-foreground)",
          fontSize: 12,
        }} />
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#area-${dataKey})`} strokeWidth={2} name={label ?? dataKey} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarSeries({ data, keys }: { data: any[]; keys: { key: string; color: string; label: string }[] }) {
  const rc = useRecharts();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !rc) {
    return <div style={{ height: 260 }} className="w-full bg-muted/10 animate-pulse rounded" />;
  }

  const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } = rc;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{
          backgroundColor: "var(--popover)",
          borderColor: "var(--border)",
          borderRadius: 8,
          color: "var(--popover-foreground)",
          fontSize: 12,
        }} />
        {keys.map((k: any) => (
          <Bar key={k.key} dataKey={k.key} fill={k.color} radius={[4, 4, 0, 0]} name={k.label} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  const rc = useRecharts();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !rc) {
    return <div style={{ height: 220 }} className="w-full bg-muted/10 animate-pulse rounded" />;
  }

  const { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } = rc;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={2}>
          {data.map((_: any, i: number) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{
          backgroundColor: "var(--popover)",
          borderColor: "var(--border)",
          borderRadius: 8,
          color: "var(--popover-foreground)",
          fontSize: 12,
        }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
