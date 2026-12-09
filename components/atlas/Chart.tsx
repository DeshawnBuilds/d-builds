"use client";

import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type SeriesMarker,
  type Time,
} from "lightweight-charts";
import { priceLink } from "@/lib/atlas/calc";
import type { Bar } from "@/lib/atlas/types";
import type { LedgerApi } from "./useLedger";

export type ChartLevel = { price: number; label: string; tone: "entry" | "stop" | "target" | "fill" };
export type ChartMark = { date: string; label: string };

const TONE: Record<ChartLevel["tone"], string> = {
  entry: "#5aa2ff",
  stop: "#ff6b6b",
  target: "#3ddc97",
  fill: "#f2b93b",
};

type Props = {
  api: LedgerApi["api"];
  symbol: string;
  levels?: ChartLevel[];
  marks?: ChartMark[];
};

/** Daily candles with the plan drawn on top: entry zone, stop, target, logged dates. */
export default function Chart({ api, symbol, levels = [], marks = [] }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [bars, setBars] = useState<Bar[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "nokey" | "empty">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let stop = false;
    setStatus("loading");
    setBars(null);
    api<{ configured: boolean; bars: Bar[]; error?: string }>(`/api/atlas/bars?symbol=${encodeURIComponent(symbol)}`).then(
      (res) => {
        if (stop) return;
        if (!res) {
          setStatus("empty");
          setMessage("Could not load price history.");
        } else if (!res.configured) {
          setStatus("nokey");
        } else if (!res.bars.length) {
          setStatus("empty");
          setMessage(res.error ?? `No daily history for ${symbol}.`);
        } else {
          setBars(res.bars);
          setStatus("ready");
        }
      },
    );
    return () => {
      stop = true;
    };
  }, [api, symbol]);

  const levelKey = JSON.stringify(levels);
  const markKey = JSON.stringify(marks);

  useEffect(() => {
    const el = box.current;
    if (!el || !bars?.length) return;

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#8fa3c4",
        fontSize: 11,
        attributionLogo: true,
      },
      grid: { vertLines: { color: "rgba(120,150,200,0.08)" }, horzLines: { color: "rgba(120,150,200,0.08)" } },
      rightPriceScale: { borderColor: "rgba(120,150,200,0.2)" },
      timeScale: { borderColor: "rgba(120,150,200,0.2)" },
      handleScale: { axisPressedMouseMove: false },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#3ddc97",
      downColor: "#ff6b6b",
      borderVisible: false,
      wickUpColor: "#3ddc97",
      wickDownColor: "#ff6b6b",
    });
    series.setData(bars.map((b) => ({ ...b, time: b.time as Time })));

    for (const level of levels) {
      if (!Number.isFinite(level.price) || level.price <= 0) continue;
      series.createPriceLine({
        price: level.price,
        color: TONE[level.tone],
        lineWidth: 1,
        lineStyle: level.tone === "stop" ? LineStyle.Dashed : LineStyle.Solid,
        axisLabelVisible: true,
        title: level.label,
      });
    }

    const first = bars[0].time;
    const last = bars[bars.length - 1].time;
    const markers: SeriesMarker<Time>[] = marks
      .map((m) => ({ ...m, date: m.date.slice(0, 10) }))
      .filter((m) => m.date >= first && m.date <= last)
      .map((m) => {
        // Snap to the first trading day on or after the date.
        const bar = bars.find((b) => b.time >= m.date) ?? bars[bars.length - 1];
        return {
          time: bar.time as Time,
          position: "aboveBar" as const,
          shape: "arrowDown" as const,
          color: "#f2b93b",
          text: m.label,
        };
      })
      .sort((a, b) => String(a.time).localeCompare(String(b.time)));
    if (markers.length) createSeriesMarkers(series, markers);

    // Show roughly the last six months by default.
    const from = bars[Math.max(0, bars.length - 126)].time;
    chart.timeScale().setVisibleRange({ from: from as Time, to: last as Time });

    return () => chart.remove();
    // levelKey and markKey stand in for the arrays so the chart only rebuilds when values change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars, levelKey, markKey]);

  if (status === "nokey") {
    return (
      <p className="ax-empty">
        Charts switch on when a Tiingo key is added to this site&rsquo;s settings (TIINGO_API_KEY). Until then:{" "}
        <a href={priceLink(symbol)} target="_blank" rel="noreferrer">
          look up {symbol}
        </a>
        .
      </p>
    );
  }
  if (status === "loading") return <p className="ax-empty">Loading {symbol} history…</p>;
  if (status === "empty") return <p className="ax-empty">{message}</p>;
  return (
    <figure className="ax-chart">
      <div ref={box} className="ax-chart__box" role="img" aria-label={`${symbol} daily price chart`} />
      <figcaption>Daily candles, adjusted. Source: Tiingo. Private view, not for redistribution.</figcaption>
    </figure>
  );
}
